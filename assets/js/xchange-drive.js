/* ==========================================================================
   XchanGe — Google Drive en option v1.3.0 (8 déc. 2026, Steve)
   L'utilisateur peut connecter SON compte Google Drive : les versions
   RÉDUITES (compressées) de ses photos/vidéos sont aussi copiées dans
   un dossier « XchanGe » de son Drive, et XchanGe ne garde que le lien
   (id Drive + lien).
   v1.3.0 (8 déc. 2026, Steve) : NOUVELLE RÈGLE — l'original n'est
   JAMAIS envoyé, ni sur XchanGe ni sur Google Drive. Avant, Drive
   gardait l'original ; cette règle est REMPLACÉE : seul le fichier
   COMPRESSÉ part vers Drive (uploadCompressed / backupCompressed —
   xchange-publier.js leur passe le blob réduit, jamais l'original).
   uploadOriginal / backupOriginal restent exportés comme alias
   historiques : ils envoient le blob qu'on leur donne — l'appelant
   doit désormais leur passer la version réduite, jamais l'original.
   - Compte Google Drive désigné pour XchanGe : 4tedybear@gmail.com
     (Steve, 8 déc. 2026). L'authentification Google pré-remplit ce
     compte (login_hint) : Steve se connecte avec ce compte-là, et
     le dossier « XchanGe » est créé dans ce Drive-là. Aucun autre
     compte n'est proposé par défaut.
   - R2 reste le stockage principal et l'affichage : les posts affichent
     toujours l'URL R2. Drive est la copie « originaux » de l'utilisateur,
     jamais l'affichage public — un fichier Drive privé ne doit pas
     devenir public parce qu'il est dans un post.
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
   - ZIP (v1.2.0, Steve, 8 déc. 2026) : plusieurs fichiers peuvent être
     regroupés en un seul ZIP avant l'envoi (module FameZip,
     assets/js/fame-zip.js, chargé avant celui-ci) — analyse, puis
     compression (XchanGeCompression si chargé, sinon l'original est
     zippé tel quel), puis ZIP ; le gain s'affiche avant l'envoi
     (uploadZip / prepareZipUpload) et le ZIP se décompresse à la
     récupération (downloadZip). Les versions réduites d'une publication
     peuvent partir en un seul ZIP (backupOriginalsZip, arrière-plan,
     jamais bloquant — nom historique, le ZIP ne contient que les
     versions réduites). Seul le ZIP compressé part sur Drive.
   ========================================================================== */
(function () {
  "use strict";

  var VERSION = "1.3.0";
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
  function driveFileMetadata(name, mimeType, folderId) {
    return { name: name, mimeType: mimeType || "application/octet-stream",
      parents: folderId ? [folderId] : [] };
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

  /* --- Envoi d'un fichier dans le Drive de l'utilisateur.
     v1.3.0 (Steve) : l'appelant doit passer la VERSION COMPRESSÉE
     (uploadCompressed / backupCompressed) — l'original n'est jamais
     envoyé, ni sur XchanGe ni sur Drive. uploadOriginal reste un
     alias historique : il envoie le blob reçu, quel qu'il soit. --- */
  function uploadOriginal(file, meta) {
    if (!file) return Promise.resolve({ ok: false, reason: "fichier-vide" });
    if (!isConnected()) return Promise.resolve({ ok: false, reason: "drive-non-connecte" });
    return ensureFolder().then(function (folderId) {
      var metadata = driveFileMetadata(file.name || "original",
        file.type || "application/octet-stream", folderId);
      var boundary = "xchange-" + Date.now().toString(36);
      var metaPart = "--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
        JSON.stringify(metadata) + "\r\n";
      if (typeof file.arrayBuffer === "function") {
        return file.arrayBuffer().then(function (buf) {
          return sendMultipart(boundary, metaPart, file.type, buf, meta);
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
          kind: (meta && meta.kind) || "post", date: Date.now(),
          compressed: !!(meta && meta.compressed) });
        return { ok: true, id: data.id, name: data.name, link: data.webViewLink };
      })
      .catch(function () { return { ok: false, reason: "drive-erreur" }; });
  }
  /* --- Envoi de la VERSION COMPRESSÉE seulement (v1.3.0, Steve) :
     c'est le seul chemin d'envoi vers Drive pour un fichier de post —
     l'original n'est jamais envoyé. --- */
  function uploadCompressed(file, meta) {
    var m = meta || {};
    m.compressed = true;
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
  /* Copie d'arrière-plan de la VERSION COMPRESSÉE (v1.3.0, Steve) :
     seul chemin à utiliser pour un fichier de post. */
  function backupCompressed(file, meta) {
    if (!isConnected() || !file) return Promise.resolve({ ok: false, reason: "drive-non-connecte" });
    return uploadCompressed(file, meta);
  }

  /* --- ZIP : regrouper plusieurs fichiers en un seul ZIP avant l'envoi
     (FameZip, assets/js/fame-zip.js). Pipeline : analyse, puis
     compression (XchanGeCompression si chargé), puis ZIP — seul le ZIP
     compressé part sur Drive, jamais les originaux. Le gain s'affiche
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
      title.textContent = t("Stockage des versions réduites — Google Drive (optionnel)",
        "Storage for reduced versions — Google Drive (optional)");
      container.appendChild(title);
      var note = document.createElement("p");
      note.className = "note";
      note.textContent = t("Compte Google Drive de XchanGe : 4tedybear@gmail.com — connectez-vous avec ce compte Google : vos photos et vidéos s'affichent depuis le stockage XchanGe (Cloudflare R2), et leurs versions réduites (compressées) sont aussi copiées dans un dossier « XchanGe » de ce Drive — l'original n'est jamais envoyé, ni sur XchanGe ni sur Drive ; XchanGe ne garde que le lien, vos fichiers restent à vous.",
        "XchanGe Google Drive account: 4tedybear@gmail.com — sign in with this Google account: your photos and videos are shown from XchanGe storage (Cloudflare R2), and their reduced (compressed) versions are also copied to an « XchanGe » folder in this Drive — the original is never sent, neither to XchanGe nor to Drive; XchanGe only keeps the link, your files stay yours.");
      container.appendChild(note);
      var zipNote = document.createElement("p");
      zipNote.className = "note";
      zipNote.textContent = t("ZIP : plusieurs fichiers peuvent être regroupés en un seul ZIP avant l'envoi — analyse, puis compression, puis ZIP ; le gain s'affiche avant l'envoi, et le ZIP se décompresse à la récupération.",
        "ZIP: several files can be grouped into a single ZIP before upload — analysis, then compression, then ZIP; the gain is shown before sending, and the ZIP can be unzipped when retrieved.");
      container.appendChild(zipNote);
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
        backups.textContent = list.length
          ? t(list.length + " version(s) réduite(s) copiée(s) dans votre Google Drive.",
            list.length + " reduced version(s) copied to your Google Drive.")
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
            status.textContent = t("Connecté au Google Drive de 4tedybear@gmail.com — les versions réduites (compressées) de vos prochaines publications y seront copiées, dossier « XchanGe ».",
              "Connected to the 4tedybear@gmail.com Google Drive — reduced (compressed) versions of your next posts will be copied there, in the « XchanGe » folder.");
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
