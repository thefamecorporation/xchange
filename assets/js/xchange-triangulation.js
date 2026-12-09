/* ==========================================================================
   XchanGe — Triangulation du stockage v1.0.0 (8 déc. 2026, Steve)
   Chantier C/3 : R2 (principal) + Google Drive (repli) + Backblaze B2
   (3e repli), avec bascule automatique.
   - Pour chaque envoi : on essaie R2 d'abord, puis Drive, puis B2, dans
     cet ordre ; la première route qui répond gagne. Une route lente
     (> 5 s à la sonde) est sautée quand une route plus rapide est
     disponible (bascule « route-lente », journalisée).
   - Pour chaque lecture : resolveUrl() essaie les emplacements connus
     du média (R2, puis Drive, puis B2) avec une sonde HEAD, et rend la
     première URL joignable ; la bascule est journalisée.
   - Détection d'échec : statut HTTP non-2xx, délai dépassé, hors ligne,
     réponse invalide. Chaque bascule est journalisée en local
     (localStorage `xchange-triangulation-log-v1`, 200 entrées max,
     jamais envoyée nulle part).
   - Capacités gratuites : R2 10 Go + Drive 15 Go (compte Google de
     l'utilisateur) + B2 10 Go = 35 Go bruts triangulés. L'objectif
     « 90 Go effectifs » exige un ratio de compression moyen d'environ
     2,6× (90 / 35) — à mesurer, jamais affirmé ici.
   - Activation : chargé après xchange-storage.js et xchange-drive.js,
     le module enveloppe XchanGeStorage (uploadBlob / uploadDataUrl /
     probeStatus / statusLine / isEnabled) — xchange-publier.js et
     xchange-profile-edit.js n'ont rien à changer : leurs appels
     existants passent par la triangulation. Les originaux restent
     accessibles en `uploadBlobDirect`, `probeStatusDirect`, etc.
     Désactiver l'enveloppe : `window.__FAME_TRIANGULATION_NO_WRAP__`
     avant le chargement, ou `configure({ wrap: false })`.
   - B2 passe uniquement par le Worker (routes /api/xchange/media/b2/*,
     spec en docs/SPEC-serveur-triangulation-r2-drive-b2.md) : aucune
     clé B2, aucun secret dans ce fichier ni dans GitHub. Drive v2
     (serveur) : POST /api/xchange/drive/upload ; v1 (navigateur) :
     XchanGeDrive.uploadCompressed, jeton en mémoire seulement.
   - Sans serveur (routes en 404) : les routes concernées sont marquées
     indisponibles, la bascule va aux routes restantes, et en dernier
     recours l'appelant garde son repli local existant. Rien n'est
     simulé, aucun faux succès.
   Aucun secret dans ce fichier.
   ========================================================================== */
