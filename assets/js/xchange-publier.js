/* ==========================================================================
   XchanGe — Publication illimitée v1.0.0 (8 déc. 2026)
   v1.1.0 (8 déc. 2026, Steve) : feuille ultra compacte, même design
   Zeta que la boîte de connexion v1.6.0 — cadre noir, bordure rouge,
   coins coupés, bouton Publier rouge pleine largeur, slogan
   « XchanGe is the 🔑 » sous le titre. Largeur 320 px (au lieu de
   420), zone de texte 80 px, boutons médias 36 px, note en petits
   caractères. Fonctionnement inchangé (texte illimité, compression
   puis R2, repli local).
   v1.2.0 (8 déc. 2026, Steve) : CLASSEMENT D'ÂGE OBLIGATOIRE —
   chaque post porte un classement choisi MANUELLEMENT avant de
   publier : 18+, 16+, 13+, 8+ ou Tous âges. Aucune valeur par
   défaut : la liste s'ouvre sur « Choisir le classement d'âge… »
   et le bouton Publier reste BLOQUÉ (désactivé) tant que rien
   n'est choisi ; l'envoi sans classement est refusé avec un
   message, dans les trois chemins (compositeur, fil, redirection).
   Le classement est sauvé dans le post (ageRating) et affiché sur
   le post dans le fil ; le fil ne montre que les posts appropriés
   à l'âge du lecteur (xchange-feed-algorithm.js v1.4.0).
   Remplace le bouton Ω OMEGA AI (en bas à droite) par un bouton
   « Publier » : texte SANS maximum de caractères, photos et vidéos
   jointes aux posts. Le panneau OMEGA AI reste dans la page mais son
   bouton flottant est masqué sur XchanGe — OMEGA AI reste accessible
   par son site / son application.
   Fonctionnement (local seulement, comme les publications existantes) :
   - Le bouton flottant ouvre une feuille de publication (texte illimité
     + photos/vidéos). Sur fil.html (sans compositeur depuis le 8 déc. 2026),
     le post est sauvé dans la clé locale puis le fil est re-rendu en place
     par window.XchanGeFeed.refresh() (fame.js). Ailleurs, le post est sauvé
     dans la même clé locale puis on ouvre le Fil.
   - Les boutons 📷 Photo / 🎬 Vidéo de la feuille ouvrent un sélecteur
     de fichiers ; les médias sont gardés dans window.XchanGePendingMedia
     et joints au post à l'envoi.
   - Photos : réduites à 1280 px max (JPEG). Vidéos : 8 Mo max en repli
     local, 100 Mo max vers le stockage R2 (8 déc. 2026, Steve).
   - Stockage (8 déc. 2026) : COMPRESSION D'ABORD (xchange-compression.js)
     — images réduites/redimensionnées, vidéos et audios recompressés — puis
     envoi vers Cloudflare R2 (xchange-storage.js) ; l'original n'est jamais
     stocké sur XchanGe (sauf copie dans le Google Drive de l'utilisateur,
     s'il l'a connecté). Repli local = version réduite seulement.
   ========================================================================== */
