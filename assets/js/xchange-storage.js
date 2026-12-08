/* ==========================================================================
   XchanGe — Stockage des médias v1.0.0 (8 déc. 2026, Steve)
   Stockage principal gratuit : Cloudflare R2 (via le Worker Fame).
   - Les photos/vidéos des posts et les photos de profil/couverture sont
     envoyées au Worker (POST /api/xchange/media/upload) qui les range
     dans le bucket R2 `xchange-media` et renvoie une URL publique.
     Le post lui-même (texte, compteurs) reste local tant que les routes
     /api/xchange/* des posts n'existent pas (Kit1) : seul le média
     sort du navigateur, ce qui lève la limite localStorage de 5 Mo
     (une seule vidéo de 8 Mo dépassait déjà le quota).
   - Sans serveur (route en 404, hors ligne, erreur) : repli automatique
     vers l'ancien chemin local (data URL dans localStorage), avec un
     message clair. Rien n'est perdu silencieusement, rien n'est inventé :
     si R2 ne répond pas, le média reste local et le post reste local.
   - Limites côté client : photo redimensionnée 1280 px (comme avant),
     vidéo 100 Mo max vers R2 (8 Mo max en repli local). Le serveur
     réapplique ses propres limites (voir docs/SPEC-serveur-stockage).
   - Google Drive (option, xchange-drive.js) : l'original est aussi
     copié dans le Drive de l'utilisateur ; R2 reste l'affichage.
   Aucun secret dans ce fichier : l'upload passe par le Worker authentifié
   (session FamePin), jamais de clé R2 côté client.
   ========================================================================== */
