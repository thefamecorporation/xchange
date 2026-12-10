/* Boîte Drive unifiée — XchanGe (v1.0.0, 9 déc. 2026, Steve).
   UNE SEULE boîte, 3 espaces reliés par hyperliens :
     Espace 1 — XchanGe · 4tedybear@gmail.com · dossier « XchanGe » · 100 Go
     Espace 2 — XchanGe · sfame1979@gmail.com · dossier « XChange » · 400 Go
     Espace 3 — OMEGA AI · sfame1979@gmail.com · dossier « OMEGA AI » · 400 Go
       (quota partagé avec l'espace 2 : même compte sfame1979 — le total
       distinct n'est donc PAS 900 Go ; XchanGe totalise 500 Go.)
   Données réelles seulement (serveur fame-server) : statut public
   /api/xchange/drive/status ; listes / téléversements / dossiers via
   session FamePin (en-tête X-Login-Session) ; Drive OMEGA AI en lecture
   seule, session requise. Sans session ou sans serveur : message clair,
   jamais de fausses données. Aucun secret, aucun mot de passe, aucun
   PIN dans ce fichier. */
(function () {
  "use strict";
  var VERSION = "1.0.0";
  var FAME_SERVER = "https://fame-server.thastevefame.workers.dev";
  var STATUS_URL = FAME_SERVER + "/api/xchange/drive/status";
  var FILES_URL = FAME_SERVER + "/api/xchange/drive/files";
  var FILE_URL = FAME_SERVER + "/api/xchange/drive/file";
  var UPLOAD_URL = FAME_SERVER + "/api/xchange/drive/upload";
  var FOLDER_URL = FAME_SERVER + "/api/xchange/drive/folder";
  var OMEGA_STATUS_URL = FAME_SERVER + "/api/omega/drive/status";
  var OMEGA_LIST_URL = FAME_SERVER + "/api/omega/drive/list";
  var DRIVE_FOLDER_URL = "https://drive.google.com/drive/folders/";
  var GO = 1024 * 1024 * 1024;
  var MO = 1024 * 1024;
  var PAGE_SIZE = 50;

  /* Espaces — identifiants de dossiers vérifiés :
     1 et 2 : statut live /api/xchange/drive/status (9 déc. 2026).
     3 : lien envoyé par Steve le 9 déc. 2026 à 23 h 24. */
  var SPACES = [
    { key: "drive1", panelId: "espace-drive1", app: "XchanGe", account: "4tedybear@gmail.com", folderName: "XchanGe", folderId: "1kR1PmuVay-CG1pWAttDVGSNdVqQLV_o8", quotaBytes: 100 * GO, drive: "1", writable: true },
    { key: "drive2", panelId: "espace-drive2", app: "XchanGe", account: "sfame1979@gmail.com", folderName: "XChange", folderId: "1qDUrq-7ALQdQugj8K__QG7obep7Iq4Zj", quotaBytes: 400 * GO, drive: "2", writable: true },
    { key: "omega", panelId: "espace-omega", app: "OMEGA AI", account: "sfame1979@gmail.com", folderName: "OMEGA AI", folderId: "1JEUjkGVWsFdbrR2FkTUtlZopV_15Z7k8", quotaBytes: 400 * GO, drive: null, writable: false }
  ];
  var SPACE_BY_KEY = {};
  SPACES.forEach(function (s) { SPACE_BY_KEY[s.key] = s; });

  function t(fr, en) {
    try {
      var lang = (document.documentElement.lang || "fr").slice(0, 2);
      return lang === "en" ? en : fr;
    } catch (e) { return fr; }
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function isDriveId(id) {
    return typeof id === "string" && /^[A-Za-z0-9_-]{10,64}$/.test(id);
  }
  function formatBytes(n) {
    if (typeof n !== "number" || isNaN(n) || n < 0) return "—";
    if (n >= GO) return (n / GO).toFixed(1).replace(".", ",") + " Go";
    if (n >= MO) return (n / MO).toFixed(1).replace(".", ",") + " Mo";
    if (n >= 1024) return (n / 1024).toFixed(0) + " Ko";
    return n + " o";
  }
  function formatPct(n) {
    if (typeof n !== "number" || isNaN(n)) return "—";
    return (Math.round(n * 10) / 10).toString().replace(".", ",") + " %";
  }
  function formatDate(s) {
    if (!s) return "—";
    try { var d = new Date(s); if (isNaN(d.getTime())) return "—"; return d.toLocaleDateString(document.documentElement.lang === "en" ? "en-CA" : "fr-CA"); }
    catch (e) { return "—"; }
  }
  function authHeaders() {
    try {
      if (typeof window !== "undefined" && window.FamePin && FamePin.authHeaders) return FamePin.authHeaders() || {};
    } catch (e) { /* pas de session */ }
    return {};
  }
  function fetchFn() {
    return (typeof window !== "undefined" && typeof window.fetch === "function") ? window.fetch.bind(window) : null;
  }
  function apiGetJson(url, withAuth) {
    var f = fetchFn();
    if (!f) return Promise.resolve({ ok: false, status: 0, reason: "sans-fetch" });
    var opts = { method: "GET", headers: withAuth ? authHeaders() : {} };
    return f(url, opts).then(function (res) {
      if (!res.ok) {
        return res.json().catch(function () { return null; }).then(function (data) {
          return { ok: false, status: res.status, reason: (data && data.error) ? data.error : ("serveur-" + res.status) };
        });
      }
      return res.json().then(function (data) { return { ok: true, status: res.status, data: data }; })
        .catch(function () { return { ok: false, status: res.status, reason: "reponse-invalide" }; });
    }).catch(function () { return { ok: false, status: 0, reason: "hors-ligne" }; });
  }
  function sha256Hex(blob) {
    try {
      if (!window.crypto || !window.crypto.subtle || !window.crypto.subtle.digest) return Promise.resolve(null);
      return blob.arrayBuffer().then(function (buf) {
        return window.crypto.subtle.digest("SHA-256", buf);
      }).then(function (hash) {
        var bytes = new Uint8Array(hash), out = "";
        for (var i = 0; i < bytes.length; i++) out += ("0" + bytes[i].toString(16)).slice(-2);
        return out;
      }).catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function panelEl(space) { return document.getElementById(space.panelId); }
  function statusEl(space) { var p = panelEl(space); return p ? p.querySelector(".drive-status") : null; }
  function setStatus(space, msg) { var el = statusEl(space); if (el) el.textContent = msg; }

  /* --- État par espace --- */
  var state = {};
  SPACES.forEach(function (s) {
    state[s.key] = { folderId: null, folderName: s.folderName, breadcrumbs: [], q: "", type: "all", sort: "name_asc", pageToken: null, files: [], loaded: false, loading: false };
  });

  /* --- Navigation entre espaces (hyperliens + ancre #espace-…) --- */
  function currentSpaceKey() {
    var h = "";
    try { h = (window.location.hash || "").replace(/^#/, ""); } catch (e) { h = ""; }
    var found = null;
    SPACES.forEach(function (s) { if (s.panelId === h) found = s.key; });
    return found || "drive1";
  }
  function showSpace(key, opts) {
    var space = SPACE_BY_KEY[key] || SPACE_BY_KEY.drive1;
    SPACES.forEach(function (s) {
      var p = panelEl(s);
      if (p) p.hidden = (s.key !== space.key);
    });
    var links = document.querySelectorAll("[data-space-link]");
    for (var i = 0; i < links.length; i++) {
      var lk = links[i];
      var active = lk.getAttribute("data-space-link") === space.key;
      if (active) lk.setAttribute("aria-current", "true"); else lk.removeAttribute("aria-current");
      if (lk.classList) lk.classList.toggle("active", active);
    }
    if (!opts || !opts.noHash) {
      try {
        if (window.history && window.history.replaceState) window.history.replaceState(null, "", "#" + space.panelId);
        else window.location.hash = space.panelId;
      } catch (e) { /* ancre ignorée */ }
    }
    loadSpace(space.key);
  }
  function bindSpaceLinks() {
    var links = document.querySelectorAll("[data-space-link]");
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener("click", function (ev) {
        var key = this.getAttribute("data-space-link");
        if (!SPACE_BY_KEY[key]) return;
        ev.preventDefault();
        showSpace(key);
        var p = panelEl(SPACE_BY_KEY[key]);
        if (p && p.scrollIntoView) { try { p.scrollIntoView({ block: "start" }); } catch (e) { /* défilement ignoré */ } }
      });
    }
    window.addEventListener("hashchange", function () { showSpace(currentSpaceKey(), { noHash: true }); });
  }

  /* --- Quotas (statut public XchanGe + statut OMEGA AI avec session) --- */
  function setGauge(space, usedBytes, quotaBytes) {
    var p = panelEl(space);
    if (!p) return;
    var bar = p.querySelector(".drive-gauge i");
    var txt = p.querySelector(".drive-quota-text");
    if (typeof usedBytes !== "number" || typeof quotaBytes !== "number" || quotaBytes <= 0) {
      if (bar) bar.style.width = "0%";
      if (txt) txt.textContent = t("Quota indisponible pour l'instant.", "Quota unavailable right now.");
      return;
    }
    var pct = Math.min(100, (usedBytes / quotaBytes) * 100);
    if (bar) bar.style.width = pct.toFixed(1) + "%";
    if (txt) txt.textContent = formatBytes(usedBytes) + " " + t("utilisés sur", "used of") + " " + formatBytes(quotaBytes) + " (" + formatPct(pct) + ")";
  }
  function loadXchangeStatus() {
    return apiGetJson(STATUS_URL, false).then(function (r) {
      if (!r.ok || !r.data || typeof r.data !== "object") {
        setGauge(SPACE_BY_KEY.drive1, null, null);
        setGauge(SPACE_BY_KEY.drive2, null, null);
        return;
      }
      var drives = Array.isArray(r.data.drives) ? r.data.drives : [];
      drives.forEach(function (d) {
        var key = d.key === "drive2" ? "drive2" : "drive1";
        setGauge(SPACE_BY_KEY[key],
          typeof d.quotaUsedBytes === "number" ? d.quotaUsedBytes : null,
          typeof d.quotaBytes === "number" ? d.quotaBytes : SPACE_BY_KEY[key].quotaBytes);
      });
      var totalEl = document.getElementById("drive-unifie-total");
      if (totalEl && typeof r.data.totalQuotaBytes === "number" && typeof r.data.totalQuotaUsedBytes === "number") {
        totalEl.textContent = t("Total XchanGe : ", "XchanGe total: ") +
          formatBytes(r.data.totalQuotaUsedBytes) + " " + t("utilisés sur", "used of") + " " +
          formatBytes(r.data.totalQuotaBytes) + " (" + formatPct(r.data.totalQuotaPct) + ")";
      }
    });
  }
  function loadOmegaStatus() {
    var space = SPACE_BY_KEY.omega;
    var pending = panelEl(space) ? panelEl(space).querySelector(".drive-omega-pending") : null;
    return apiGetJson(OMEGA_STATUS_URL, true).then(function (r) {
      if (!r.ok && r.status === 401) {
        setGauge(space, null, null);
        if (pending) pending.hidden = false;
        setStatus(space, t("Connectez-vous pour voir l'état du Drive OMEGA AI.", "Sign in to see the OMEGA AI Drive status."));
        return { configured: false, reason: "unauthorized" };
      }
      if (!r.ok || !r.data || typeof r.data !== "object") {
        setGauge(space, null, null);
        if (pending) pending.hidden = false;
        setStatus(space, t("État du Drive OMEGA AI indisponible pour l'instant.", "OMEGA AI Drive status unavailable right now."));
        return { configured: false, reason: r.reason || "indisponible" };
      }
      var f = r.data.omegaFolder || {};
      if (!f.configured || !f.folderId) {
        setGauge(space, null, null);
        if (pending) pending.hidden = false;
        setStatus(space, t("Espace OMEGA AI en attente de connexion : l'identifiant du dossier doit encore être posé côté serveur, puis le serveur redéployé.", "OMEGA AI space waiting to be connected: the folder ID still has to be set on the server, then the server redeployed."));
        return { configured: false, reason: "not-configured" };
      }
      if (pending) pending.hidden = true;
      setGauge(space, typeof f.usageBytes === "number" ? f.usageBytes : null, typeof f.quotaBytes === "number" ? f.quotaBytes : space.quotaBytes);
      setStatus(space, "");
      return { configured: true, folderId: f.folderId, folderFound: !!f.folderFound };
    });
  }

  /* --- Listes de fichiers --- */
  function fileKindLabel(f) {
    if (f.kind) return f.kind;
    var mt = f.mimeType || "";
    if (mt === "application/vnd.google-apps.folder") return "folder";
    if (mt.indexOf("image/") === 0) return "image";
    if (mt.indexOf("video/") === 0) return "video";
    if (mt.indexOf("audio/") === 0) return "audio";
    return "other";
  }
  function renderBreadcrumbs(space) {
    var p = panelEl(space);
    if (!p) return;
    var bc = p.querySelector(".drive-breadcrumbs");
    if (!bc) return;
    var st = state[space.key];
    if (!st.breadcrumbs || st.breadcrumbs.length === 0) { bc.textContent = ""; return; }
    bc.innerHTML = "";
    st.breadcrumbs.forEach(function (crumb, idx) {
      if (idx > 0) { var sep = document.createElement("span"); sep.textContent = " / "; bc.appendChild(sep); }
      var a = document.createElement("a");
      a.href = "#" + space.panelId;
      a.textContent = crumb.name || space.folderName;
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        st.folderId = crumb.id; st.pageToken = null;
        loadFiles(space.key);
      });
      bc.appendChild(a);
    });
  }
  function renderFiles(space) {
    var p = panelEl(space);
    if (!p) return;
    var list = p.querySelector(".drive-file-list");
    if (!list) return;
    var st = state[space.key];
    renderBreadcrumbs(space);
    list.innerHTML = "";
    if (!st.files || st.files.length === 0) {
      var li = document.createElement("li");
      li.className = "drive-file-empty";
      li.textContent = t("Aucun fichier dans cet espace pour l'instant.", "No files in this space yet.");
      list.appendChild(li);
    }
    (st.files || []).forEach(function (f) {
      var li = document.createElement("li");
      li.className = "drive-file";
      var isFolder = fileKindLabel(f) === "folder" || f.mimeType === "application/vnd.google-apps.folder";
      var name = document.createElement(isFolder ? "a" : "span");
      name.className = "drive-file-name";
      name.textContent = f.name || f.id || "—";
      if (isFolder) {
        name.href = "#" + space.panelId;
        name.addEventListener("click", function (ev) {
          ev.preventDefault();
          st.folderId = f.id; st.pageToken = null;
          loadFiles(space.key);
        });
      }
      li.appendChild(name);
      var meta = document.createElement("span");
      meta.className = "drive-file-kind";
      meta.textContent = fileKindLabel(f);
      li.appendChild(meta);
      var size = document.createElement("span");
      size.className = "drive-file-size";
      size.textContent = (typeof f.size_bytes === "number") ? formatBytes(f.size_bytes) : (typeof f.size === "number" ? formatBytes(f.size) : "—");
      li.appendChild(size);
      var date = document.createElement("span");
      date.className = "drive-file-date";
      date.textContent = formatDate(f.modifiedTime);
      li.appendChild(date);
      var actions = document.createElement("span");
      actions.className = "drive-file-actions";
      if (!isFolder) {
        if (space.writable) {
          var dl = document.createElement("button");
          dl.type = "button";
          dl.className = "btn btn-small drive-btn-small";
          dl.textContent = t("Télécharger", "Download");
          dl.addEventListener("click", function () { downloadXchangeFile(space, f); });
          actions.appendChild(dl);
        }
        if (f.webViewLink) {
          var open = document.createElement("a");
          open.className = "btn btn-small drive-btn-small";
          open.href = f.webViewLink;
          open.target = "_blank";
          open.rel = "noopener";
          open.textContent = t("Ouvrir dans Drive ↗", "Open in Drive ↗");
          actions.appendChild(open);
        }
      }
      li.appendChild(actions);
      list.appendChild(li);
    });
    var more = p.querySelector(".drive-more");
    if (more) more.hidden = !st.pageToken;
  }
  function loadFiles(key) {
    var space = SPACE_BY_KEY[key];
    if (!space) return Promise.resolve();
    var st = state[key];
    if (st.loading) return Promise.resolve();
    st.loading = true;
    setStatus(space, t("Chargement…", "Loading…"));
    var url;
    if (key === "omega") {
      var params = ["pageSize=" + PAGE_SIZE];
      if (st.folderId) params.push("folderId=" + encodeURIComponent(st.folderId));
      if (st.pageToken) params.push("pageToken=" + encodeURIComponent(st.pageToken));
      url = OMEGA_LIST_URL + "?" + params.join("&");
    } else {
      var qp = ["drive=" + encodeURIComponent(space.drive), "pageSize=" + PAGE_SIZE];
      if (st.folderId) qp.push("folderId=" + encodeURIComponent(st.folderId));
      if (st.q) qp.push("q=" + encodeURIComponent(st.q));
      if (st.type && st.type !== "all") qp.push("type=" + encodeURIComponent(st.type));
      if (st.sort) qp.push("sort=" + encodeURIComponent(st.sort));
      if (st.pageToken) qp.push("pageToken=" + encodeURIComponent(st.pageToken));
      url = FILES_URL + "?" + qp.join("&");
    }
    return apiGetJson(url, true).then(function (r) {
      st.loading = false;
      if (!r.ok && r.status === 401) {
        st.files = []; st.pageToken = null;
        renderFiles(space);
        setStatus(space, t("Connectez-vous pour voir vos fichiers.", "Sign in to see your files."));
        return;
      }
      if (!r.ok || !r.data || typeof r.data !== "object") {
        st.files = []; st.pageToken = null;
        renderFiles(space);
        setStatus(space, t("Fichiers indisponibles pour l'instant.", "Files unavailable right now."));
        return;
      }
      var d = r.data;
      st.files = Array.isArray(d.files) ? d.files : [];
      st.pageToken = d.nextPageToken || null;
      if (st.q) st.pageToken = null; // pas de pagination sur une recherche : l'API ne reprend pas pageToken avec q.
      if (Array.isArray(d.breadcrumbs) && d.breadcrumbs.length) st.breadcrumbs = d.breadcrumbs;
      else if (!st.folderId) st.breadcrumbs = [{ id: space.folderId, name: space.folderName }];
      st.loaded = true;
      renderFiles(space);
      setStatus(space, "");
    });
  }
  function loadSpace(key) {
    var space = SPACE_BY_KEY[key];
    if (!space) return;
    if (key === "omega") {
      loadOmegaStatus().then(function (res) {
        if (res && res.configured) {
          var st = state.omega;
          if (!st.loaded) loadFiles("omega");
        }
      });
      return;
    }
    var st = state[key];
    if (!st.loaded) loadFiles(key);
  }

  /* --- Téléchargement XchanGe (serveur, repli lien Drive) --- */
  function downloadXchangeFile(space, f) {
    var id = f.id;
    if (!isDriveId(id)) { setStatus(space, t("Identifiant de fichier invalide.", "Invalid file ID.")); return; }
    var fn = fetchFn();
    if (!fn) { if (f.webViewLink) window.open(f.webViewLink, "_blank", "noopener"); return; }
    setStatus(space, t("Téléchargement…", "Downloading…"));
    fn(FILE_URL + "/" + encodeURIComponent(id), { method: "GET", headers: authHeaders() }).then(function (res) {
      if (!res.ok) {
        if (f.webViewLink) window.open(f.webViewLink, "_blank", "noopener");
        setStatus(space, t("Téléchargement indisponible — fichier ouvert dans Google Drive.", "Download unavailable — file opened in Google Drive."));
        return null;
      }
      var name = f.name || id;
      try {
        var cd = res.headers.get("content-disposition") || "";
        var mm = /filename\*?=(?:UTF-8''|")?([^";\n]+)/i.exec(cd);
        if (mm && mm[1]) { try { name = decodeURIComponent(mm[1].replace(/"/g, "")); } catch (e) { name = mm[1]; } }
      } catch (e) { /* nom d'origine gardé */ }
      var mime = "";
      try { mime = res.headers.get("content-type") || ""; } catch (e) { mime = ""; }
      return res.arrayBuffer().then(function (buf) { return { buf: buf, name: name, mime: mime }; });
    }).then(function (r) {
      if (!r) return;
      var url = null;
      try {
        var blob = new Blob([r.buf], { type: r.mime || "application/octet-stream" });
        url = (typeof URL !== "undefined" && URL.createObjectURL) ? URL.createObjectURL(blob) : null;
      } catch (e) { url = null; }
      if (!url) { if (f.webViewLink) window.open(f.webViewLink, "_blank", "noopener"); return; }
      var a = document.createElement("a");
      a.href = url; a.download = r.name; a.rel = "noopener";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) { /* ignoré */ } }, 5000);
      setStatus(space, "");
    }).catch(function () {
      if (f.webViewLink) window.open(f.webViewLink, "_blank", "noopener");
      setStatus(space, t("Téléchargement indisponible — fichier ouvert dans Google Drive.", "Download unavailable — file opened in Google Drive."));
    });
  }

  /* --- Téléversement XchanGe (XHR + progression, SHA-256, 3 tentatives) --- */
  var UPLOAD_LIMITS = [
    { test: function (type) { return type.indexOf("image/") === 0; }, max: 25 * MO, kind: "original" },
    { test: function (type) { return type.indexOf("video/") === 0; }, max: 100 * MO, kind: "original" },
    { test: function (type) { return type === "application/zip"; }, max: 100 * MO, kind: "zip" },
    { test: function (type) { return type === "application/json" || type.indexOf("text/") === 0; }, max: 25 * MO, kind: "backup" }
  ];
  function uploadCheck(file) {
    var type = file.type || "application/octet-stream";
    for (var i = 0; i < UPLOAD_LIMITS.length; i++) {
      var lim = UPLOAD_LIMITS[i];
      if (lim.test(type)) {
        if (typeof file.size === "number" && file.size > lim.max) return { ok: false, reason: "fichier-trop-gros" };
        return { ok: true, kind: lim.kind };
      }
    }
    return { ok: false, reason: "type-non-accepte" };
  }
  function uploadOnce(space, file, fields, onProgress) {
    return new Promise(function (resolve) {
      var xhr;
      try { xhr = new XMLHttpRequest(); } catch (e) { resolve({ ok: false, reason: "sans-xhr", retryable: false }); return; }
      var fd = new FormData();
      fd.append("file", file);
      fd.append("drive", space.drive);
      if (fields.folder) fd.append("folder", fields.folder);
      fd.append("autoOrganize", "1");
      if (fields.sha256) fd.append("sha256", fields.sha256);
      fd.append("kind", fields.kind);
      xhr.open("POST", UPLOAD_URL, true);
      var headers = authHeaders();
      Object.keys(headers).forEach(function (k) { try { xhr.setRequestHeader(k, headers[k]); } catch (e) { /* ignoré */ } });
      if (xhr.upload && typeof onProgress === "function") {
        xhr.upload.addEventListener("progress", function (ev) {
          if (ev.lengthComputable) onProgress(Math.round((ev.loaded / ev.total) * 100));
        });
      }
      xhr.onload = function () {
        var data = null;
        try { data = JSON.parse(xhr.responseText || "null"); } catch (e) { data = null; }
        if (xhr.status === 201 || xhr.status === 200) { resolve({ ok: true, data: data }); return; }
        var retryable = xhr.status >= 500 || xhr.status === 0;
        resolve({ ok: false, reason: (data && data.error) ? data.error : ("serveur-" + xhr.status), retryable: retryable });
      };
      xhr.onerror = function () { resolve({ ok: false, reason: "hors-ligne", retryable: true }); };
      xhr.ontimeout = function () { resolve({ ok: false, reason: "delai-depasse", retryable: true }); };
      try { xhr.send(fd); } catch (e) { resolve({ ok: false, reason: "envoi-impossible", retryable: false }); }
    });
  }
  function uploadFile(space, file, onProgress) {
    var check = uploadCheck(file);
    if (!check.ok) return Promise.resolve(check);
    var st = state[space.key];
    return sha256Hex(file).then(function (sha) {
      var fields = { folder: st.folderId || null, sha256: sha, kind: check.kind };
      var attempts = 3, delays = [1000, 2000];
      var attempt = 0;
      function tryOnce() {
        attempt++;
        return uploadOnce(space, file, fields, onProgress).then(function (r) {
          if (r.ok || !r.retryable || attempt >= attempts) return r;
          return new Promise(function (res) { setTimeout(res, delays[attempt - 1] || 2000); }).then(tryOnce);
        });
      }
      return tryOnce();
    });
  }

  /* --- Nouveau dossier XchanGe --- */
  function createFolder(space, name) {
    var st = state[space.key];
    var body = { name: name, drive: space.drive };
    if (st.folderId) body.parentId = st.folderId;
    var f = fetchFn();
    if (!f) return Promise.resolve({ ok: false, reason: "sans-fetch" });
    var headers = authHeaders();
    headers["Content-Type"] = "application/json";
    return f(FOLDER_URL, { method: "POST", headers: headers, body: JSON.stringify(body) }).then(function (res) {
      if (!res.ok) {
        return res.json().catch(function () { return null; }).then(function (data) {
          return { ok: false, reason: (data && data.error) ? data.error : ("serveur-" + res.status) };
        });
      }
      return res.json().then(function (data) { return { ok: true, data: data }; })
        .catch(function () { return { ok: true, data: null }; });
    }).catch(function () { return { ok: false, reason: "hors-ligne" }; });
  }

  /* --- Recherche OMEGA AI (endpoint dédié) --- */
  function loadOmegaSearch(q) {
    var space = SPACE_BY_KEY.omega;
    var st = state.omega;
    st.loading = true;
    setStatus(space, t("Recherche…", "Searching…"));
    var url = FAME_SERVER + "/api/omega/drive/search?q=" + encodeURIComponent(q) + "&pageSize=" + PAGE_SIZE;
    return apiGetJson(url, true).then(function (r) {
      st.loading = false;
      if (!r.ok && r.status === 401) {
        st.files = []; st.pageToken = null; renderFiles(space);
        setStatus(space, t("Connectez-vous pour voir vos fichiers.", "Sign in to see your files."));
        return;
      }
      if (!r.ok || !r.data || typeof r.data !== "object") {
        st.files = []; st.pageToken = null; renderFiles(space);
        setStatus(space, t("Recherche indisponible pour l'instant.", "Search unavailable right now."));
        return;
      }
      st.files = Array.isArray(r.data.files) ? r.data.files : [];
      st.pageToken = null; // /api/omega/drive/search ne prend pas pageToken : pas de pagination après recherche.
      st.breadcrumbs = [{ id: space.folderId, name: space.folderName }];
      st.loaded = true;
      renderFiles(space);
      setStatus(space, "");
    });
  }

  /* --- Barre d'outils par espace --- */
  function bindToolbar(space) {
    var p = panelEl(space);
    if (!p) return;
    var st = state[space.key];
    var search = p.querySelector(".drive-search");
    if (search) {
      var timer = null;
      search.addEventListener("input", function () {
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () {
          st.q = search.value.trim(); st.pageToken = null;
          if (space.key === "omega") {
            if (st.q) loadOmegaSearch(st.q); else { st.folderId = null; loadFiles("omega"); }
          } else loadFiles(space.key);
        }, 400);
      });
    }
    var typeSel = p.querySelector(".drive-type");
    if (typeSel) typeSel.addEventListener("change", function () { st.type = typeSel.value || "all"; st.pageToken = null; loadFiles(space.key); });
    var sortSel = p.querySelector(".drive-sort");
    if (sortSel) sortSel.addEventListener("change", function () { st.sort = sortSel.value || "name_asc"; st.pageToken = null; loadFiles(space.key); });
    var more = p.querySelector(".drive-more");
    if (more) more.addEventListener("click", function () {
      var params = [];
      if (space.key === "omega") {
        var qp = ["pageSize=" + PAGE_SIZE];
        if (st.folderId) qp.push("folderId=" + encodeURIComponent(st.folderId));
        if (st.pageToken) qp.push("pageToken=" + encodeURIComponent(st.pageToken));
        var url = OMEGA_LIST_URL + "?" + qp.join("&");
        st.loading = true;
        apiGetJson(url, true).then(function (r) {
          st.loading = false;
          if (r.ok && r.data && Array.isArray(r.data.files)) {
            st.files = st.files.concat(r.data.files);
            st.pageToken = r.data.nextPageToken || null;
            renderFiles(space);
          }
        });
        return;
      }
      var qp2 = ["drive=" + encodeURIComponent(space.drive), "pageSize=" + PAGE_SIZE];
      if (st.folderId) qp2.push("folderId=" + encodeURIComponent(st.folderId));
      if (st.q) qp2.push("q=" + encodeURIComponent(st.q));
      if (st.type && st.type !== "all") qp2.push("type=" + encodeURIComponent(st.type));
      if (st.sort) qp2.push("sort=" + encodeURIComponent(st.sort));
      if (st.pageToken) qp2.push("pageToken=" + encodeURIComponent(st.pageToken));
      st.loading = true;
      apiGetJson(FILES_URL + "?" + qp2.join("&"), true).then(function (r) {
        st.loading = false;
        if (r.ok && r.data && Array.isArray(r.data.files)) {
          st.files = st.files.concat(r.data.files);
          st.pageToken = r.data.nextPageToken || null;
          renderFiles(space);
        }
      });
    });
    var newFolderBtn = p.querySelector(".drive-new-folder");
    if (newFolderBtn) newFolderBtn.addEventListener("click", function () {
      var name = null;
      try { name = window.prompt(t("Nom du nouveau dossier :", "New folder name:"), ""); } catch (e) { name = null; }
      if (!name || !name.trim()) return;
      setStatus(space, t("Création du dossier…", "Creating folder…"));
      createFolder(space, name.trim()).then(function (r) {
        if (!r.ok) { setStatus(space, t("Dossier non créé : ", "Folder not created: ") + (r.reason || "?")); return; }
        setStatus(space, "");
        st.pageToken = null;
        loadFiles(space.key);
      });
    });
    var uploadInput = p.querySelector(".drive-upload-input");
    var uploadBar = p.querySelector(".drive-upload-progress");
    if (uploadInput) uploadInput.addEventListener("change", function () {
      var file = uploadInput.files && uploadInput.files[0];
      if (!file) return;
      setStatus(space, t("Téléversement… 0 %", "Uploading… 0%"));
      uploadFile(space, file, function (pct) {
        if (uploadBar) uploadBar.value = pct;
        setStatus(space, t("Téléversement… ", "Uploading… ") + pct + " %");
      }).then(function (r) {
        if (uploadBar) uploadBar.value = 0;
        try { uploadInput.value = ""; } catch (e) { /* ignoré */ }
        if (!r.ok) {
          var reason = r.reason === "type-non-accepte" ? t("Type de fichier non accepté (images, vidéos, ZIP, JSON/texte).", "File type not accepted (images, videos, ZIP, JSON/text).")
            : r.reason === "fichier-trop-gros" ? t("Fichier trop gros (image 25 Mo, vidéo/ZIP 100 Mo, JSON/texte 25 Mo).", "File too large (image 25 MB, video/ZIP 100 MB, JSON/text 25 MB).")
            : t("Téléversement impossible : ", "Upload failed: ") + (r.reason || "?");
          setStatus(space, reason);
          return;
        }
        setStatus(space, "");
        st.pageToken = null;
        loadFiles(space.key);
      });
    });
  }

  /* --- Montage --- */
  function mount() {
    var box = document.getElementById("drive-unifie");
    if (!box) return false;
    bindSpaceLinks();
    SPACES.forEach(function (s) { bindToolbar(s); });
    loadXchangeStatus();
    showSpace(currentSpaceKey(), { noHash: false });
    return true;
  }
  function init() {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mount);
    } else {
      mount();
    }
  }
  init();

  if (typeof window !== "undefined") {
    window.XchanGeDriveUnified = {
      VERSION: VERSION,
      SPACES: SPACES,
      showSpace: showSpace,
      loadSpace: loadSpace,
      loadXchangeStatus: loadXchangeStatus,
      loadOmegaStatus: loadOmegaStatus
    };
  }
})();
