/* ==========================================================================
   XchanGe — Google Drive, coffre froid 100 Go v1.4.0 (8 déc. 2026, Steve)
   Le Drive XchanGe (compte désigné 4tedybear@gmail.com, 100 Go
   disponibles — annonce de Steve, 8 déc. 2026, 20 h 38) est le COFFRE
   FROID de XchanGe : il garde les ORIGINAUX, les archives ZIP et les
   sauvegardes. Le SITE (R2 / B2 / repli local) ne garde que la version
   COMPRESSÉE, jamais l'original. Règle fixée par Steve le 8 déc. 2026
   à 20 h 38 : c'est le Drive qui garde les originaux, pas le site.
   Elle REMPLACE la règle v1.3.0 (« l'original n'est jamais envoyé, ni
   sur XchanGe ni sur Drive ») : la v1.4.0 repart du distant v1.3.0 et
   rétablit l'envoi des originaux vers le Drive, en coffre froid.
   - Compte Google Drive désigné pour XchanGe : 4tedybear@gmail.com
     (Steve, 8 déc. 2026). L'authentification Google pré-remplit ce
     compte (login_hint) : Steve se connecte avec ce compte-là, et
     le dossier « XchanGe » est créé dans ce Drive-là. Aucun autre
     compte n'est proposé par défaut.
   - R2 reste le stockage principal et l'affichage : les posts affichent
     toujours l'URL R2. Drive est le coffre froid (originaux / ZIP /
     sauvegardes), jamais l'affichage public — un fichier Drive privé
     ne doit pas devenir public parce qu'il est dans un post.
   - OAuth Google Identity Services (GIS), portée drive.file seulement :
     l'application ne voit que les fichiers qu'elle crée elle-même.
     Le jeton d'accès vit en mémoire seulement, jamais dans
     localStorage / sessionStorage / une URL. Il expire après 1 h :
     on le redemande au besoin. Déconnexion = révocation du jeton.
   - La configuration (clientId Google, activé ou non) vient du Worker
     (GET /api/xchange/drive/config) : le clientId est public par nature,
     le secret reste côté serveur (voir docs/SPEC-serveur-stockage).
     Tant que la route répond 404, le panneau Drive est désactivé avec
     un message clair — rien n'est simulé.
   - Sauvegarde serveur des originaux (jeton de rafraîchissement chiffré
     en D1) : v2 côté Kit1, spec en docs/. En v1, la copie Drive se fait
     depuis le navigateur, quand l'utilisateur est connecté.
   - Compression maximale avant envoi (Steve, 8 déc. 2026) — deux sens,
     à ne pas confondre :
       (a) vers le SITE : compression avec perte maximale acceptable
           avant l'envoi (WebP / VP9 720p / Opus, module
           XchanGeCompression) — seule la version réduite part vers
           R2. uploadCompressed / backupCompressed (v1.3.0, gardés)
           envoient vers Drive le blob réduit que l'appelant leur
           passe (xchange-publier.js compresse avant d'appeler) ;
           compressThenUpload compresse d'abord, puis n'envoie que si
           la version réduite est vraiment plus petite — on ne grossit
           jamais un fichier.
       (b) vers le DRIVE (coffre froid) : les originaux partent TELS
           QUELS (uploadOriginal / backupOriginal, rétablis comme
           chemins réels, pas des alias historiques), ou regroupés en
           un seul ZIP à compression maximale (DEFLATE, module
           FameZip) — le ZIP est sans perte, l'original s'y retrouve
           à l'identique (downloadZip). Un original seul n'est jamais
           recompressé avec perte : sinon ce ne serait plus
           l'original. Sur un JPEG / MP4 déjà compressé, le ZIP ne
           gagne presque rien (~0-5 %) — c'est normal et voulu.
   - Budgets du coffre froid (100 Go) : originaux 60 Go, archives ZIP
     25 Go, sauvegardes 15 Go (coldVaultBudgets / coldVaultStatus).
     Comptage local en attendant la mesure serveur v2
     (GET /api/xchange/drive/status : quotaBytes / quotaUsedBytes).
     Capacité estimée : voir estimateCapacity() et
     docs/CAPACITE-100GO-XCHANGE.md — ~27 380 photos (4 Mo),
     ~4 314 clips 1080p 10 s (~12,0 h), ~6 898 titres WAV 3 min
     (~345 h) en originaux ; ~230 Go d'originaux équivalents pour
     le triangle R2 + Drive + B2 avec compression.
   - ZIP (v1.2.0, Steve, 8 déc. 2026) : plusieurs fichiers peuvent être
     regroupés en un seul ZIP avant l'envoi (module FameZip,
     assets/js/fame-zip.js, chargé avant celui-ci) — analyse, puis
     compression (XchanGeCompression si chargé, sinon l'original est
     zippé tel quel), puis ZIP ; le gain s'affiche avant l'envoi
     (uploadZip / prepareZipUpload) et le ZIP se décompresse à la
     récupération (downloadZip). Les originaux d'une publication
     peuvent partir en un seul ZIP (backupOriginalsZip, arrière-plan,
     jamais bloquant). Seul le ZIP compressé part sur Drive.
   ========================================================================== */