(function () {
  "use strict";

  var VERSION = "1.0.0";
  var SERVER = "https://fame-server.thastevefame.workers.dev";
  var STATUS_URL = SERVER + "/api/xchange/media/status";
  var UPLOAD_URL = SERVER + "/api/xchange/media/upload";
  var MAX_VIDEO_BYTES_R2 = 100 * 1024 * 1024; /* 100 Mo vers R2 */
  var MAX_VIDEO_BYTES_LOCAL = 8 * 1024 * 1024; /* 8 Mo en repli local */
  var STATUS_TTL_MS = 5 * 60 * 1000;

  var _status = null;       /* dernier statut serveur connu */
  var _statusAt = 0;
  var _probePromise = null;

  function lang() {
    return (typeof document !== "undefined" && document.documentElement.lang === "en") ? "en" : "fr";
  }
  function t(fr, en) { return lang() === "en" ? en : fr; }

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
  function fetchFn() {
    if (typeof fetch !== "undefined") return fetch;
    if (typeof window !== "undefined" && window.fetch) return window.fetch;
    return null;
  }
  /* Course avec délai, minuteur annulé dès que la promesse se termine
     (sinon le processus Node des tests reste bloqué 120 s). */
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

  /* --- Helpers purs (testables, aucune entrée/sortie). --- */
  function isRemoteUrl(src) {
    return /^https?:\/\//i.test(String(src || ""));
  }
  function isDataUrl(src) {
    return /^data:[a-z]+\/[a-z0-9.+-]+;base64,/i.test(String(src || ""));
  }
  function formatBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + " o";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " Ko";
    if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " Mo";
    return (n / (1024 * 1024 * 1024)).toFixed(2) + " Go";
  }
  /* Clé d'objet R2 : <kind>/<handle>/<id>-<nom nettoyé>. Jamais de
     chemin utilisateur brut : le nom est nettoyé, le handle aussi. */
  function sanitizeSegment(s) {
    return String(s || "").replace(/[^A-Za-z0-9._-]/g, "_").replace(/_+/g, "_")
      .replace(/^[._-]+|[._-]+$/g, "").slice(0, 64) || "fichier";
  }
  function r2Key(kind, handle, id, name) {
    var k = sanitizeSegment(kind || "post");
    var h = sanitizeSegment(handle || "vous");
    var i = sanitizeSegment(id || ("m" + Date.now().toString(36)));
    var n = sanitizeSegment(name || "media");
    if (!/\.[A-Za-z0-9]{2,5}$/.test(n)) n += ".bin";
    return k + "/" + h + "/" + i + "-" + n;
  }
  function dataUrlToBlob(dataUrl) {
    var m = /^data:([^;,]+)?(;base64)?,(.*)$/.exec(String(dataUrl || ""));
    if (!m) return null;
    var mime = m[1] || "application/octet-stream";
    var raw = m[3] || "";
    var bin;
    try {
      if (typeof atob !== "undefined") {
        var s = atob(raw);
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
  function newMediaId() {
    return "m" + Date.now().toString(36) +
      Math.floor(Math.random() * 1296).toString(36);
  }

  /* --- Statut serveur (sonde mise en cache 5 min). --- */
  function probeStatus(force) {
    var now = Date.now();
    if (!force && _status && now - _statusAt < STATUS_TTL_MS) {
      return Promise.resolve(_status);
    }
    if (_probePromise) return _probePromise;
    var f = fetchFn();
    if (!f) {
      _status = { enabled: false, reason: "sans-fetch" };
      _statusAt = now;
      return Promise.resolve(_status);
    }
    _probePromise = withTimeout(
      f(STATUS_URL, { method: "GET", headers: authHeaders() })
        .then(function (res) {
          if (!res.ok) return { enabled: false, reason: "serveur-" + res.status };
          return res.json();
        })
        .then(function (data) {
          if (!data || typeof data !== "object") return { enabled: false, reason: "reponse-invalide" };
          return { enabled: !!data.enabled, quotaUsedBytes: data.quotaUsedBytes || 0,
            quotaBytes: data.quotaBytes || 0, maxVideoBytes: data.maxVideoBytes || MAX_VIDEO_BYTES_R2,
            publicBase: data.publicBase || "" };
        })
        .catch(function () { return { enabled: false, reason: "hors-ligne" }; }),
      10000, { enabled: false, reason: "delai-depasse" }
    ).then(function (st) {
      _status = st;
      _statusAt = Date.now();
      _probePromise = null;
      return st;
    });
    return _probePromise;
  }
  function isEnabled() {
    return !!(_status && _status.enabled);
  }
  function statusLine() {
    if (!_status) return t("Stockage : vérification…", "Storage: checking…");
    if (!_status.enabled) {
      return t("Stockage R2 indisponible — médias gardés dans ce navigateur.",
        "R2 storage unavailable — media kept in this browser.");
    }
    var used = formatBytes(_status.quotaUsedBytes || 0);
    var total = _status.quotaBytes ? formatBytes(_status.quotaBytes) : "?";
    return t("Stockage Cloudflare R2 — " + used + " / " + total + " utilisés.",
      "Cloudflare R2 storage — " + used + " / " + total + " used.");
  }

  /* --- Envoi vers R2 (via le Worker). --- */
  function uploadBlob(blob, filename, kind) {
    var f = fetchFn();
    if (!f) return Promise.resolve({ ok: false, reason: "sans-fetch" });
    var fd;
    try {
      fd = new FormData();
      fd.append("file", blob, filename || "media");
      fd.append("kind", kind || "post");
      fd.append("handle", myHandle());
      fd.append("key", r2Key(kind, myHandle(), newMediaId(), filename));
    } catch (e) {
      return Promise.resolve({ ok: false, reason: "formdata-indisponible" });
    }
    return withTimeout(
      f(UPLOAD_URL, { method: "POST", headers: authHeaders(), body: fd })
        .then(function (res) {
          if (!res.ok) return { ok: false, reason: "serveur-" + res.status };
          return res.json();
        })
        .then(function (data) {
          if (!data || !data.url) return { ok: false, reason: "reponse-invalide" };
          return { ok: true, url: data.url, key: data.key || "",
            size: data.size || 0, storage: "r2" };
        })
        .catch(function () { return { ok: false, reason: "hors-ligne" }; }),
      120000, { ok: false, reason: "delai-depasse" }
    );
  }
  function uploadDataUrl(dataUrl, filename, kind) {
    var blob = dataUrlToBlob(dataUrl);
    if (!blob) return Promise.resolve({ ok: false, reason: "media-invalide" });
    return uploadBlob(blob, filename || "photo.jpg", kind || "post");
  }

  /* --- Migration paresseuse : les médias locaux (data URL) déjà publiés
     sont envoyés vers R2 quand le serveur est là, un par un. L'ancien
     média local reste affiché tant que l'envoi n'a pas réussi. --- */
  function migrateMedia(media, onProgress) {
    var list = Array.isArray(media) ? media.slice() : [];
    var chain = Promise.resolve(list);
    list.forEach(function (m, i) {
      chain = chain.then(function (acc) {
        if (!m || !isDataUrl(m.src)) return acc;
        return uploadDataUrl(m.src, m.name || "media", "post").then(function (r) {
          if (r.ok) {
            acc[i] = { type: m.type || "image", src: r.url, storage: "r2",
              key: r.key, name: m.name || "" };
            if (onProgress) onProgress(i, true);
          } else if (onProgress) onProgress(i, false);
          return acc;
        });
      });
    });
    return chain;
  }

  var api = {
    VERSION: VERSION,
    SERVER: SERVER,
    MAX_VIDEO_BYTES_R2: MAX_VIDEO_BYTES_R2,
    MAX_VIDEO_BYTES_LOCAL: MAX_VIDEO_BYTES_LOCAL,
    probeStatus: probeStatus,
    isEnabled: isEnabled,
    statusLine: statusLine,
    uploadBlob: uploadBlob,
    uploadDataUrl: uploadDataUrl,
    migrateMedia: migrateMedia,
    isRemoteUrl: isRemoteUrl,
    isDataUrl: isDataUrl,
    formatBytes: formatBytes,
    r2Key: r2Key,
    dataUrlToBlob: dataUrlToBlob,
    newMediaId: newMediaId
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.XchanGeStorage = api;
})();