(function () {
  "use strict";

  var POSTS_KEY = "xchange-local-posts-v1";
  var MAX_PHOTO_PX = 1280;
  var MAX_VIDEO_BYTES = 8 * 1024 * 1024;
  var MAX_VIDEO_BYTES_R2 = 100 * 1024 * 1024; /* 100 Mo vers R2 (8 déc. 2026) */
  var MAX_MEDIA = 10;

  /* Classement d'âge obligatoire (8 déc. 2026, Steve) : mêmes 5
     valeurs que l'algorithme (xchange-feed-algorithm.js v1.4.0).
     La normalisation est celle de l'algorithme quand il est chargé,
     sinon la table locale ci-dessous — ce module doit fonctionner
     seul (certains tests le chargent sans l'algorithme). */
  var AGE_RATING_OPTIONS = ["all", "8+", "13+", "16+", "18+"];
  function normalizeAgeRatingLocal(v) {
    if (v === undefined || v === null) return "all";
    var s = String(v).trim().toLowerCase().replace(/[\s_]+/g, " ");
    if (s === "" || s === "all" || s === "tous" || s === "tous ages" ||
        s === "tous-ages" || s === "0" || s === "0+") return "all";
    if (s === "8+" || s === "8" || s === "8 ans" || s === "8ans") return "8+";
    if (s === "13+" || s === "13" || s === "13 ans" || s === "13ans") return "13+";
    if (s === "16+" || s === "16" || s === "16 ans" || s === "16ans") return "16+";
    if (s === "18+" || s === "18" || s === "18 ans" || s === "18ans") return "18+";
    return "all";
  }
  function normalizeAgeRating(v) {
    if (typeof window !== "undefined" && window.XchanGeFeedAlgorithm &&
        typeof window.XchanGeFeedAlgorithm.normalizeAgeRating === "function") {
      try { return window.XchanGeFeedAlgorithm.normalizeAgeRating(v); } catch (e) {}
    }
    return normalizeAgeRatingLocal(v);
  }
  /* Classement choisi dans la feuille ("" = rien choisi : le bouton
     Publier reste bloqué). Exposé pour fame.js (compositeur). */
  function selectedAgeRating() {
    if (typeof document === "undefined") return "";
    var sel = document.getElementById("publish-sheet-age");
    return sel ? sel.value : "";
  }

  /* Id stable des posts (8 déc. 2026, version unique des posts modifiés) :
     les republications et citations pures sont liées à leur source. */
  var __postSeq = 0;
  function newPostId() {
    __postSeq += 1;
    return "p" + Date.now().toString(36) + __postSeq.toString(36) +
      Math.floor(Math.random() * 1296).toString(36);
  }

  function lang() {
    return (typeof document !== "undefined" && document.documentElement.lang === "en") ? "en" : "fr";
  }
  function t(fr, en) { return lang() === "en" ? en : fr; }

  function pendingMedia() {
    if (typeof window === "undefined") return [];
    if (!Array.isArray(window.XchanGePendingMedia)) window.XchanGePendingMedia = [];
    return window.XchanGePendingMedia;
  }

  function canPublish(text, media) {
    return !!(String(text == null ? "" : text).trim() || (Array.isArray(media) && media.length));
  }

  function buildPost(text, media, ageRating) {
    var post = { id: newPostId(), text: String(text == null ? "" : text),
      date: new Date().toLocaleString(lang() === "en" ? "en-CA" : "fr-CA"),
      createdAt: Date.now(), authorHandle: "vous", badge: "white",
      /* Classement d'âge (8 déc. 2026, Steve) : choisi manuellement
         à la publication, obligatoire dans la feuille (le bouton
         Publier reste bloqué sans lui). Ici, un appel sans classement
         (ancien code, republication) retombe sur « Tous âges » —
         l'obligation est imposée par la feuille, pas par les données. */
      ageRating: normalizeAgeRating(ageRating),
      liked: false, reposted: false, replies: [],
      counts: { like: 0, dislike: 0, sad: 0, angry: 0, repost: 0, views: 0 },
      media: media || [] };
    /* Switch (8 déc. 2026) : la publication part du compte actif —
       le compte principal publie comme « vous », une page liée publie
       sous son propre identifiant, nom, photo et badge. */
    try {
      if (typeof window !== "undefined" && window.XchanGeSwitch &&
          typeof window.XchanGeSwitch.authorForPost === "function") {
        var a = window.XchanGeSwitch.authorForPost();
        if (a && a.authorHandle && a.authorHandle !== "vous") {
          post.authorHandle = a.authorHandle;
          post.authorName = a.authorName || "";
          post.authorPhoto = a.authorPhoto || "";
          post.badge = a.badge || "white";
        }
      }
    } catch (e) {}
    /* Citation pure publiée telle quelle : on la lie à sa source pour
       qu'elle suive ses modifications (version unique). Si l'utilisateur
       a retouché le texte, pas de lien : c'est son propre post. */
    var pq = (typeof window !== "undefined") ? window.XchanGePendingQuote : null;
    if (pq && pq.sourceId && post.text.indexOf(pq.text) === 0) {
      post.quoteOf = pq.sourceId;
      post.quoteBy = pq.quoteBy || "";
      post.quotePrefix = pq.text;
    }
    if (typeof window !== "undefined") window.XchanGePendingQuote = null;
    return post;
  }

  function savePost(post) {
    try {
      var posts = JSON.parse(localStorage.getItem(POSTS_KEY) || "[]");
      if (!Array.isArray(posts)) posts = [];
      posts.unshift(post);
      localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: t("Stockage plein : retirez une photo ou une vidéo et réessayez.",
        "Storage full: remove a photo or video and try again.") };
    }
  }

  /* Fichier -> { type: "image"|"video", src: data URL }. */
  function fileToMedia(file) {
    return new Promise(function (resolve, reject) {
      if (!file) { reject(new Error("empty")); return; }
      if (/^video\//.test(file.type || "")) {
        if (file.size > MAX_VIDEO_BYTES) {
          reject(new Error(t("Vidéo trop lourde : 8 Mo maximum.", "Video too large: 8 MB maximum.")));
          return;
        }
        var vr = new FileReader();
        vr.onerror = function () { reject(new Error(t("Impossible de lire cette vidéo.", "Could not read this video."))); };
        vr.onload = function () { resolve({ type: "video", src: vr.result, name: file.name }); };
        vr.readAsDataURL(file);
        return;
      }
      if (!/^image\//.test(file.type || "")) {
        reject(new Error(t("Choisissez une photo ou une vidéo.", "Choose a photo or a video.")));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error(t("Impossible de lire cette image.", "Could not read this image."))); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error(t("Impossible de lire cette image.", "Could not read this image."))); };
        img.onload = function () {
          try {
            var scale = Math.min(1, MAX_PHOTO_PX / Math.max(img.width, img.height));
            var c = document.createElement("canvas");
            c.width = Math.max(1, Math.round(img.width * scale));
            c.height = Math.max(1, Math.round(img.height * scale));
            c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
            resolve({ type: "image", src: c.toDataURL("image/jpeg", 0.85), name: file.name });
          } catch (e) { resolve({ type: "image", src: reader.result, name: file.name }); }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* Blob (déjà compressé ou non) -> média local (data URL), repli quand
     R2 ne répond pas. Vidéo/audio locaux : 8 Mo max (limite du
     navigateur), image locale : déjà réduite par la compression. */
  function blobToMedia(blob, mtype, fname) {
    return new Promise(function (resolve, reject) {
      if (!blob) { reject(new Error(t("Fichier vide.", "Empty file."))); return; }
      if ((mtype === "video" || mtype === "audio") && blob.size > MAX_VIDEO_BYTES) {
        reject(new Error(t("Fichier trop lourd : 8 Mo maximum en stockage local.",
          "File too large: 8 MB maximum in local storage.")));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error(t("Impossible de lire ce fichier.", "Could not read this file."))); };
      reader.onload = function () { resolve({ type: mtype, src: reader.result, name: fname || blob.name }); };
      reader.readAsDataURL(blob);
    });
  }
  function formatBytesLocal(n) {
    n = Number(n) || 0;
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " Ko";
    return (n / (1024 * 1024)).toFixed(1) + " Mo";
  }
  var _compressSaved = 0;
  var _compressOrig = 0;
  function noteCompression(c) {
    if (!c || !c.compressed) return;
    _compressSaved += Math.max(0, (c.originalBytes || 0) - (c.compressedBytes || 0));
    _compressOrig += (c.originalBytes || 0);
    try {
      var line = (typeof document !== "undefined") ?
        document.querySelector("[data-publish-storage]") : null;
      if (line && _compressOrig > 0) {
        line.textContent = t("Version réduite envoyée : " +
          formatBytesLocal(_compressOrig) + " → " +
          formatBytesLocal(_compressOrig - _compressSaved) +
          " (-" + Math.round(_compressSaved / _compressOrig * 100) + " %). " +
          "L'original n'est jamais stocké sur XchanGe.",
          "Reduced version sent: " +
          formatBytesLocal(_compressOrig) + " → " +
          formatBytesLocal(_compressOrig - _compressSaved) +
          " (-" + Math.round(_compressSaved / _compressOrig * 100) + "%). " +
          "The original is never stored on XchanGe.");
      }
    } catch (e) {}
  }

  /* Fichier -> média du post. Ordre (8 déc. 2026, Steve) :
     1. COMPRESSION d'abord (xchange-compression.js) : la version réduite
        est celle qui part vers R2 ou vers le stockage local.
     2. R2 ensuite (xchange-storage.js) si le Worker répond, sinon repli
        local (data URL de la version réduite).
     3. L'ORIGINAL ne part nulle part sur XchanGe : il n'est copié que
        dans le Google Drive de l'utilisateur, s'il l'a connecté
        (xchange-drive.js, arrière-plan, jamais bloquant). */
  function prepareFile(file) {
    var storage = (typeof window !== "undefined") ? window.XchanGeStorage : null;
    var drive = (typeof window !== "undefined") ? window.XchanGeDrive : null;
    var backup = function () {
      try {
        if (drive && drive.isConnected && drive.isConnected()) {
          drive.backupOriginal(file, { kind: "post" }).catch(function () {});
        }
      } catch (e) {}
    };
    var comp = (typeof window !== "undefined") ? window.XchanGeCompression : null;
    var compressStep = (comp && comp.compress)
      ? comp.compress(file, "post").catch(function () { return null; })
      : Promise.resolve(null);
    return compressStep.then(function (c) {
      if (!c) return fileToMedia(file); /* ancien chemin, sans compression */
      noteCompression(c);
      var payload = c.blob || file;
      var fname = c.name || file.name;
      var mtype = c.type || "other";
      if (mtype !== "image" && mtype !== "video" && mtype !== "audio") {
        return Promise.reject(new Error(t("Choisissez une photo, une vidéo ou un audio.",
          "Choose a photo, a video or an audio file.")));
      }
      if (!storage || !storage.probeStatus) return blobToMedia(payload, mtype, fname);
      return storage.probeStatus().then(function (st) {
        if (!st || !st.enabled) return blobToMedia(payload, mtype, fname);
        if ((mtype === "video" || mtype === "audio") && payload.size > MAX_VIDEO_BYTES_R2) {
          return Promise.reject(new Error(t("Fichier trop lourd : 100 Mo maximum.",
            "File too large: 100 MB maximum.")));
        }
        return storage.uploadBlob(payload, fname, "post").then(function (r) {
          if (!r.ok) return blobToMedia(payload, mtype, fname); /* repli local */
          backup(); /* original -> Drive seulement */
          return { type: mtype, src: r.url, storage: "r2", key: r.key, name: fname };
        });
      });
    });
  }

  function addFiles(files, statusEl, renderPreviews) {
    var list = Array.prototype.slice.call(files || []);
    if (!list.length) return;
    if (pendingMedia().length + list.length > MAX_MEDIA) {
      if (statusEl) { statusEl.textContent = t("10 médias maximum par publication.", "10 media items maximum per post."); statusEl.hidden = false; }
      return;
    }
    var chain = Promise.resolve();
    list.forEach(function (file) {
      chain = chain.then(function () { return prepareFile(file); })
        .then(function (m) { pendingMedia().push(m); if (renderPreviews) renderPreviews(); })
        .catch(function (err) { if (statusEl) { statusEl.textContent = err.message || String(err); statusEl.hidden = false; } });
    });
  }

  function renderPreviewInto(container) {
    if (!container) return;
    container.innerHTML = "";
    var media = pendingMedia();
    container.hidden = !media.length;
    media.forEach(function (m, i) {
      var wrap = document.createElement("span");
      wrap.className = "composer-media-thumb";
      var el;
      if (m.type === "video") {
        el = document.createElement("video");
        el.src = m.src; el.muted = true; el.preload = "metadata";
      } else if (m.type === "audio") {
        el = document.createElement("audio");
        el.src = m.src; el.controls = true; el.preload = "metadata";
      } else {
        el = document.createElement("img");
        el.src = m.src; el.alt = "";
      }
      wrap.appendChild(el);
      var rm = document.createElement("button");
      rm.type = "button";
      rm.className = "composer-media-remove";
      rm.setAttribute("aria-label", t("Retirer ce média", "Remove this media"));
      rm.textContent = "✕";
      rm.addEventListener("click", function () {
        pendingMedia().splice(i, 1);
        renderPreviewInto(container);
        var sheetPreview = document.getElementById("publish-sheet-preview");
        if (sheetPreview && sheetPreview !== container) renderPreviewInto(sheetPreview);
      });
      wrap.appendChild(rm);
      container.appendChild(wrap);
    });
  }

  function hideOmegaFab() {
    if (typeof document === "undefined") return;
    document.querySelectorAll(".omega-assistant-fab").forEach(function (fab) {
      fab.style.display = "none";
      fab.setAttribute("aria-hidden", "true");
      fab.tabIndex = -1;
    });
  }

  function init() {
    if (typeof document === "undefined") return;
    hideOmegaFab();
    if (typeof MutationObserver !== "undefined") {
      new MutationObserver(hideOmegaFab).observe(document.documentElement,
        { childList: true, subtree: true });
    }

    /* --- Sélecteurs de fichiers partagés (compositeur + feuille). --- */
    function makePicker(accept) {
      var input = document.createElement("input");
      input.type = "file";
      input.accept = accept;
      input.multiple = true;
      input.hidden = true;
      input.className = "publish-file-input";
      document.body.appendChild(input);
      return input;
    }
    var photoInput = makePicker("image/*");
    var videoInput = makePicker("video/*");
    var audioInput = makePicker("audio/*");
    var composerPreview = document.getElementById("composer-media-preview");
    var sheetPreview = null;

    function wirePicker(input, getStatus) {
      input.addEventListener("change", function () {
        addFiles(input.files, getStatus ? getStatus() : null, function () {
          renderPreviewInto(composerPreview);
          if (sheetPreview) renderPreviewInto(sheetPreview);
        });
        input.value = "";
      });
    }

    /* --- Boutons Photo / Vidéo du compositeur (fil.html). --- */
    document.querySelectorAll("[data-composer-media]").forEach(function (b) {
      b.addEventListener("click", function () {
        (b.getAttribute("data-composer-media") === "video" ? videoInput : photoInput).click();
      });
    });
    var composerStatus = document.getElementById("composer-media-status");
    /* Un seul écouteur par sélecteur : le message d'erreur va vers la
       feuille si elle est ouverte, sinon vers le compositeur. */
    var currentStatus = function () {
      var s = document.querySelector("[data-publish-status]");
      var sheetEl = document.querySelector(".publish-sheet");
      return (sheetEl && !sheetEl.hidden && s) ? s : composerStatus;
    };
    wirePicker(photoInput, currentStatus);
    wirePicker(videoInput, currentStatus);
    wirePicker(audioInput, currentStatus);
    document.addEventListener("xchange-media-cleared", function () {
      renderPreviewInto(composerPreview);
      if (sheetPreview) renderPreviewInto(sheetPreview);
    });

    /* --- Bouton flottant Publier (remplace le bouton Ω). --- */
    var fab = document.createElement("button");
    fab.type = "button";
    fab.className = "publish-fab";
    fab.setAttribute("aria-label", t("Publier", "Post"));
    var fabIco = document.createElement("span");
    fabIco.className = "publish-fab-ico";
    fabIco.setAttribute("aria-hidden", "true");
    fabIco.textContent = "＋";
    fab.appendChild(fabIco);
    var fabTxt = document.createElement("span");
    fabTxt.className = "publish-fab-txt";
    fabTxt.setAttribute("data-fr", "Publier");
    fabTxt.setAttribute("data-en", "Post");
    fabTxt.textContent = t("Publier", "Post");
    fab.appendChild(fabTxt);
    document.body.appendChild(fab);

    /* Bouton Publier dans la barre d'onglets (8 déc. 2026, Steve :
       capture 6677_33_e7ip.jpg — le bouton flottant chevauchait la barre
       rouge des posts sur mobile). Sur cellulaire, Publier est ancré
       dans la barre du bas : les posts ne passent jamais dessous et le
       bouton flottant est masqué par CSS dès que ce bouton existe
       (classe has-publish-tab sur <html>). Sur ordinateur, la barre
       d'onglets est cachée et le bouton flottant reste. Si la barre
       est absente, le bouton flottant reste visible (filet de sécurité). */
    var tabbar = document.querySelector(".mobile-tabbar");
    var tabBtn = null;
    if (tabbar) {
      tabBtn = document.createElement("button");
      tabBtn.type = "button";
      tabBtn.className = "publish-tab-btn";
      tabBtn.setAttribute("aria-label", t("Publier", "Post"));
      var tabIco = document.createElement("span");
      tabIco.className = "publish-tab-ico";
      tabIco.setAttribute("aria-hidden", "true");
      tabIco.textContent = "＋";
      tabBtn.appendChild(tabIco);
      var tabTxt = document.createElement("span");
      tabTxt.setAttribute("data-fr", "Publier");
      tabTxt.setAttribute("data-en", "Post");
      tabTxt.textContent = t("Publier", "Post");
      tabBtn.appendChild(tabTxt);
      var menuBtn = tabbar.querySelector("[data-tab-menu]");
      if (menuBtn) tabbar.insertBefore(tabBtn, menuBtn);
      else tabbar.appendChild(tabBtn);
      document.documentElement.classList.add("has-publish-tab");
    }

    /* --- Feuille de publication illimitée. --- */
    var sheet = document.createElement("div");
    sheet.className = "publish-sheet";
    sheet.hidden = true;
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-label", t("Publier", "Post"));
    sheet.innerHTML =
      "<div class='publish-sheet-head'><h2 data-fr='Publier' data-en='Post'>Publier</h2>" +
      "<button type='button' class='publish-sheet-close' data-publish-close aria-label='Fermer'>✕</button></div>" +
      "<p class='publish-sheet-slogan'>XchanGe is the 🔑</p>" +
      "<label class='publish-sheet-label' for='publish-sheet-text' data-fr='Quoi de neuf ? (texte illimité)' data-en=\"What's new? (unlimited text)\">Quoi de neuf ? (texte illimité)</label>" +
      "<textarea id='publish-sheet-text' rows='5' data-fr-placeholder='Écrivez sans limite…' data-en-placeholder='Write without limit…' placeholder='Écrivez sans limite…'></textarea>" +
      /* Classement d'âge obligatoire (8 déc. 2026, Steve) : choix
         MANUEL avant de publier — aucune valeur par défaut, le
         bouton Publier reste bloqué tant que rien n'est choisi. */
      "<label class='publish-sheet-label' for='publish-sheet-age' data-fr=\"Classement d'âge (obligatoire)\" data-en='Age rating (required)'>Classement d'âge (obligatoire)</label>" +
      "<select id='publish-sheet-age' data-age-rating>" +
      "<option value='' data-fr='— Choisir le classement d'âge —' data-en='— Choose the age rating —'>— Choisir le classement d'âge —</option>" +
      "<option value='all' data-fr='Tous âges' data-en='All ages'>Tous âges</option>" +
      "<option value='8+'>8+</option>" +
      "<option value='13+'>13+</option>" +
      "<option value='16+'>16+</option>" +
      "<option value='18+'>18+</option>" +
      "</select>" +
      "<div class='publish-sheet-media'>" +
      "<button type='button' class='btn btn-ghost' data-publish-photo data-fr='📷 Photo' data-en='📷 Photo'>📷 Photo</button>" +
      "<button type='button' class='btn btn-ghost' data-publish-video data-fr='🎬 Vidéo' data-en='🎬 Video'>🎬 Vidéo</button>" +
      "<button type='button' class='btn btn-ghost' data-publish-audio data-fr='🎵 Audio' data-en='🎵 Audio'>🎵 Audio</button>" +
      "</div>" +
      "<div class='composer-media-preview' id='publish-sheet-preview' hidden></div>" +
      "<p class='publish-sheet-status' data-publish-status role='status' aria-live='polite' hidden></p>" +
      "<p class='publish-sheet-storage' data-publish-storage role='status' aria-live='polite'></p>" +
      "<div class='publish-sheet-actions'><button type='button' class='btn' data-publish-submit disabled data-fr='Publier' data-en='Post'>Publier</button></div>" +
      "<p class='note' data-fr='Publication locale seulement — visible uniquement dans ce navigateur.' data-en='Local post only — visible only in this browser.'>Publication locale seulement — visible uniquement dans ce navigateur.</p>";
    document.body.appendChild(sheet);
    sheetPreview = sheet.querySelector("#publish-sheet-preview");
    var sheetText = sheet.querySelector("#publish-sheet-text");
    var sheetStatus = sheet.querySelector("[data-publish-status]");
    var say = function (msg) {
      if (!sheetStatus) return;
      sheetStatus.textContent = msg || "";
      sheetStatus.hidden = !msg;
    };

    /* Classement d'âge obligatoire (8 déc. 2026, Steve) : le bouton
       Publier reste BLOQUÉ (désactivé) tant que le classement n'est
       pas choisi manuellement dans la liste. Le choix débloque le
       bouton ; après un envoi réussi, on repart de zéro (liste vide,
       bouton bloqué). */
    var sheetAge = sheet.querySelector("#publish-sheet-age");
    var sheetSubmit = sheet.querySelector("[data-publish-submit]");
    function syncSubmitBlocked() {
      if (sheetSubmit) sheetSubmit.disabled = !selectedAgeRating();
    }
    if (sheetAge && sheetAge.addEventListener) {
      sheetAge.addEventListener("change", syncSubmitBlocked);
    }
    syncSubmitBlocked();
    function resetAgeRating() {
      if (sheetAge) sheetAge.value = "";
      syncSubmitBlocked();
    }

    function applyPlaceholders() {
      if (!sheetText) return;
      var ph = sheetText.getAttribute(lang() === "en" ? "data-en-placeholder" : "data-fr-placeholder");
      if (ph) sheetText.setAttribute("placeholder", ph);
    }
    applyPlaceholders();
    document.addEventListener("fame-lang-changed", function () {
      applyPlaceholders();
      fabTxt.textContent = t("Publier", "Post");
      fab.setAttribute("aria-label", t("Publier", "Post"));
      if (tabBtn) {
        tabTxt.textContent = t("Publier", "Post");
        tabBtn.setAttribute("aria-label", t("Publier", "Post"));
      }
    });

    /* Citer un post (bouton ❝ sous le post) : la citation arrive dans
       la feuille de publication, prête à compléter et à publier. */
    document.addEventListener("xchange-quote", function (e) {
      var q = e.detail && e.detail.quote;
      if (!q || !sheetText) return;
      if (typeof window !== "undefined") {
        window.XchanGePendingQuote = {
          text: q,
          sourceId: (e.detail && e.detail.sourceId) || null,
          quoteBy: (e.detail && e.detail.quoteBy) || ""
        };
      }
      sheetText.value = q + "\n\n";
      openSheet();
    });

    function openSheet() {
      sheet.hidden = false;
      renderPreviewInto(sheetPreview);
      var storageLine = sheet.querySelector("[data-publish-storage]");
      if (storageLine) {
        var storage = (typeof window !== "undefined") ? window.XchanGeStorage : null;
        if (storage && storage.probeStatus) {
          storage.probeStatus().then(function () {
            storageLine.textContent = storage.statusLine();
          }).catch(function () {});
        }
      }
      if (sheetText) sheetText.focus();
    }
    function closeSheet() {
      sheet.hidden = true; say("");
      if (typeof window !== "undefined") window.XchanGePendingQuote = null;
    }
    fab.addEventListener("click", openSheet);
    if (tabBtn) tabBtn.addEventListener("click", openSheet);
    sheet.querySelector("[data-publish-close]").addEventListener("click", closeSheet);
    sheet.querySelector("[data-publish-photo]").addEventListener("click", function () { photoInput.click(); });
    sheet.querySelector("[data-publish-video]").addEventListener("click", function () { videoInput.click(); });
    sheet.querySelector("[data-publish-audio]").addEventListener("click", function () { audioInput.click(); });
    sheet.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });

    sheet.querySelector("[data-publish-submit]").addEventListener("click", function () {
      var text = sheetText ? sheetText.value : "";
      var media = pendingMedia().slice();
      if (!canPublish(text, media)) {
        say(t("Écrivez un texte ou ajoutez une photo ou une vidéo.", "Write some text or add a photo or a video."));
        return;
      }
      /* Classement d'âge obligatoire (8 déc. 2026, Steve) : pas
         d'envoi sans classement choisi manuellement — le bouton est
         déjà bloqué, ce contrôle est la deuxième barrière. */
      var rating = selectedAgeRating();
      if (!rating) {
        say(t("Choisissez le classement d'âge du post avant de publier.", "Choose the post's age rating before posting."));
        return;
      }
      var composer = document.getElementById("composer");
      var composerText = document.getElementById("composer-text");
      if (composer && composerText) {
        /* Sur une page avec compositeur : on passe par lui (fame.js sauve + re-rend). */
        composerText.value = text;
        try { composerText.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
        closeSheet();
        if (sheetText) sheetText.value = "";
        resetAgeRating();
        composer.requestSubmit ? composer.requestSubmit() : composer.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        return;
      }
      /* Fil que-posts (8 déc. 2026) : plus de compositeur sur fil.html.
         On sauve puis on re-rend le fil en place, sans recharger la page. */
      if (typeof window !== "undefined" && window.XchanGeFeed && typeof window.XchanGeFeed.refresh === "function") {
        var resFeed = savePost(buildPost(text, media, rating));
        if (!resFeed.ok) { say(resFeed.error); return; }
        window.XchanGePendingMedia = [];
        try { document.dispatchEvent(new CustomEvent("xchange-media-cleared")); } catch (e) {}
        closeSheet();
        if (sheetText) sheetText.value = "";
        resetAgeRating();
        window.XchanGeFeed.refresh();
        return;
      }
      var res = savePost(buildPost(text, media, rating));
      if (!res.ok) { say(res.error); return; }
      window.XchanGePendingMedia = [];
      closeSheet();
      resetAgeRating();
      window.location.href = "fil.html";
    });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { canPublish: canPublish, buildPost: buildPost,
      normalizeAgeRating: normalizeAgeRating,
      selectedAgeRating: selectedAgeRating,
      AGE_RATING_OPTIONS: AGE_RATING_OPTIONS,
      MAX_VIDEO_BYTES: MAX_VIDEO_BYTES, MAX_VIDEO_BYTES_R2: MAX_VIDEO_BYTES_R2,
      MAX_MEDIA: MAX_MEDIA };
  }
  if (typeof window !== "undefined") {
    window.XchanGePendingMedia = window.XchanGePendingMedia || [];
    window.XchanGePublier = { canPublish: canPublish, buildPost: buildPost,
      normalizeAgeRating: normalizeAgeRating, selectedAgeRating: selectedAgeRating,
      AGE_RATING_OPTIONS: AGE_RATING_OPTIONS };
  }
})();