(function () {
  "use strict";

  var VERSION = "1.4.0";
  var SERVER = "https://fame-server.thastevefame.workers.dev";
  var CONFIG_URL = SERVER + "/api/xchange/drive/config";
  var GIS_URL = "https://accounts.google.com/gsi/client";
  var DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
  var FOLDER_NAME = "XchanGe";
  /* Compte Google Drive de XchanGe, désigné par Steve (8 déc. 2026).
     Ce n'est pas un secret : c'est l'adresse pré-remplie (login_hint)
     dans l'authentification Google. La connexion OAuth elle-même doit
     être faite par Steve, dans le navigateur, avec ce compte. */
  var DRIVE_ACCOUNT = "4tedybear@gmail.com";
  var BACKUPS_KEY = "xchange-drive-backups-v1";
  /* --- Coffre froid 100 Go (Steve, 8 déc. 2026, 20 h 38) : le Drive
     XchanGe (4tedybear@gmail.com) garde les originaux, les archives ZIP
     et les sauvegardes. 100 Go = 100 * 1024^3 octets. Les budgets sont
     des plafonds souples côté client (alerte à 80 %) ; le plafond dur
     est côté serveur (v2, Kit1) — le client ne peut pas mesurer le
     Drive à lui seul, il comptabilise ses propres envois (liens
     enregistrés, § recordBackup). --- */
  var DRIVE_QUOTA_BYTES = 100 * 1024 * 1024 * 1024; /* 107 374 182 400 o */
  var COLD_VAULT_BUDGETS = {
    original: 60 * 1024 * 1024 * 1024,  /* originaux : 60 Go */
    zip: 25 * 1024 * 1024 * 1024,       /* archives ZIP : 25 Go */
    backup: 15 * 1024 * 1024 * 1024     /* sauvegardes : 15 Go */
  };
  var COLD_VAULT_WARN_PCT = 80; /* alerte (panneau + statut) à 80 % d'un budget ou du quota */
  /* Ratios de compression MESURÉS sur fichiers réels (8 déc. 2026,
     module xchange-compression.js v2.0.0) — pas des hypothèses :
     photo JPG 1600x2600 : 268 949 -> 38 254 o (7,03x, -86 %) ;
     vidéo 1080p 10 s à 20 Mb/s : 25 384 218 -> 3 905 982 o (6,50x, -85 %) ;
     audio WAV 3 min : 15 876 078 -> 2 615 895 o (6,07x, -84 %) ;
     JSON 6 143 o -> gzip 612 o (10,04x, -90 %) ; photo PNG 4000x3000
     bruitée : 3 199 874 -> 1 187 986 o (2,69x, -63 %). Le ZIP sans perte
     (DEFLATE) sur un média déjà compressé (JPEG/MP4/WebP) ne gagne
     presque rien : ratio ~1,00-1,05x — c'est pour cela que le coffre
     froid compte les originaux à ~1x et le site à ~6,5x. */
  var MEASURED_RATIOS = { photo: 7.03, video: 6.50, audio: 6.07, text: 10.04, zipLossless: 1.02 };
  /* Tailles typiques d'originaux (hypothèses affichées comme telles,
     pour l'estimation de capacité — voir estimateCapacity). */
  var TYPICAL_ORIGINALS = {
    photo: { bytes: 4000000, label: "photo JPEG téléphone (~4 Mo)" },
    video10s: { bytes: 25384218, label: "clip 1080p 10 s (~25 Mo)" },
    audio3min: { bytes: 15876078, label: "titre WAV 3 min (~16 Mo)" }
  };
  var CONFIG_TTL_MS = 5 * 60 * 1000;

  var _config = null;
  var _configAt = 0;
  var _configPromise = null;
  var _token = null;        /* mémoire seulement, jamais stocké */
  var _tokenExpiresAt = 0;
  var _folderId = null;     /* mémoire seulement */
  var _gisLoading = null;

  function lang() {
    return (typeof document !== "undefined" && document.documentElement.lang === "en") ? "en" : "fr";
  }
  function t(fr, en) { return lang() === "en" ? en : fr; }
  function fetchFn() {
    if (typeof fetch !== "undefined") return fetch;
    if (typeof window !== "undefined" && window.fetch) return window.fetch;
    return null;
  }
  function storeGet(key) {
    try { return (typeof window !== "undefined" && window.localStorage) ? window.localStorage.getItem(key) : null; } catch (e) { return null; }
  }
  function storeSet(key, value) {
    try { if (typeof window !== "undefined" && window.localStorage) window.localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }

  /* --- Helpers purs (testables). --- */
  function folderQuery(name) {
    return "mimeType = 'application/vnd.google-apps.folder' and name = '" +
      String(name || FOLDER_NAME).replace(/'/g, "\\'") + "' and trashed = false";
  }
  function driveFileMetadata(name, mimeType, folderId, kind) {
    /* appProperties : le type coffre-froid (original / zip / backup /
       compressed) est collé au fichier Drive lui-même, pour retrouver
       ce qui est un original, un ZIP ou une sauvegarde sans relire
       les liens locaux. */
    return { name: name, mimeType: mimeType || "application/octet-stream",
      parents: folderId ? [folderId] : [],
      appProperties: { xchangeKind: kind || "original", xchangeVault: "froid" } };
  }
  function isDriveId(v) {
    return /^[A-Za-z0-9_-]{10,}$/.test(String(v || ""));
  }
  function driveViewLink(id) {
    return "https://drive.google.com/file/d/" + id + "/view";
  }

  /* --- Configuration serveur (clientId public, activé ou non). --- */
  function getConfig(force) {
    var now = Date.now();
    if (!force && _config && now - _configAt < CONFIG_TTL_MS) return Promise.resolve(_config);
    if (_configPromise) return _configPromise;
    var f = fetchFn();
    if (!f) {
      _config = { enabled: false, reason: "sans-fetch" };
      _configAt = now;
      return Promise.resolve(_config);
    }
    _configPromise = f(CONFIG_URL, { method: "GET" })
      .then(function (res) {
        if (!res.ok) return { enabled: false, reason: "serveur-" + res.status };
        return res.json();
      })
      .then(function (data) {
        if (!data || typeof data !== "object" || !data.clientId) {
          return { enabled: false, reason: "config-invalide" };
        }
        return { enabled: !!data.enabled, clientId: data.clientId,
          folderName: data.folderName || FOLDER_NAME };
      })
      .catch(function () { return { enabled: false, reason: "hors-ligne" }; })
      .then(function (cfg) {
        _config = cfg;
        _configAt = Date.now();
        _configPromise = null;
        return cfg;
      });
    return _configPromise;
  }

  /* --- GIS : chargement à la demande, jeton en mémoire seulement. --- */
  function loadGis() {
    if (typeof window !== "undefined" && window.google &&
        window.google.accounts && window.google.accounts.oauth2) {
      return Promise.resolve(true);
    }
    if (_gisLoading) return _gisLoading;
    _gisLoading = new Promise(function (resolve) {
      if (typeof document === "undefined") { resolve(false); return; }
      var s = document.createElement("script");
      s.src = GIS_URL;
      s.async = true;
      s.onload = function () { resolve(true); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    });
    return _gisLoading;
  }
  function isConnected() {
    return !!(_token && Date.now() < _tokenExpiresAt - 60000);
  }
  function connect() {
    return getConfig().then(function (cfg) {
      if (!cfg.enabled || !cfg.clientId) {
        return Promise.reject(new Error(t("Google Drive n'est pas encore activé sur XchanGe.",
          "Google Drive is not enabled on XchanGe yet.")));
      }
      return loadGis().then(function (ok) {
        if (!ok || !window.google || !window.google.accounts) {
          return Promise.reject(new Error(t("Google ne répond pas — réessayez.",
            "Google is not responding — try again.")));
        }
        return new Promise(function (resolve, reject) {
          var client;
          try {
            client = window.google.accounts.oauth2.initTokenClient({
              client_id: cfg.clientId,
              scope: DRIVE_SCOPE,
              /* Pré-remplit le compte Google Drive de XchanGe désigné
                 par Steve : 4tedybear@gmail.com. */
              login_hint: DRIVE_ACCOUNT,
              callback: function (resp) {
                if (resp && resp.access_token) {
                  /* Jeton en mémoire seulement : jamais stocké. */
                  _token = resp.access_token;
                  _tokenExpiresAt = Date.now() +
                    (Number(resp.expires_in || 3600) * 1000);
                  resolve({ connected: true });
                } else {
                  reject(new Error(t("Connexion Google refusée.",
                    "Google connection refused.")));
                }
              }
            });
          } catch (e) {
            reject(new Error(t("Connexion Google impossible.",
              "Google connection impossible.")));
            return;
          }
          client.requestAccessToken({ prompt: "consent" });
        });
      });
    });
  }
  function disconnect() {
    var token = _token;
    _token = null;
    _tokenExpiresAt = 0;
    _folderId = null;
    if (token && typeof fetch !== "undefined") {
      fetch("https://oauth2.googleapis.com/revoke?token=" +
        encodeURIComponent(token), { method: "POST" }).catch(function () {});
    }
    return Promise.resolve({ connected: false });
  }
  function driveFetch(url, options) {
    if (!isConnected()) return Promise.reject(new Error("drive-non-connecte"));
    var opts = options || {};
    opts.headers = opts.headers || {};
    opts.headers.Authorization = "Bearer " + _token;
    return fetch(url, opts);
  }

  /* --- Dossier « XchanGe » dans le Drive de l'utilisateur. --- */
  function ensureFolder() {
    if (_folderId) return Promise.resolve(_folderId);
    var q = encodeURIComponent(folderQuery(FOLDER_NAME));
    return driveFetch("https://www.googleapis.com/drive/v3/files?q=" + q +
      "&fields=files(id,name)&pageSize=1")
      .then(function (res) { if (!res.ok) throw new Error("drive-" + res.status); return res.json(); })
      .then(function (data) {
        if (data && data.files && data.files.length) {
          _folderId = data.files[0].id;
          return _folderId;
        }
        return driveFetch("https://www.googleapis.com/drive/v3/files", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: FOLDER_NAME,
            mimeType: "application/vnd.google-apps.folder" })
        }).then(function (res) { if (!res.ok) throw new Error("drive-" + res.status); return res.json(); })
          .then(function (created) {
            _folderId = created.id;
            return _folderId;
          });
      });
  }

  /* --- Copie d'un ORIGINAL dans le Drive de l'utilisateur (coffre
     froid, v1.4.0, Steve, 8 déc. 2026, 20 h 38) : c'est le Drive qui
     garde les originaux, pas le site. L'original part tel quel (ou en
     ZIP via backupOriginalsZip) — jamais recompressé avec perte. --- */
  function uploadOriginal(file, meta) {
    if (!file) return Promise.resolve({ ok: false, reason: "fichier-vide" });
    if (!isConnected()) return Promise.resolve({ ok: false, reason: "drive-non-connecte" });
    return ensureFolder().then(function (folderId) {
      var metadata = driveFileMetadata(file.name || "original",
        file.type || "application/octet-stream", folderId,
        (meta && meta.kind) || "original");
      var boundary = "xchange-" + Date.now().toString(36);
      var metaPart = "--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
        JSON.stringify(metadata) + "\r\n";
      if (typeof file.arrayBuffer === "function") {
        return file.arrayBuffer().then(function (buf) {
          var m2 = meta || {};
          if (typeof file.size === "number") m2.bytes = file.size;
          return sendMultipart(boundary, metaPart, file.type, buf, m2);
        });
      }
      return Promise.resolve({ ok: false, reason: "lecture-impossible" });
    }).catch(function () { return { ok: false, reason: "drive-erreur" }; });
  }
  function sendMultipart(boundary, metaPart, mimeType, buf, meta) {
    var tail = "\r\n--" + boundary + "--";
    var body;
    if (typeof Blob !== "undefined") {
      body = new Blob([metaPart, new Blob([buf], { type: mimeType || "application/octet-stream" }), tail],
        { type: "multipart/related; boundary=" + boundary });
    } else {
      return Promise.resolve({ ok: false, reason: "blob-indisponible" });
    }
    return driveFetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink", {
      method: "POST",
      headers: { "Content-Type": "multipart/related; boundary=" + boundary },
      body: body
    }).then(function (res) { if (!res.ok) throw new Error("drive-" + res.status); return res.json(); })
      .then(function (data) {
        recordBackup({ id: data.id, name: data.name, link: data.webViewLink,
          kind: (meta && meta.kind) || "original", date: Date.now(),
          bytes: (meta && meta.bytes) || 0,
          compressed: !!(meta && meta.compressed),
          originalBytes: (meta && meta.originalBytes) || 0, vault: "froid" });
        return { ok: true, id: data.id, name: data.name, link: data.webViewLink };
      })
      .catch(function () { return { ok: false, reason: "drive-erreur" }; });
  }
  /* --- Envoi de la VERSION COMPRESSÉE (v1.3.0, Steve — gardé en
     v1.4.0) : l'appelant passe le blob DÉJÀ réduit (xchange-publier.js
     compresse avant d'appeler — c'est pour cela que publier ne bloque
     jamais sur la compression). Le kind est normalisé en "compressed"
     (copie de restauration rapide, budget des originaux), sauf "zip".
     L'original, lui, part par uploadOriginal / backupOriginalsZip. --- */
  function uploadCompressed(file, meta) {
    var m = meta || {};
    m.compressed = true;
    if (!m.kind || m.kind === "post" || m.kind === "photo" ||
        m.kind === "cover" || m.kind === "story") m.kind = "compressed";
    return uploadOriginal(file, m);
  }
  function recordBackup(rec) {
    var list = listBackups();
    list.unshift(rec);
    storeSet(BACKUPS_KEY, JSON.stringify(list.slice(0, 200)));
  }
  function listBackups() {
    try {
      var raw = storeGet(BACKUPS_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  /* Copie d'arrière-plan : ne bloque jamais la publication. */
  function backupOriginal(file, meta) {
    if (!isConnected() || !file) return Promise.resolve({ ok: false, reason: "drive-non-connecte" });
    return uploadOriginal(file, meta);
  }

  /* --- Coffre froid 100 Go : budgets, comptage local, estimation. --- */
  function formatBytes(n) {
    var v = Number(n) || 0;
    if (v >= 1024 * 1024 * 1024) return (v / (1024 * 1024 * 1024)).toFixed(1) + " Go";
    if (v >= 1024 * 1024) return (v / (1024 * 1024)).toFixed(1) + " Mo";
    if (v >= 1024) return (v / 1024).toFixed(1) + " Ko";
    return v + " o";
  }
  function budgetFor(kind) {
    /* "compressed" est une copie de restauration rapide d'un original :
       elle compte dans le budget des originaux. "post"/"photo"/"cover"/
       "story" (anciens appels) comptent aussi comme originaux. */
    if (kind === "zip") return COLD_VAULT_BUDGETS.zip;
    if (kind === "backup") return COLD_VAULT_BUDGETS.backup;
    return COLD_VAULT_BUDGETS.original;
  }
  function coldVaultUsage() {
    /* Comptage LOCAL seulement : somme des envois enregistrés par ce
       navigateur (recordBackup). Le vrai quota mesuré côté Drive arrive
       avec la v2 serveur (GET /api/xchange/drive/status) — en attendant,
       ce compteur sous-estime si d'autres appareils ont envoyé. */
    var byKind = { original: 0, zip: 0, backup: 0, compressed: 0 };
    var list = listBackups();
    var i, rec, k;
    for (i = 0; i < list.length; i++) {
      rec = list[i];
      k = (rec && (rec.kind === "zip" || rec.kind === "backup")) ? rec.kind
        : (rec && rec.compressed) ? "compressed" : "original";
      byKind[k] += Number((rec && rec.bytes) || 0);
    }
    var used = byKind.original + byKind.zip + byKind.backup + byKind.compressed;
    return { byKind: byKind, usedBytes: used,
      remainingBytes: Math.max(0, DRIVE_QUOTA_BYTES - used),
      usedPct: (used / DRIVE_QUOTA_BYTES) * 100 };
  }
  function coldVaultStatus() {
    var u = coldVaultUsage();
    function budgetStatus(kind, budget) {
      var used = kind === "zip" ? u.byKind.zip
        : kind === "backup" ? u.byKind.backup
        : u.byKind.original + u.byKind.compressed;
      return { kind: kind, budgetBytes: budget, usedBytes: used,
        remainingBytes: Math.max(0, budget - used),
        usedPct: (used / budget) * 100,
        warn: (used / budget) * 100 >= COLD_VAULT_WARN_PCT };
    }
    return { quotaBytes: DRIVE_QUOTA_BYTES, usedBytes: u.usedBytes,
      remainingBytes: u.remainingBytes, usedPct: u.usedPct,
      warn: u.usedPct >= COLD_VAULT_WARN_PCT,
      budgets: [budgetStatus("original", COLD_VAULT_BUDGETS.original),
        budgetStatus("zip", COLD_VAULT_BUDGETS.zip),
        budgetStatus("backup", COLD_VAULT_BUDGETS.backup)],
      localOnly: true };
  }
  /* Estimation de capacité à 100 Go, à partir des ratios MESURÉS
     (MEASURED_RATIOS) et des tailles typiques (TYPICAL_ORIGINALS).
     "originaux" = tels qu'ils partent dans le coffre froid (ZIP sans
     perte ~1,02x) ; "compresses" = ce que 100 Go contiendraient en
     versions site (WebP / VP9 / Opus). Pure et testable. */
  function estimateCapacity(quotaBytes) {
    var q = Number(quotaBytes) || DRIVE_QUOTA_BYTES;
    var zipR = MEASURED_RATIOS.zipLossless;
    function row(key, originalBytes, ratio, unitLabel) {
      var compressedBytes = Math.round(originalBytes / ratio);
      return { key: key, originalBytes: originalBytes,
        compressedBytes: compressedBytes, ratio: ratio,
        originauxDansQuota: Math.floor(q / (originalBytes / zipR)),
        compressesDansQuota: Math.floor(q / compressedBytes),
        unitLabel: unitLabel };
    }
    var photo = row("photo", TYPICAL_ORIGINALS.photo.bytes, MEASURED_RATIOS.photo, "photo");
    var video = row("video10s", TYPICAL_ORIGINALS.video10s.bytes, MEASURED_RATIOS.video, "clip 10 s");
    var audio = row("audio3min", TYPICAL_ORIGINALS.audio3min.bytes, MEASURED_RATIOS.audio, "titre 3 min");
    return { quotaBytes: q,
      originaux: { photos: photo.originauxDansQuota,
        clips10s: video.originauxDansQuota,
        heuresVideo1080p: +(video.originauxDansQuota * 10 / 3600).toFixed(1),
        titresWav: audio.originauxDansQuota,
        heuresAudioWav: Math.round(audio.originauxDansQuota * 3 / 60) },
      compresses: { photos: photo.compressesDansQuota,
        clips10s: video.compressesDansQuota,
        heuresVideo720p: +(video.compressesDansQuota * 10 / 3600).toFixed(1),
        titresOpus: audio.compressesDansQuota,
        heuresAudioOpus: Math.round(audio.compressesDansQuota * 3 / 60) },
      triangleEffectifGo: Math.round(10 * MEASURED_RATIOS.video +
        10 * MEASURED_RATIOS.video + (q / (1024 * 1024 * 1024)) * zipR),
      rows: [photo, video, audio] };
  }

  /* --- Compresser d'abord, puis envoyer (v1.4.0) : pour les appelants
     qui ont l'ORIGINAL sous la main. Compresse (XchanGeCompression),
     n'envoie que si la version réduite est vraiment plus petite — on
     ne grossit jamais un fichier. À ne pas confondre avec
     uploadCompressed, qui reçoit un blob DÉJÀ réduit. --- */
  function compressionApi() {
    if (typeof window !== "undefined" && window.XchanGeCompression) return window.XchanGeCompression;
    if (typeof globalThis !== "undefined" && globalThis.XchanGeCompression) return globalThis.XchanGeCompression;
    return null;
  }
  function compressThenUpload(file, meta) {
    if (!file) return Promise.resolve({ ok: false, reason: "fichier-vide" });
    if (!isConnected()) return Promise.resolve({ ok: false, reason: "drive-non-connecte" });
    var comp = compressionApi();
    if (!comp || typeof comp.compress !== "function") {
      return Promise.resolve({ ok: false, reason: "compression-non-disponible" });
    }
    var m = meta || {};
    return comp.compress(file, m.kind || "post").then(function (res) {
      if (!res || !res.compressed || !res.blob) {
        return { ok: false, reason: "pas-plus-petit" };
      }
      var blob = res.blob;
      var up = blob;
      if (typeof File !== "undefined") {
        try { up = new File([blob], file.name || "compresse", { type: blob.type || file.type }); } catch (e) { up = blob; }
      }
      var m2 = { kind: "compressed", compressed: true,
        originalBytes: (typeof file.size === "number") ? file.size : (res.originalBytes || 0),
        compressedBytes: res.compressedBytes || 0, savedPct: res.savedPct || 0 };
      return uploadCompressed(up, m2).then(function (r) {
        if (r.ok) { r.compressed = true; r.savedPct = m2.savedPct; }
        return r;
      });
    }).catch(function () { return { ok: false, reason: "compression-erreur" }; });
  }
  /* --- Sauvegarde (kind "backup", budget 15 Go) : export JSON,
     instantané, .bak — jamais affichée, jamais un média de post. --- */
  function uploadBackup(file, meta) {
    if (!file) return Promise.resolve({ ok: false, reason: "fichier-vide" });
    if (!isConnected()) return Promise.resolve({ ok: false, reason: "drive-non-connecte" });
    var m = meta || {};
    m.kind = "backup";
    return uploadOriginal(file, m);
  }
  function backupFile(file, meta) {
    if (!isConnected() || !file) return Promise.resolve({ ok: false, reason: "drive-non-connecte" });
    return uploadBackup(file, meta);
  }
  /* Copie d'arrière-plan de la VERSION COMPRESSÉE (v1.3.0, Steve) :
     le blob réduit que l'appelant a déjà compressé. Ne bloque jamais
     la publication. */
  function backupCompressed(file, meta) {
    if (!isConnected() || !file) return Promise.resolve({ ok: false, reason: "drive-non-connecte" });
    return uploadCompressed(file, meta);
  }

  /* --- ZIP : regrouper plusieurs fichiers en un seul ZIP avant l'envoi
     (FameZip, assets/js/fame-zip.js). Pipeline : analyse, puis
     compression (XchanGeCompression si chargé, sinon l'original est
     zippé tel quel), puis ZIP à compression maximale (DEFLATE, sans
     perte : l'original s'y retrouve à l'identique) — seul le ZIP part
     sur Drive, en coffre froid. Le gain s'affiche
     avant l'envoi (prepareZipUpload) ; downloadZip décompresse à la
     récupération. Sans FameZip : raison « zip-non-disponible », rien
     n'est envoyé. --- */
  function zipApi() {
    if (typeof window !== "undefined" && window.FameZip) return window.FameZip;
    if (typeof globalThis !== "undefined" && globalThis.FameZip) return globalThis.FameZip;
    return null;
  }
  function emptyZipReport(zipName) {
    return { ok: false, reason: "zip-non-disponible", zipBlob: null,
      zipName: zipName || "", files: [], originalBytes: 0, compressedBytes: 0,
      zipBytes: 0, compressionSavedPct: 0, zipSavedPct: 0, savedPct: 0 };
  }
  /* Prépare le ZIP (analyse + compression + ZIP) et rend le rapport de
     gain, sans rien envoyer : c'est ce qui s'affiche avant l'envoi. */
  function prepareZipUpload(files, opts) {
    var zip = zipApi();
    var o = opts || {};
    if (!zip || !zip.prepareZip) return Promise.resolve(emptyZipReport(o.zipName || ""));
    var compressor = null;
    if (typeof window !== "undefined" && window.XchanGeCompression) compressor = window.XchanGeCompression;
    else if (typeof globalThis !== "undefined" && globalThis.XchanGeCompression) compressor = globalThis.XchanGeCompression;
    return zip.prepareZip(files, { zipName: o.zipName,
      zipPrefix: o.zipPrefix || "xchange-fichiers", kind: o.kind || "post",
      compressor: compressor, deflate: o.deflate });
  }
  /* Envoie plusieurs fichiers regroupés en un seul ZIP sur Drive. */
  function uploadZip(files, meta) {
    var m = meta || {};
    return prepareZipUpload(files, m.zipOptions).then(function (prep) {
      if (!prep.ok) return { ok: false, reason: prep.reason || "zip-impossible" };
      var zipFile = prep.zipBlob;
      if (typeof File !== "undefined") {
        try { zipFile = new File([prep.zipBlob], prep.zipName, { type: "application/zip" }); } catch (e) {}
      } else if (prep.zipBlob) {
        try { prep.zipBlob.name = prep.zipName; } catch (e) {}
      }
      return uploadCompressed(zipFile, { kind: "zip" }).then(function (res) {
        if (res.ok) { res.report = prep; res.zipName = prep.zipName; }
        return res;
      });
    });
  }
  /* Copie d'arrière-plan des originaux d'une publication, en un seul
     ZIP : ne bloque jamais la publication. */
  function backupOriginalsZip(files, meta) {
    if (!isConnected() || !files || !files.length) {
      return Promise.resolve({ ok: false, reason: "drive-non-connecte" });
    }
    return uploadZip(files, meta);
  }
  function downloadBlob(id) {
    if (!isDriveId(id)) return Promise.resolve({ ok: false, reason: "id-invalide" });
    if (!isConnected()) return Promise.resolve({ ok: false, reason: "drive-non-connecte" });
    return driveFetch("https://www.googleapis.com/drive/v3/files/" +
      encodeURIComponent(id) + "?alt=media")
      .then(function (res) { if (!res.ok) throw new Error("drive-" + res.status); return res.arrayBuffer(); })
      .then(function (buf) { return { ok: true, id: id, buffer: buf }; })
      .catch(function () { return { ok: false, reason: "drive-erreur" }; });
  }
  /* Récupère un ZIP depuis Drive et le décompresse (fichiers d'origine). */
  function downloadZip(id) {
    var zip = zipApi();
    if (!zip || !zip.unzip) return Promise.resolve({ ok: false, reason: "zip-non-disponible" });
    return downloadBlob(id).then(function (res) {
      if (!res.ok) return res;
      return zip.unzip(res.buffer).then(function (files) {
        return { ok: true, id: id, files: files };
      }).catch(function (err) {
        return { ok: false, reason: (err && err.message) || "zip-invalide" };
      });
    });
  }

  /* --- Panneau dans le formulaire de profil (profils.html). --- */
  function mountPanel(container) {
    if (typeof document === "undefined" || !container) return false;
    function render() {
      container.innerHTML = "";
      var title = document.createElement("h4");
      title.textContent = t("Stockage des originaux — Google Drive : coffre froid (optionnel)",
        "Storage for my originals — Google Drive: cold vault (optional)");
      container.appendChild(title);
      var note = document.createElement("p");
      note.className = "note";
      note.textContent = t("Compte Google Drive de XchanGe : 4tedybear@gmail.com — connectez-vous avec ce compte Google : vos photos et vidéos s'affichent depuis le stockage XchanGe (Cloudflare R2), et leurs originaux sont aussi copiés dans un dossier « XchanGe » de ce Drive — le site ne garde que la version compressée, jamais l'original ; XchanGe ne garde que le lien, vos fichiers restent à vous.",
        "XchanGe Google Drive account: 4tedybear@gmail.com — sign in with this Google account: your photos and videos are shown from XchanGe storage (Cloudflare R2), and their originals are also copied to an « XchanGe » folder in this Drive — the site only keeps the compressed version, never the original; XchanGe only keeps the link, your files stay yours.");
      container.appendChild(note);
      var zipNote = document.createElement("p");
      zipNote.className = "note";
      zipNote.textContent = t("ZIP : plusieurs fichiers peuvent être regroupés en un seul ZIP avant l'envoi — analyse, puis compression, puis ZIP ; le gain s'affiche avant l'envoi, et le ZIP se décompresse à la récupération.",
        "ZIP: several files can be grouped into a single ZIP before upload — analysis, then compression, then ZIP; the gain is shown before sending, and the ZIP can be unzipped when retrieved.");
      container.appendChild(zipNote);
      var vaultNote = document.createElement("p");
      vaultNote.className = "note";
      vaultNote.textContent = t("Coffre froid 100 Go (Steve, 8 déc. 2026) : ce Drive garde vos originaux, vos archives ZIP et vos sauvegardes — budgets 60 Go originaux / 25 Go ZIP / 15 Go sauvegardes. Le site, lui, ne garde que la version compressée, jamais l'original.",
        "Cold vault 100 GB (Steve, Dec 8, 2026): this Drive keeps your originals, your ZIP archives and your backups — budgets 60 GB originals / 25 GB ZIP / 15 GB backups. The site itself only keeps the compressed version, never the original.");
      container.appendChild(vaultNote);
      var vaultUsage = document.createElement("p");
      vaultUsage.className = "note drive-vault-usage";
      container.appendChild(vaultUsage);
      var status = document.createElement("p");
      status.className = "drive-status";
      status.setAttribute("role", "status");
      container.appendChild(status);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-ghost drive-btn";
      container.appendChild(btn);
      var backups = document.createElement("p");
      backups.className = "note drive-backups";
      container.appendChild(backups);
      var refresh = function () {
        var list = listBackups();
        var vault = coldVaultStatus();
        vaultUsage.textContent = t("Coffre froid : " + formatBytes(vault.usedBytes) + " / 100 Go utilisés (" + vault.usedPct.toFixed(1) + " % — comptage local, mesure serveur à venir)" + (vault.warn ? " — seuil 80 % atteint." : ""),
          "Cold vault: " + formatBytes(vault.usedBytes) + " / 100 GB used (" + vault.usedPct.toFixed(1) + "% — local count, server measurement coming)" + (vault.warn ? " — 80% threshold reached." : ""));
        backups.textContent = list.length
          ? t(list.length + " original(aux) / ZIP / sauvegarde(s) copié(s) dans votre Google Drive.",
            list.length + " original(s) / ZIP / backup(s) copied to your Google Drive.")
          : "";
        getConfig().then(function (cfg) {
          if (!cfg.enabled) {
            status.textContent = t("Google Drive pas encore activé sur XchanGe (configuration serveur à venir).",
              "Google Drive not enabled on XchanGe yet (server setup pending).");
            btn.disabled = true;
            btn.textContent = t("Connecter Google Drive", "Connect Google Drive");
            return;
          }
          btn.disabled = false;
          if (isConnected()) {
            status.textContent = t("Connecté au Google Drive de 4tedybear@gmail.com — les originaux de vos prochaines publications y seront copiés (coffre froid 100 Go), dossier « XchanGe ».",
              "Connected to the 4tedybear@gmail.com Google Drive — originals of your next posts will be copied there (cold vault 100 GB), in the « XchanGe » folder.");
            btn.textContent = t("Déconnecter Google Drive", "Disconnect Google Drive");
          } else {
            status.textContent = t("Non connecté — connectez-vous avec le compte 4tedybear@gmail.com.",
              "Not connected — sign in with the 4tedybear@gmail.com account.");
            btn.textContent = t("Connecter Google Drive", "Connect Google Drive");
          }
        });
      };
      btn.addEventListener("click", function () {
        if (isConnected()) {
          disconnect().then(refresh);
        } else {
          status.textContent = t("Connexion à Google…", "Connecting to Google…");
          connect().then(refresh).catch(function (err) {
            status.textContent = err && err.message ? err.message :
              t("Connexion impossible.", "Connection impossible.");
          });
        }
      });
      refresh();
      return true;
    }
    render();
    return true;
  }

  var api = {
    VERSION: VERSION,
    SERVER: SERVER,
    DRIVE_SCOPE: DRIVE_SCOPE,
    DRIVE_ACCOUNT: DRIVE_ACCOUNT,
    FOLDER_NAME: FOLDER_NAME,
    DRIVE_QUOTA_BYTES: DRIVE_QUOTA_BYTES,
    COLD_VAULT_BUDGETS: COLD_VAULT_BUDGETS,
    COLD_VAULT_WARN_PCT: COLD_VAULT_WARN_PCT,
    MEASURED_RATIOS: MEASURED_RATIOS,
    TYPICAL_ORIGINALS: TYPICAL_ORIGINALS,
    coldVaultUsage: coldVaultUsage,
    coldVaultStatus: coldVaultStatus,
    budgetFor: budgetFor,
    estimateCapacity: estimateCapacity,
    formatBytes: formatBytes,
    compressThenUpload: compressThenUpload,
    uploadBackup: uploadBackup,
    backupFile: backupFile,
    getConfig: getConfig,
    connect: connect,
    disconnect: disconnect,
    isConnected: isConnected,
    uploadOriginal: uploadOriginal,
    backupOriginal: backupOriginal,
    uploadCompressed: uploadCompressed,
    backupCompressed: backupCompressed,
    prepareZipUpload: prepareZipUpload,
    uploadZip: uploadZip,
    backupOriginalsZip: backupOriginalsZip,
    downloadBlob: downloadBlob,
    downloadZip: downloadZip,
    listBackups: listBackups,
    mountPanel: mountPanel,
    folderQuery: folderQuery,
    driveFileMetadata: driveFileMetadata,
    isDriveId: isDriveId,
    driveViewLink: driveViewLink
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.XchanGeDrive = api;
})();