(function () {
  "use strict";

  var VERSION = "1.0.0";
  var SERVER = "https://fame-server.thastevefame.workers.dev";
  var R2_STATUS_URL = SERVER + "/api/xchange/media/status";
  var R2_UPLOAD_URL = SERVER + "/api/xchange/media/upload";
  var DRIVE_STATUS_URL = SERVER + "/api/xchange/drive/status";
  var DRIVE_UPLOAD_URL = SERVER + "/api/xchange/drive/upload";
  var B2_STATUS_URL = SERVER + "/api/xchange/media/b2/status";
  var B2_UPLOAD_URL = SERVER + "/api/xchange/media/b2/upload";
  var B2_READ_BASE = SERVER + "/api/xchange/media/b2";
  var LOG_KEY = "xchange-triangulation-log-v1";
  var LOG_MAX = 200;
  var HEALTH_TTL_MS = 60 * 1000;
  var PROBE_TIMEOUT_MS = 5000;
  var UPLOAD_TIMEOUT_MS = 120000;
  var SLOW_MS = 5000; /* au-delà, la route est « lente » et sautée si une
                         route plus rapide est disponible */
  var MAX_VIDEO_BYTES = 100 * 1024 * 1024;
  var GB = 1024 * 1024 * 1024;
  var CAPACITY = { r2Bytes: 10 * GB, driveBytes: 15 * GB, b2Bytes: 10 * GB };
  CAPACITY.totalBytes = CAPACITY.r2Bytes + CAPACITY.driveBytes + CAPACITY.b2Bytes;
  var RATIO_FOR_90_GB = 90 / 35; /* 90 Go effectifs / 35 Go bruts ≈ 2,57 */

  var _health = null;
  var _healthAt = 0;
  var _healthPromise = null;
  var _legs = null;      /* jambes injectées (tests) : { r2, drive, b2 } */
  var _fetchFn = null;   /* fetch injecté (tests) */
  var _logMemory = [];   /* journal quand localStorage est absent (Node) */
  var _wrapped = false;

  function lang() {
    return (typeof document !== "undefined" && document.documentElement.lang === "en") ? "en" : "fr";
  }
  function t(fr, en) { return lang() === "en" ? en : fr; }
  function fetchFn() {
    if (_fetchFn) return _fetchFn;
    if (typeof fetch !== "undefined") return fetch;
    if (typeof window !== "undefined" && window.fetch) return window.fetch;
    return null;
  }
  function authHeaders() {
    try {
      if (typeof window !== "undefined" && window.FamePin && FamePin.authHeaders) {
        return FamePin.authHeaders() || {};
      }
    } catch (e) {}
    return {};
  }
  function myHandle() {
    try {
      if (typeof window !== "undefined" && window.FamePin && FamePin.getEmail) {
        var email = FamePin.getEmail() || "";
        if (email) return email.split("@")[0];
      }
    } catch (e) {}
    return "vous";
  }
  function store() {
    try {
      if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
    } catch (e) {}
    return null;
  }
  function withTimeout(promise, ms, fallback) {
    var timer = null;
    var timeoutPromise = new Promise(function (resolve) {
      timer = setTimeout(function () { resolve(fallback); }, ms);
    });
    return Promise.race([promise, timeoutPromise]).then(function (v) {
      if (timer) clearTimeout(timer);
      return v;
    });
  }
  function formatBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + " o";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " Ko";
    if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " Mo";
    return (n / (1024 * 1024 * 1024)).toFixed(2) + " Go";
  }
  function sanitizeSegment(s) {
    return String(s || "").replace(/[^A-Za-z0-9._-]/g, "_").replace(/_+/g, "_")
      .replace(/^[._-]+|[._-]+$/g, "").slice(0, 64) || "fichier";
  }
  function objectKey(kind, handle, id, name) {
    var k = sanitizeSegment(kind || "post");
    var h = sanitizeSegment(handle || "vous");
    var i = sanitizeSegment(id || ("m" + Date.now().toString(36)));
    var n = sanitizeSegment(name || "media");
    if (!/\.[A-Za-z0-9]{2,5}$/.test(n)) n += ".bin";
    return k + "/" + h + "/" + i + "-" + n;
  }
  function newMediaId() {
    return "m" + Date.now().toString(36) +
      Math.floor(Math.random() * 1296).toString(36);
  }
  function dataUrlToBlob(dataUrl) {
    var s = null;
    try {
      if (typeof window !== "undefined" && window.XchanGeStorage &&
          window.XchanGeStorage.dataUrlToBlob) {
        return window.XchanGeStorage.dataUrlToBlob(dataUrl);
      }
    } catch (e) {}
    var m = /^data:([^;,]+)?(;base64)?,(.*)$/.exec(String(dataUrl || ""));
    if (!m) return null;
    var mime = m[1] || "application/octet-stream";
    var raw = m[3] || "";
    var bin;
    try {
      if (typeof atob !== "undefined") {
        s = atob(raw);
        var u8 = new Uint8Array(s.length);
        for (var i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
        bin = u8;
      } else if (typeof Buffer !== "undefined") {
        bin = Buffer.from(raw, "base64");
      } else return null;
    } catch (e) { return null; }
    if (typeof Blob !== "undefined") return new Blob([bin], { type: mime });
    return { type: mime, size: bin.length, _bytes: bin };
  }

  /* --- Journal local des bascules (jamais envoyé nulle part). --- */
  function logFailover(entry) {
    var e = entry || {};
    e.date = e.date || new Date().toISOString();
    var list = listFailovers();
    list.push(e);
    while (list.length > LOG_MAX) list.shift();
    var st = store();
    if (st) {
      try { st.setItem(LOG_KEY, JSON.stringify(list)); } catch (err) { _logMemory = list; }
    } else {
      _logMemory = list;
    }
    return e;
  }
  function listFailovers() {
    var st = store();
    if (st) {
      try {
        var raw = st.getItem(LOG_KEY);
        var list = raw ? JSON.parse(raw) : [];
        if (Array.isArray(list)) return list;
      } catch (e) {}
    }
    return _logMemory.slice();
  }
  function clearFailovers() {
    _logMemory = [];
    var st = store();
    if (st) { try { st.removeItem(LOG_KEY); } catch (e) {} }
    return true;
  }

  /* --- Capacités. --- */
  function capacityTable() {
    return { r2Bytes: CAPACITY.r2Bytes, driveBytes: CAPACITY.driveBytes,
      b2Bytes: CAPACITY.b2Bytes, totalBytes: CAPACITY.totalBytes,
      r2Label: formatBytes(CAPACITY.r2Bytes),
      driveLabel: formatBytes(CAPACITY.driveBytes),
      b2Label: formatBytes(CAPACITY.b2Bytes),
      totalLabel: formatBytes(CAPACITY.totalBytes) };
  }
  function effectiveCapacityGB(compressionRatio) {
    var r = Number(compressionRatio) || 1;
    return (CAPACITY.totalBytes * r) / GB;
  }

  /* --- Jambes par défaut (une par route). Chaque jambe : probe() et
     upload(blob, filename, kind). Les jambes injectées (tests) les
     remplacent. --- */
  function r2Leg() {
    if (_legs && _legs.r2) return _legs.r2;
    return {
      probe: function () {
        var f = fetchFn();
        if (!f) return Promise.resolve({ available: false, reason: "sans-fetch", latencyMs: 0 });
        var t0 = Date.now();
        return withTimeout(
          f(R2_STATUS_URL, { method: "GET", headers: authHeaders() })
            .then(function (res) {
              if (!res.ok) return { available: false, reason: "serveur-" + res.status, latencyMs: Date.now() - t0 };
              return res.json();
            })
            .then(function (data) {
              if (!data || typeof data !== "object") return { available: false, reason: "reponse-invalide", latencyMs: Date.now() - t0 };
              return { available: !!data.enabled, reason: data.enabled ? "ok" : "desactive",
                latencyMs: Date.now() - t0,
                quotaUsedBytes: data.quotaUsedBytes || 0, quotaBytes: data.quotaBytes || 0 };
            })
            .catch(function () { return { available: false, reason: "hors-ligne", latencyMs: Date.now() - t0 }; }),
          PROBE_TIMEOUT_MS, { available: false, reason: "delai-depasse", latencyMs: PROBE_TIMEOUT_MS });
      },
      upload: function (blob, filename, kind) {
        var s = null;
        try {
          if (typeof window !== "undefined" && window.XchanGeStorage &&
              window.XchanGeStorage.uploadBlob) {
            s = window.XchanGeStorage;
          }
        } catch (e) {}
        if (!s) return Promise.resolve({ ok: false, reason: "r2-non-charge" });
        return s.uploadBlob(blob, filename, kind).then(function (r) {
          if (!r || !r.ok) return { ok: false, reason: (r && r.reason) || "r2-erreur" };
          return { ok: true, url: r.url, key: r.key || "", size: r.size || 0, storage: "r2" };
        });
      }
    };
  }
  function driveLeg() {
    if (_legs && _legs.drive) return _legs.drive;
    return {
      probe: function () {
        /* Serveur v2 d'abord (jeton de rafraîchissement côté Worker),
           puis navigateur v1 (GIS, jeton en mémoire). */
        var f = fetchFn();
        var browser = null;
        try {
          if (typeof window !== "undefined" && window.XchanGeDrive) browser = window.XchanGeDrive;
        } catch (e) {}
        var browserProbe = function () {
          if (!browser || !browser.getConfig) {
            return Promise.resolve({ available: false, reason: "drive-non-charge", latencyMs: 0, mode: "aucun" });
          }
          return browser.getConfig().then(function (cfg) {
            if (!cfg || !cfg.enabled) return { available: false, reason: "drive-non-active", latencyMs: 0, mode: "navigateur" };
            if (browser.isConnected && browser.isConnected()) {
              return { available: true, reason: "ok", latencyMs: 0, mode: "navigateur" };
            }
            return { available: false, reason: "drive-non-connecte", latencyMs: 0, mode: "navigateur" };
          }).catch(function () {
            return { available: false, reason: "drive-erreur", latencyMs: 0, mode: "navigateur" };
          });
        };
        if (!f) return browserProbe();
        var t0 = Date.now();
        return withTimeout(
          f(DRIVE_STATUS_URL, { method: "GET", headers: authHeaders() })
            .then(function (res) {
              if (!res.ok) return null; /* route v2 absente : on essaie le navigateur */
              return res.json();
            })
            .then(function (data) {
              if (!data || typeof data !== "object") return null;
              if (data.connected) {
                return { available: true, reason: "ok", latencyMs: Date.now() - t0, mode: "serveur" };
              }
              return null; /* serveur joignable mais non connecté : navigateur */
            })
            .catch(function () { return null; }),
          PROBE_TIMEOUT_MS, null
        ).then(function (server) {
          if (server) return server;
          return browserProbe().then(function (b) {
            b.latencyMs = Date.now() - t0;
            return b;
          });
        });
      },
      upload: function (blob, filename, kind) {
        var f = fetchFn();
        var browser = null;
        try {
          if (typeof window !== "undefined" && window.XchanGeDrive) browser = window.XchanGeDrive;
        } catch (e) {}
        var browserUpload = function () {
          if (!browser || !browser.uploadCompressed) {
            return Promise.resolve({ ok: false, reason: "drive-non-charge" });
          }
          if (!browser.isConnected || !browser.isConnected()) {
            return Promise.resolve({ ok: false, reason: "drive-non-connecte" });
          }
          var file = blob;
          try {
            if (typeof File !== "undefined") file = new File([blob], filename || "media", { type: blob.type || "application/octet-stream" });
            else file.name = filename || file.name || "media";
          } catch (e) {}
          return browser.uploadCompressed(file, { kind: kind || "post" }).then(function (r) {
            if (!r || !r.ok) return { ok: false, reason: (r && r.reason) || "drive-erreur" };
            return { ok: true, url: r.link || "", id: r.id || "", size: blob.size || 0, storage: "drive" };
          });
        };
        if (!f) return browserUpload();
        /* Serveur v2 : l'original ne part jamais — l'appelant envoie la
           version réduite, comme pour R2 (voir xchange-publier.js). */
        var fd;
        try {
          fd = new FormData();
          fd.append("file", blob, filename || "media");
          fd.append("kind", kind || "post");
          fd.append("handle", myHandle());
        } catch (e) {
          return browserUpload();
        }
        return withTimeout(
          f(DRIVE_UPLOAD_URL, { method: "POST", headers: authHeaders(), body: fd })
            .then(function (res) {
              if (res.ok) return res.json();
              /* Route v2 absente (404), session morte (401), serveur en
                 erreur (5xx) : on essaie le navigateur (GIS). Les refus
                 de validation (400/403/413/415) ne sont pas contournés. */
              if (res.status === 404 || res.status === 401 || res.status >= 500) {
                return { __fallback: true };
              }
              return { ok: false, reason: "serveur-" + res.status };
            })
            .then(function (data) {
              if (data && data.__fallback) return browserUpload();
              if (data && data.ok === false) return data;
              if (!data || !data.id) return { ok: false, reason: "reponse-invalide" };
              return { ok: true, url: data.link || "", id: data.id, size: blob.size || 0, storage: "drive" };
            })
            .catch(function () { return browserUpload(); }),
          UPLOAD_TIMEOUT_MS, { ok: false, reason: "delai-depasse" });
      }
    };
  }
  function b2Leg() {
    if (_legs && _legs.b2) return _legs.b2;
    return {
      probe: function () {
        var f = fetchFn();
        if (!f) return Promise.resolve({ available: false, reason: "sans-fetch", latencyMs: 0 });
        var t0 = Date.now();
        return withTimeout(
          f(B2_STATUS_URL, { method: "GET", headers: authHeaders() })
            .then(function (res) {
              if (!res.ok) return { available: false, reason: "serveur-" + res.status, latencyMs: Date.now() - t0 };
              return res.json();
            })
            .then(function (data) {
              if (!data || typeof data !== "object") return { available: false, reason: "reponse-invalide", latencyMs: Date.now() - t0 };
              return { available: !!data.enabled, reason: data.enabled ? "ok" : "desactive",
                latencyMs: Date.now() - t0,
                quotaUsedBytes: data.quotaUsedBytes || 0, quotaBytes: data.quotaBytes || 0 };
            })
            .catch(function () { return { available: false, reason: "hors-ligne", latencyMs: Date.now() - t0 }; }),
          PROBE_TIMEOUT_MS, { available: false, reason: "delai-depasse", latencyMs: PROBE_TIMEOUT_MS });
      },
      upload: function (blob, filename, kind) {
        var f = fetchFn();
        if (!f) return Promise.resolve({ ok: false, reason: "sans-fetch" });
        var fd;
        try {
          fd = new FormData();
          fd.append("file", blob, filename || "media");
          fd.append("kind", kind || "post");
          fd.append("handle", myHandle());
          fd.append("key", objectKey(kind, myHandle(), newMediaId(), filename));
        } catch (e) {
          return Promise.resolve({ ok: false, reason: "formdata-indisponible" });
        }
        return withTimeout(
          f(B2_UPLOAD_URL, { method: "POST", headers: authHeaders(), body: fd })
            .then(function (res) {
              if (!res.ok) return { ok: false, reason: "serveur-" + res.status };
              return res.json();
            })
            .then(function (data) {
              if (!data || !data.url) return { ok: false, reason: "reponse-invalide" };
              return { ok: true, url: data.url, key: data.key || "",
                size: data.size || 0, storage: "b2" };
            })
            .catch(function () { return { ok: false, reason: "hors-ligne" }; }),
          UPLOAD_TIMEOUT_MS, { ok: false, reason: "delai-depasse" });
      }
    };
  }

  /* --- Santé des 3 routes (sonde mise en cache 60 s). --- */
  function probeRoutes(force) {
    var now = Date.now();
    if (!force && _health && now - _healthAt < HEALTH_TTL_MS) {
      return Promise.resolve(_health);
    }
    if (_healthPromise) return _healthPromise;
    _healthPromise = Promise.all([
      r2Leg().probe().catch(function () { return { available: false, reason: "sonde-erreur", latencyMs: 0 }; }),
      driveLeg().probe().catch(function () { return { available: false, reason: "sonde-erreur", latencyMs: 0 }; }),
      b2Leg().probe().catch(function () { return { available: false, reason: "sonde-erreur", latencyMs: 0 }; })
    ]).then(function (parts) {
      _health = { date: new Date().toISOString(),
        r2: parts[0], drive: parts[1], b2: parts[2] };
      _healthAt = Date.now();
      _healthPromise = null;
      return _health;
    });
    return _healthPromise;
  }
  function anyAvailable(health) {
    var h = health || _health;
    return !!(h && ((h.r2 && h.r2.available) || (h.drive && h.drive.available) || (h.b2 && h.b2.available)));
  }

  /* --- Ordre des routes : R2, puis Drive, puis B2. Une route lente
     (> SLOW_MS) est sautée quand une route plus rapide est disponible —
     la bascule « route-lente » est signalée dans la raison. --- */
  function orderRoutes(health) {
    var h = health || _health || { r2: {}, drive: {}, b2: {} };
    var order = ["r2", "drive", "b2"];
    var out = [];
    var skippedSlow = [];
    order.forEach(function (name) {
      var part = h[name] || {};
      if (!part.available) {
        out.push({ route: name, usable: false, reason: part.reason || "indisponible" });
        return;
      }
      if (part.latencyMs > SLOW_MS) {
        var faster = order.some(function (other) {
          if (other === name) return false;
          var o = h[other] || {};
          return o.available && (o.latencyMs || 0) < part.latencyMs;
        });
        if (faster) {
          skippedSlow.push(name);
          out.push({ route: name, usable: false, reason: "route-lente", latencyMs: part.latencyMs });
          return;
        }
      }
      out.push({ route: name, usable: true, reason: "ok", latencyMs: part.latencyMs || 0 });
    });
    return out;
  }
  function pickRoute(health) {
    var ordered = orderRoutes(health);
    for (var i = 0; i < ordered.length; i++) {
      if (ordered[i].usable) return ordered[i];
    }
    return { route: null, usable: false, reason: "aucune-route" };
  }

  /* --- Envoi triangulé : première route qui répond gagne ; chaque
     échec est journalisé comme bascule. --- */
  function upload(blob, filename, kind, opts) {
    if (!blob) return Promise.resolve({ ok: false, reason: "fichier-vide", attempts: [] });
    var o = opts || {};
    var legs = { r2: r2Leg(), drive: driveLeg(), b2: b2Leg() };
    var attempts = [];
    var failovers = [];
    var probe = o.health ? Promise.resolve(o.health) : probeRoutes(o.forceProbe);
    return probe.then(function (health) {
      var ordered = orderRoutes(health).filter(function (c) { return c.usable; });
      if (!ordered.length) {
        return { ok: false, reason: "aucune-route", attempts: attempts, failovers: failovers };
      }
      var chain = Promise.resolve(null);
      ordered.forEach(function (cand, idx) {
        chain = chain.then(function (done) {
          if (done) return done;
          return legs[cand.route].upload(blob, filename, kind).then(function (r) {
            attempts.push({ route: cand.route, ok: !!(r && r.ok),
              reason: (r && r.reason) || "" });
            if (r && r.ok) {
              var out = { ok: true, url: r.url, key: r.key || "", id: r.id || "",
                size: r.size || 0, storage: cand.route, route: cand.route,
                attempts: attempts, failovers: failovers };
              if (failovers.length) out.failover = failovers[failovers.length - 1];
              return out;
            }
            var next = ordered[idx + 1];
            logFailover({ op: "upload", from: cand.route, to: next ? next.route : "aucune",
              reason: (r && r.reason) || "echec", kind: kind || "post",
              size: blob.size || 0 });
            failovers.push({ from: cand.route, to: next ? next.route : null,
              reason: (r && r.reason) || "echec" });
            return null;
          });
        });
      });
      return chain.then(function (done) {
        if (done) return done;
        return { ok: false, reason: "toutes-routes-indisponibles",
          attempts: attempts, failovers: failovers };
      });
    });
  }
  function uploadDataUrl(dataUrl, filename, kind, opts) {
    var blob = dataUrlToBlob(dataUrl);
    if (!blob) return Promise.resolve({ ok: false, reason: "media-invalide", attempts: [] });
    return upload(blob, filename || "photo.jpg", kind || "post", opts);
  }

  /* --- Lecture triangulée : essaie les emplacements connus du média
     (sonde HEAD), rend la première URL joignable. `record` : objet
     rendu par upload() ou par l'appelant, avec `locations` (tableau
     { storage, url }) ou les champs url / driveLink / b2Url. --- */
  function recordLocations(record) {
    var r = record || {};
    if (Array.isArray(r.locations) && r.locations.length) return r.locations.slice();
    var locs = [];
    if (r.url) locs.push({ storage: r.storage || "r2", url: r.url });
    if (r.driveLink && (!r.url || r.driveLink !== r.url)) locs.push({ storage: "drive", url: r.driveLink });
    if (r.driveId) locs.push({ storage: "drive", url: "https://drive.google.com/file/d/" + r.driveId + "/view" });
    if (r.b2Url && (!r.url || r.b2Url !== r.url)) locs.push({ storage: "b2", url: r.b2Url });
    return locs;
  }
  function headOk(url) {
    var f = fetchFn();
    if (!f) return Promise.resolve(true); /* sans fetch : pas de sonde, on fait confiance */
    return withTimeout(
      f(url, { method: "HEAD" })
        .then(function (res) { return !!res.ok; })
        .catch(function () { return false; }),
      PROBE_TIMEOUT_MS, false);
  }
  function resolveUrl(record, opts) {
    var locs = recordLocations(record);
    if (!locs.length) return Promise.resolve({ ok: false, reason: "aucun-emplacement" });
    if (locs.length === 1) {
      return headOk(locs[0].url).then(function (ok) {
        if (ok) return { ok: true, url: locs[0].url, storage: locs[0].storage, failovers: [] };
        logFailover({ op: "read", from: locs[0].storage, to: "aucune",
          reason: "lecture-impossible", url: locs[0].url });
        return { ok: false, reason: "lecture-impossible", failovers: [{ from: locs[0].storage, to: null, reason: "lecture-impossible" }] };
      });
    }
    var failovers = [];
    var chain = Promise.resolve(null);
    locs.forEach(function (loc, idx) {
      chain = chain.then(function (done) {
        if (done) return done;
        return headOk(loc.url).then(function (ok) {
          if (ok) return { ok: true, url: loc.url, storage: loc.storage, failovers: failovers };
          var next = locs[idx + 1];
          logFailover({ op: "read", from: loc.storage, to: next ? next.storage : "aucune",
            reason: "lecture-impossible", url: loc.url });
          failovers.push({ from: loc.storage, to: next ? next.storage : null, reason: "lecture-impossible" });
          return null;
        });
      });
    });
    return chain.then(function (done) {
      if (done) return done;
      return { ok: false, reason: "lecture-impossible", failovers: failovers };
    });
  }

  /* --- Copie miroir (optionnelle, arrière-plan, jamais bloquante) :
     recopie le fichier vers la prochaine route disponible autre que
     celle d'origine ; ajoute l'emplacement au dossier du média. --- */
  function mirror(blob, filename, kind, excludeStorage, opts) {
    if (!blob) return Promise.resolve({ ok: false, reason: "fichier-vide" });
    var probe = (opts && opts.health) ? Promise.resolve(opts.health) : probeRoutes();
    return probe.then(function (health) {
      var ordered = orderRoutes(health).filter(function (c) {
        return c.usable && c.route !== excludeStorage;
      });
      if (!ordered.length) return { ok: false, reason: "aucune-route-miroir" };
      var legs = { r2: r2Leg(), drive: driveLeg(), b2: b2Leg() };
      return legs[ordered[0].route].upload(blob, filename, kind).then(function (r) {
        if (!r || !r.ok) return { ok: false, reason: (r && r.reason) || "miroir-erreur" };
        return { ok: true, url: r.url, key: r.key || "", id: r.id || "",
          size: r.size || 0, storage: ordered[0].route };
      });
    }).catch(function () { return { ok: false, reason: "miroir-erreur" }; });
  }

  /* --- Lignes d'état (feuille de publication, statistiques). --- */
  function isEnabled() {
    return anyAvailable();
  }
  function statusLine() {
    if (!_health) return t("Triangulation R2 + Drive + B2 : vérification…",
      "Triangulation R2 + Drive + B2: checking…");
    var cap = capacityTable();
    var parts = ["r2", "drive", "b2"].map(function (name) {
      var p = _health[name] || {};
      var label = name === "r2" ? "R2" : (name === "drive" ? "Drive" : "B2");
      if (p.available) return label + " ✓ (" + (p.latencyMs || 0) + " ms)";
      return label + " ✗ (" + (p.reason || "indisponible") + ")";
    });
    var active = ["r2", "drive", "b2"].filter(function (n) {
      return _health[n] && _health[n].available;
    }).length;
    return t("Triangulation R2 + Drive + B2 — " + parts.join(", ") +
      " — " + active + "/3 route(s) active(s), " + cap.totalLabel + " bruts.",
      "Triangulation R2 + Drive + B2 — " + parts.join(", ") +
      " — " + active + "/3 route(s) up, " + cap.totalLabel + " raw.");
  }
  function probeStatus(force) {
    return probeRoutes(force).then(function (health) {
      var used = (health.r2.quotaUsedBytes || 0) + (health.b2.quotaUsedBytes || 0);
      var total = CAPACITY.totalBytes;
      return { enabled: anyAvailable(health), quotaUsedBytes: used,
        quotaBytes: total, maxVideoBytes: MAX_VIDEO_BYTES,
        publicBase: R2_STATUS_URL.replace("/status", ""),
        triangulation: health };
    });
  }

  /* --- Enveloppe de XchanGeStorage (activation automatique au
     chargement, sauf opt-out). Les originaux sont gardés sous
     *Direct. --- */
  function wrapStorage() {
    var s = null;
    try {
      if (typeof window !== "undefined" && window.XchanGeStorage) s = window.XchanGeStorage;
    } catch (e) {}
    if (!s || _wrapped || s.__triangulationWrapped) return false;
    s.uploadBlobDirect = s.uploadBlob;
    s.uploadDataUrlDirect = s.uploadDataUrl;
    s.probeStatusDirect = s.probeStatus;
    s.statusLineDirect = s.statusLine;
    s.isEnabledDirect = s.isEnabled;
    s.uploadBlob = function (blob, filename, kind) { return upload(blob, filename, kind); };
    s.uploadDataUrl = function (dataUrl, filename, kind) { return uploadDataUrl(dataUrl, filename, kind); };
    s.probeStatus = function (force) { return probeStatus(force); };
    s.statusLine = function () { return statusLine(); };
    s.isEnabled = function () { return isEnabled(); };
    s.__triangulationWrapped = true;
    _wrapped = true;
    return true;
  }
  function unwrapStorage() {
    var s = null;
    try {
      if (typeof window !== "undefined" && window.XchanGeStorage) s = window.XchanGeStorage;
    } catch (e) {}
    if (!s || !_wrapped) return false;
    if (s.uploadBlobDirect) s.uploadBlob = s.uploadBlobDirect;
    if (s.uploadDataUrlDirect) s.uploadDataUrl = s.uploadDataUrlDirect;
    if (s.probeStatusDirect) s.probeStatus = s.probeStatusDirect;
    if (s.statusLineDirect) s.statusLine = s.statusLineDirect;
    if (s.isEnabledDirect) s.isEnabled = s.isEnabledDirect;
    s.__triangulationWrapped = false;
    _wrapped = false;
    return true;
  }
  function isWrapped() { return _wrapped; }

  /* --- Configuration (tests + opt-out de l'enveloppe). --- */
  function configure(opts) {
    var o = opts || {};
    if (o.fetch) _fetchFn = o.fetch;
    if (o.legs) _legs = o.legs;
    if (typeof o.wrap !== "undefined" && o.wrap === false) unwrapStorage();
    if (typeof o.slowMs === "number") SLOW_MS = o.slowMs;
    if (o.resetHealth) { _health = null; _healthAt = 0; _healthPromise = null; }
    return true;
  }

  var api = {
    VERSION: VERSION,
    SERVER: SERVER,
    R2_STATUS_URL: R2_STATUS_URL,
    R2_UPLOAD_URL: R2_UPLOAD_URL,
    DRIVE_STATUS_URL: DRIVE_STATUS_URL,
    DRIVE_UPLOAD_URL: DRIVE_UPLOAD_URL,
    B2_STATUS_URL: B2_STATUS_URL,
    B2_UPLOAD_URL: B2_UPLOAD_URL,
    B2_READ_BASE: B2_READ_BASE,
    LOG_KEY: LOG_KEY,
    LOG_MAX: LOG_MAX,
    SLOW_MS: SLOW_MS,
    MAX_VIDEO_BYTES: MAX_VIDEO_BYTES,
    CAPACITY: CAPACITY,
    RATIO_FOR_90_GB: RATIO_FOR_90_GB,
    probeRoutes: probeRoutes,
    orderRoutes: orderRoutes,
    pickRoute: pickRoute,
    anyAvailable: anyAvailable,
    upload: upload,
    uploadDataUrl: uploadDataUrl,
    resolveUrl: resolveUrl,
    recordLocations: recordLocations,
    mirror: mirror,
    probeStatus: probeStatus,
    isEnabled: isEnabled,
    statusLine: statusLine,
    logFailover: logFailover,
    listFailovers: listFailovers,
    clearFailovers: clearFailovers,
    capacityTable: capacityTable,
    effectiveCapacityGB: effectiveCapacityGB,
    objectKey: objectKey,
    formatBytes: formatBytes,
    dataUrlToBlob: dataUrlToBlob,
    newMediaId: newMediaId,
    wrapStorage: wrapStorage,
    unwrapStorage: unwrapStorage,
    isWrapped: isWrapped,
    configure: configure
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") {
    window.XchanGeTriangulation = api;
    var noWrap = false;
    try { noWrap = !!window.__FAME_TRIANGULATION_NO_WRAP__; } catch (e) {}
    if (!noWrap) {
      try { wrapStorage(); } catch (e) {}
    }
  }
})();
