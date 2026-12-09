/* ==========================================================================
   XchanGe — Publication illimitée v1.0.0 (8 déc. 2026)
   v1.1.0 (8 déc. 2026, Steve) : feuille ultra compacte, même design
   Zeta que la boîte de connexion v1.6.0 — cadre noir, bordure rouge,
   coins coupés, bouton Publier rouge pleine largeur, slogan
   « XchanGe is the 🔑 » sous le titre. Largeur 320 px (au lieu de
   420), zone de texte 80 px, boutons médias 36 px, note en petits
   caractères. Fonctionnement inchangé (texte illimité, compression
   puis R2, repli local).
   v1.3.0 (8 déc. 2026, Steve) : POSTS AUDIO — un post audio accepte
   un texte (facultatif) et une image (facultative), mais JAMAIS de
   vidéo sur le même post qu'un audio. Règle appliquée à l'ajout du
   média, à l'envoi et dans buildPost (la vidéo est retirée si un
   audio est présent) ; le rendu (fame.js, profil) applique la même
   règle aux posts déjà sauvés.
   v1.5.0 (8 déc. 2026, Steve) : EXTRAITS SPOTIFY — l'utilisateur
   choisit une chanson Spotify et la met en extrait dans son post
   (bouton « 🎵 Extrait Spotify » de la feuille, lien « Partager →
   Copier le lien de la chanson » ou identifiant de piste). L'extrait
   est le lecteur Spotify de la piste : aperçu de 30 s sans compte
   Spotify, piste entière avec un compte connecté. AUCUNE LIMITE DE
   LONGUEUR imposée par XchanGe sur l'extrait choisi. Un extrait est
   de la musique : il compte comme un audio — jamais de vidéo sur le
   même post qu'un extrait, comme pour un post audio. La recherche
   se fait sur Spotify (lien « Chercher sur Spotify ») : aucune clé
   API, aucune donnée envoyée ; l'utilisateur colle ensuite le lien.
   v1.4.0 (8 déc. 2026, Steve) : ENREGISTREMENT VOCAL DIRECT + 
   APPROBATION — l'utilisateur enregistre sa voix sur place (bouton
   🎙, MediaRecorder, 10 min max) et le vocal devient le post audio.
   Après l'arrêt, RIEN n'est joint : un panneau d'approbation
   propose d'ÉCOUTER le vocal, de l'APPROUVER (joint au post),
   de le RECOMMENCER (nouvel enregistrement) ou de le MODIFIER
   (couper le début / la fin, ré-encodage Web Audio). Fermer la
   feuille jette le vocal non approuvé.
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

  /* --- POSTS AUDIO (8 déc. 2026, Steve) ---
     Un post audio accepte un texte facultatif et une image facultative,
     mais JAMAIS de vidéo sur le même post qu'un audio. L'audio gagne :
     en cas de conflit, c'est la vidéo qui est retirée. */
  function mediaHasType(media, type) {
    return (Array.isArray(media) ? media : []).some(function (m) {
      return m && String(m.type || "").toLowerCase() === type;
    });
  }
  /* Un extrait Spotify est de la musique : il compte comme un audio
     pour la règle audio / vidéo. */
  function mediaHasAudioLike(media) {
    var list = Array.isArray(media) ? media : [];
    return list.some(function (m) {
      var ty = m && String(m.type || "").toLowerCase();
      return ty === "audio" || ty === "spotify-excerpt";
    });
  }
  function validatePostMedia(media) {
    var list = Array.isArray(media) ? media : [];
    if (mediaHasAudioLike(list) && mediaHasType(list, "video")) {
      return { ok: false, error: t("Un post audio ou un extrait Spotify ne peut pas contenir de vidéo : retirez la vidéo ou l'audio avant de publier.",
        "An audio post or a Spotify excerpt cannot contain a video: remove the video or the audio before posting.") };
    }
    return { ok: true };
  }
  /* Retire les vidéos d'un post qui contient un audio (l'audio gagne) ;
     texte et images sont toujours gardés. */
  function sanitizePostMedia(media) {
    var list = Array.isArray(media) ? media.slice() : [];
    if (!mediaHasAudioLike(list)) return list;
    return list.filter(function (m) {
      return !(m && String(m.type || "").toLowerCase() === "video");
    });
  }

  /* --- EXTRAITS SPOTIFY (8 déc. 2026, Steve) ---
     Une chanson Spotify choisie par l'utilisateur, mise en extrait
     dans son post : { type: "spotify-excerpt", src: "<lien>" }.
     Seule une PISTE est acceptée (album / liste / artiste refusés :
     ce ne sont pas des extraits de chanson). AUCUNE LIMITE DE
     LONGUEUR : la durée de la piste n'est jamais vérifiée.
     Le module xchange-embeds.js fait foi quand il est chargé ;
     sinon, le repli local ci-dessous valide les mêmes formes
     (lien open.spotify.com/track, URI spotify:track:, identifiant
     brut de 22 caractères). */
  var SPOTIFY_TRACK_ID = /^[A-Za-z0-9]{22}$/;
  function parseSpotifyExcerptLocal(raw) {
    var u = String(raw == null ? "" : raw).trim().replace(/[)\]}.,;:!?]+$/, "");
    var m = /^spotify:track:([A-Za-z0-9]+)$/i.exec(u);
    if (m && SPOTIFY_TRACK_ID.test(m[1])) return { provider: "spotify", kind: "track", id: m[1], start: 0, excerpt: true };
    if (/^https?:\/\//i.test(u)) {
      var host = /^https?:\/\/([^\/]+)(\/.*)?$/i.exec(u);
      if (host && host[1].toLowerCase().replace(/^www\./, "") === "open.spotify.com") {
        var seg = (host[2] || "").split("/").filter(Boolean);
        if (seg[0] === "embed") seg = seg.slice(1);
        if (seg.length >= 2 && seg[0].toLowerCase() === "track" && SPOTIFY_TRACK_ID.test(seg[1])) {
          return { provider: "spotify", kind: "track", id: seg[1], start: 0, excerpt: true };
        }
      }
      return null;
    }
    if (SPOTIFY_TRACK_ID.test(u)) return { provider: "spotify", kind: "track", id: u, start: 0, excerpt: true };
    return null;
  }
  function parseSpotifyExcerpt(raw) {
    if (typeof window !== "undefined" && window.XchanGeEmbeds &&
        typeof window.XchanGeEmbeds.parseSpotifyExcerpt === "function") {
      try { return window.XchanGeEmbeds.parseSpotifyExcerpt(raw); } catch (e) {}
    }
    return parseSpotifyExcerptLocal(raw);
  }
  /* Ajoute un extrait à une liste de médias : { ok, media, excerpt,
     error } — pure, testable sans DOM. Un seul extrait par post
     (le lecteur suivant est le même : on remplace l'ancien). */
  function addSpotifyExcerptToMedia(media, raw) {
    var list = Array.isArray(media) ? media.slice() : [];
    var e = parseSpotifyExcerpt(raw);
    if (!e) {
      return { ok: false, media: list, excerpt: null,
        error: t("Lien Spotify invalide : collez le lien d'une chanson Spotify (« Partager → Copier le lien de la chanson »).",
          "Invalid Spotify link: paste a Spotify song link (Share — Copy Song Link).") };
    }
    var check = validatePostMedia(list.concat([{ type: "spotify-excerpt", src: String(raw).trim() }]));
    if (!check.ok) return { ok: false, media: list, excerpt: null, error: check.error };
    var kept = list.filter(function (m) { return !(m && String(m.type || "").toLowerCase() === "spotify-excerpt"); });
    var entry = { type: "spotify-excerpt", src: "https://open.spotify.com/track/" + e.id };
    kept.push(entry);
    return { ok: true, media: kept, excerpt: entry, error: "" };
  }
  /* URL de recherche Spotify (nouvel onglet) pour un titre saisi. */
  function spotifySearchUrl(query) {
    return "https://open.spotify.com/search/" + encodeURIComponent(String(query || "").trim());
  }

  /* --- ENREGISTREMENT VOCAL DIRECT (8 déc. 2026, Steve) ---
     L'utilisateur enregistre sa voix sur place (MediaRecorder) ;
     le message vocal devient le post audio. Fonctions pures,
     testables sans navigateur (le prédicat isSupported est injecté). */
  var RECORDER_MIME_CANDIDATES = ["audio/webm;codecs=opus", "audio/webm",
    "audio/mp4", "audio/ogg;codecs=opus"];
  var RECORDER_MAX_SECONDS = 600; /* 10 minutes maximum */
  function pickRecorderMime(isSupported) {
    if (typeof isSupported !== "function") return "";
    for (var i = 0; i < RECORDER_MIME_CANDIDATES.length; i++) {
      try { if (isSupported(RECORDER_MIME_CANDIDATES[i])) return RECORDER_MIME_CANDIDATES[i]; } catch (e) {}
    }
    return "";
  }
  function recorderExtension(mime) {
    var m = String(mime || "").toLowerCase();
    if (m.indexOf("mp4") !== -1) return "m4a";
    if (m.indexOf("ogg") !== -1) return "ogg";
    return "webm";
  }
  function recorderFileName(mime, nowMs) {
    var ts = (typeof nowMs === "number" && nowMs > 0) ? nowMs : Date.now();
    return "message-vocal-" + ts + "." + recorderExtension(mime);
  }
  function formatRecordTime(seconds) {
    var s = Math.max(0, Math.floor(Number(seconds) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }
  /* --- MODIFICATION DU VOCAL (coupe début / fin) : bornes valides,
     pures et testables. La coupe elle-même (ré-encodage) est dans
     trimAudioBlob, navigateur seulement. */
  function clampTrim(start, end, duration) {
    var d = Number(duration);
    if (!isFinite(d) || d <= 0) return null;
    var s = Math.max(0, Number(start) || 0);
    var e = Math.min(d, Number(end) || 0);
    if (!(e > s) || s >= d) return null;
    return { start: s, end: e };
  }
  function trimFileName(name) {
    var n = String(name || "message-vocal");
    var i = n.lastIndexOf(".");
    if (i > 0) return n.slice(0, i) + "-coupe" + n.slice(i);
    return n + "-coupe";
  }
  /* Coupe un audio (début/fin en secondes) en le ré-encodant
     (Web Audio + MediaRecorder, même technique que la compression).
     Rejette si le navigateur ne peut pas traiter l'audio. */
  function trimAudioBlob(blob, start, end) {
    return new Promise(function (resolve, reject) {
      var AC = (typeof window !== "undefined") &&
        (window.AudioContext || window.webkitAudioContext);
      if (!AC || typeof MediaRecorder === "undefined" ||
          !blob || typeof blob.arrayBuffer !== "function") {
        reject(new Error(t("Votre navigateur ne permet pas de modifier cet audio.",
          "Your browser cannot edit this audio.")));
        return;
      }
      var ctx;
      try { ctx = new AC(); } catch (e) {
        reject(new Error(t("Votre navigateur ne permet pas de modifier cet audio.",
          "Your browser cannot edit this audio.")));
        return;
      }
      blob.arrayBuffer().then(function (buf) { return ctx.decodeAudioData(buf); }).then(function (audioBuf) {
        var range = clampTrim(start, end, audioBuf.duration);
        if (!range) {
          try { ctx.close(); } catch (e) {}
          reject(new Error(t("Coupe invalide : vérifiez le début et la fin.",
            "Invalid trim: check the start and end times.")));
          return;
        }
        var dur = range.end - range.start;
        var out = ctx.createBuffer(audioBuf.numberOfChannels,
          Math.max(1, Math.floor(dur * audioBuf.sampleRate)), audioBuf.sampleRate);
        for (var ch = 0; ch < audioBuf.numberOfChannels; ch++) {
          var data = audioBuf.getChannelData(ch);
          var off = Math.floor(range.start * audioBuf.sampleRate);
          out.getChannelData(ch).set(data.subarray(off, off + out.length));
        }
        var dest = ctx.createMediaStreamDestination();
        var src = ctx.createBufferSource();
        src.buffer = out;
        src.connect(dest);
        var mime = pickRecorderMime(function (c) {
          try { return MediaRecorder.isTypeSupported(c); } catch (e) { return false; }
        });
        var rec;
        try {
          rec = mime
            ? new MediaRecorder(dest.stream, { mimeType: mime })
            : new MediaRecorder(dest.stream);
        } catch (e) {
          try { ctx.close(); } catch (e2) {}
          reject(new Error(t("Impossible de modifier cet audio.",
            "Could not edit this audio.")));
          return;
        }
        var settled = false;
        var done = function (fn) {
          if (settled) return;
          settled = true;
          try { ctx.close(); } catch (e) {}
          fn();
        };
        var guard = setTimeout(function () {
          done(function () { reject(new Error(t("Modification trop longue, réessayez.",
            "Edit took too long, please try again."))); });
        }, Math.min(600000, dur * 1000 + 15000));
        var chunks = [];
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onerror = function () {
          clearTimeout(guard);
          done(function () { reject(new Error(t("Impossible de modifier cet audio.",
            "Could not edit this audio."))); });
        };
        rec.onstop = function () {
          clearTimeout(guard);
          var outBlob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
          done(function () {
            if (!outBlob.size) reject(new Error(t("Coupe vide : rien à garder.",
              "Empty trim: nothing to keep.")));
            else resolve(outBlob);
          });
        };
        src.onended = function () { try { rec.stop(); } catch (e) {} };
        try { rec.start(500); src.start(); } catch (e) {
          clearTimeout(guard);
          done(function () { reject(new Error(t("Impossible de modifier cet audio.",
            "Could not edit this audio."))); });
        }
      }).catch(function () {
        try { ctx.close(); } catch (e) {}
        reject(new Error(t("Impossible de modifier cet audio.",
          "Could not edit this audio.")));
      });
    });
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
      media: sanitizePostMedia(media || []) };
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
    /* Stockage IndexedDB (8 déc. 2026, Steve : xchange-indexeddb.js) :
       le post part en IndexedDB (repli localStorage dans le module) —
       plus de plafond de 5 Mo sur la publication. */
    if (typeof window !== "undefined" && window.XchanGeDB) {
      try {
        window.XchanGeDB.addPost(post);
        return { ok: true };
      } catch (e) {}
    }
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
     0. ANALYSE d'abord (xchange-compression.js v2.0.0) : type, taille,
        dimensions, durée, qualité — affichée avant l'envoi, avec le
        gain estimé puis le gain réel avant/après.
     1. COMPRESSION ensuite : la version réduite est celle qui part
        vers R2 ou vers le stockage local.
     2. R2 ensuite (xchange-storage.js) si le Worker répond, sinon repli
        local (data URL de la version réduite).
     3. L'ORIGINAL ne part nulle part : ni sur XchanGe, ni sur Google
        Drive. Seule la VERSION RÉDUITE est copiée dans le Drive de
        l'utilisateur, s'il l'a connecté (xchange-drive.js v1.3.0,
        backupCompressed, arrière-plan, jamais bloquant). */
  function prepareFile(file) {
    var storage = (typeof window !== "undefined") ? window.XchanGeStorage : null;
    var drive = (typeof window !== "undefined") ? window.XchanGeDrive : null;
    var comp = (typeof window !== "undefined") ? window.XchanGeCompression : null;
    var showAnalysis = function (a) {
      try {
        if (!a || !comp || !comp.analysisLine) return;
        var line = (typeof document !== "undefined") ?
          document.querySelector("[data-publish-storage]") : null;
        if (line) line.textContent = comp.analysisLine(a);
      } catch (e) {}
    };
    var backup = function (compressedBlob, compressedName) {
      try {
        if (drive && drive.isConnected && drive.isConnected() &&
            drive.backupCompressed) {
          /* Seule la version réduite part vers Drive — jamais l'original. */
          var up = compressedBlob;
          try { up.name = compressedName || (up && up.name); } catch (e) {}
          drive.backupCompressed(up, { kind: "post" }).catch(function () {});
        }
      } catch (e) {}
    };
    var analysisStep = (comp && comp.analyzeFile)
      ? comp.analyzeFile(file).catch(function () { return null; })
      : Promise.resolve(null);
    var compressStep = (comp && comp.compress)
      ? comp.compress(file, "post").catch(function () { return null; })
      : Promise.resolve(null);
    return analysisStep.then(function (a) {
      if (a) showAnalysis(a);
      return compressStep;
    }).then(function (c) {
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
          /* Version réduite -> Drive seulement, et seulement quand la
             compression a vraiment réduit le fichier (c.compressed) :
             si le fichier était déjà optimal, il n'y a pas de version
             réduite à copier — l'original n'est jamais envoyé. */
          if (c.compressed) backup(payload, fname);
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
        .then(function (m) {
          /* Post audio (8 déc. 2026, Steve) : jamais de vidéo sur le
             même post qu'un audio — le média en conflit est refusé
             avec un message, il n'est pas ajouté. */
          var check = validatePostMedia(pendingMedia().concat([m]));
          if (!check.ok) throw new Error(check.error);
          pendingMedia().push(m); if (renderPreviews) renderPreviews();
        })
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
      if (m.type === "spotify-excerpt") {
        /* Aperçu de l'extrait : lecteur Spotify embarqué, comme sur
           le post publié (xchange-embeds.js), sinon simple lien. */
        var E2 = (typeof window !== "undefined") ? window.XchanGeEmbeds : null;
        if (E2 && typeof E2.excerptHtml === "function") {
          try {
            var ex = E2.excerptFromMedia(m);
            if (ex) { wrap.innerHTML = E2.excerptHtml(ex); }
          } catch (e) {}
        }
        if (!wrap.innerHTML) {
          el = document.createElement("a");
          el.href = m.src; el.target = "_blank"; el.rel = "noopener noreferrer";
          el.textContent = "🎵 " + m.src;
          wrap.appendChild(el);
        }
      } else if (m.type === "video") {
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
      "<button type='button' class='btn btn-ghost' data-publish-record data-fr='🎙 Enregistrer' data-en='🎙 Record'>🎙 Enregistrer</button>" +
      "<button type='button' class='btn btn-ghost' data-publish-spotify data-fr='🎵 Extrait Spotify' data-en='🎵 Spotify excerpt'>🎵 Extrait Spotify</button>" +
      "</div>" +
      /* Extrait Spotify (8 déc. 2026, Steve) : l'utilisateur colle
         le lien d'une chanson Spotify ; l'extrait s'écoute dans le
         post sans quitter XchanGe. Aucune limite de longueur. */
      "<div class='publish-spotify-excerpt' data-spotify-excerpt-panel hidden>" +
      "<label class='publish-sheet-label' for='publish-spotify-link' data-fr='Lien de la chanson Spotify' data-en='Spotify song link'>Lien de la chanson Spotify</label>" +
      "<input type='url' id='publish-spotify-link' data-spotify-excerpt-link placeholder='https://open.spotify.com/track/…' autocomplete='off'>" +
      "<div class='publish-spotify-excerpt-actions'>" +
      "<button type='button' class='btn' data-spotify-excerpt-add data-fr='Ajouter l’extrait' data-en='Add excerpt'>Ajouter l’extrait</button>" +
      "<a class='publish-spotify-search' data-spotify-excerpt-search href='https://open.spotify.com/search' target='_blank' rel='noopener noreferrer' data-fr='Chercher sur Spotify ↗' data-en='Search on Spotify ↗'>Chercher sur Spotify ↗</a>" +
      "<button type='button' class='btn btn-ghost' data-spotify-excerpt-remove data-fr='Retirer' data-en='Remove'>Retirer</button>" +
      "</div>" +
      "<p class='note' data-fr='Extrait de la chanson, sans limite de longueur : aperçu de 30 s sans compte Spotify, chanson entière avec un compte connecté. L’extrait compte comme un audio : pas de vidéo sur le même post.' data-en='Song excerpt, no length limit: 30-second preview without a Spotify account, full song with a connected account. The excerpt counts as audio: no video on the same post.'>Extrait de la chanson, sans limite de longueur : aperçu de 30 s sans compte Spotify, chanson entière avec un compte connecté. L’extrait compte comme un audio : pas de vidéo sur le même post.</p>" +
      "</div>" +
      "<div class='composer-media-preview' id='publish-sheet-preview' hidden></div>" +
      /* Approbation du vocal (8 déc. 2026, Steve) : écouter, approuver,
         recommencer ou modifier (couper) avant de publier. */
      "<div class='publish-record-review' data-record-review hidden>" +
      "<p class='publish-record-review-title' data-fr='Écoutez votre message vocal avant de publier' data-en='Listen to your voice message before posting'>Écoutez votre message vocal avant de publier</p>" +
      "<audio controls preload='metadata' data-record-player></audio>" +
      "<p class='publish-record-review-duration' data-record-duration></p>" +
      "<div class='publish-record-trim'>" +
      "<label data-fr='Couper : début (s)' data-en='Trim: start (s)'>Couper : début (s) <input type='number' data-record-trim-start min='0' step='0.1' value='0'></label>" +
      "<label data-fr='Fin (s)' data-en='End (s)'>Fin (s) <input type='number' data-record-trim-end min='0' step='0.1'></label>" +
      "<button type='button' class='btn btn-ghost' data-record-trim-apply data-fr='✂️ Appliquer la coupe' data-en='✂️ Apply trim'>✂️ Appliquer la coupe</button>" +
      "</div>" +
      "<div class='publish-record-review-actions'>" +
      "<button type='button' class='btn' data-record-approve data-fr='✅ Approuver' data-en='✅ Approve'>✅ Approuver</button>" +
      "<button type='button' class='btn btn-ghost' data-record-redo data-fr='🔄 Recommencer' data-en='🔄 Record again'>🔄 Recommencer</button>" +
      "</div></div>" +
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
      /* Enregistrement en cours : on l'arrête et on le jette (rien
         n'est joint au post). */
      if (typeof rec !== "undefined" && rec && rec.recorder) {
        try { rec.discard = true; } catch (e) {}
        stopRecordTracks(); resetRecordBtn();
      }
      /* Vocal en attente d'approbation : on le jette aussi (rien
         n'est joint au post tant qu'il n'est pas approuvé). */
      if (typeof hideRecordReview === "function") hideRecordReview();
      if (typeof window !== "undefined") window.XchanGePendingQuote = null;
    }
    fab.addEventListener("click", openSheet);
    if (tabBtn) tabBtn.addEventListener("click", openSheet);
    sheet.querySelector("[data-publish-close]").addEventListener("click", closeSheet);
    sheet.querySelector("[data-publish-photo]").addEventListener("click", function () { photoInput.click(); });
    sheet.querySelector("[data-publish-video]").addEventListener("click", function () { videoInput.click(); });
    sheet.querySelector("[data-publish-audio]").addEventListener("click", function () { audioInput.click(); });

    /* --- Extrait Spotify (8 déc. 2026, Steve) : coller le lien
       d'une chanson, l'extrait est joint au post et s'écoute sans
       quitter XchanGe. Aucune limite de longueur. --- */
    var spotifyPanel = sheet.querySelector("[data-spotify-excerpt-panel]");
    var spotifyLink = sheet.querySelector("[data-spotify-excerpt-link]");
    var spotifySearch = sheet.querySelector("[data-spotify-excerpt-search]");
    sheet.querySelector("[data-publish-spotify]").addEventListener("click", function () {
      if (spotifyPanel) { spotifyPanel.hidden = !spotifyPanel.hidden; if (!spotifyPanel.hidden && spotifyLink) spotifyLink.focus(); }
    });
    if (spotifyLink && spotifySearch) {
      spotifyLink.addEventListener("input", function () {
        var q = spotifyLink.value.trim();
        spotifySearch.href = q ? spotifySearchUrl(q) : "https://open.spotify.com/search";
      });
    }
    sheet.querySelector("[data-spotify-excerpt-add]").addEventListener("click", function () {
      var raw = spotifyLink ? spotifyLink.value : "";
      var res = addSpotifyExcerptToMedia(pendingMedia(), raw);
      if (!res.ok) { say(res.error); return; }
      window.XchanGePendingMedia = res.media;
      renderPreviewInto(composerPreview);
      if (sheetPreview) renderPreviewInto(sheetPreview);
      say("");
      if (spotifyLink) spotifyLink.value = "";
    });
    sheet.querySelector("[data-spotify-excerpt-remove]").addEventListener("click", function () {
      window.XchanGePendingMedia = pendingMedia().filter(function (m) {
        return !(m && String(m.type || "").toLowerCase() === "spotify-excerpt");
      });
      renderPreviewInto(composerPreview);
      if (sheetPreview) renderPreviewInto(sheetPreview);
    });

    /* --- Enregistrement vocal direct (8 déc. 2026, Steve) : ---
       l'utilisateur enregistre sa voix sur place, sans quitter
       XchanGe ; le message vocal devient le post audio (texte et
       image facultatifs, jamais de vidéo avec un audio — la règle
       des posts audio s'applique aussi ici). Maximum 10 minutes. */
    var recordBtn = sheet.querySelector("[data-publish-record]");
    var rec = { recorder: null, stream: null, chunks: [], timer: null, stopAt: null, startedAt: 0, discard: false };
    function recordLabel() {
      var s = rec.startedAt ? Math.floor((Date.now() - rec.startedAt) / 1000) : 0;
      return t("⏹ Arrêter (", "⏹ Stop (") + formatRecordTime(s) + ")";
    }
    function resetRecordBtn() {
      if (recordBtn) {
        recordBtn.textContent = t("🎙 Enregistrer", "🎙 Record");
        recordBtn.removeAttribute("data-recording");
      }
    }
    function stopRecordTracks() {
      if (rec.timer) { try { clearInterval(rec.timer); } catch (e) {} rec.timer = null; }
      if (rec.stopAt) { try { clearTimeout(rec.stopAt); } catch (e) {} rec.stopAt = null; }
      if (rec.stream) {
        try { rec.stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} }); } catch (e) {}
        rec.stream = null;
      }
      rec.recorder = null; rec.chunks = []; rec.startedAt = 0;
    }
    /* --- Approbation du vocal (8 déc. 2026, Steve) : après
       l'enregistrement, l'utilisateur ÉCOUTE son message, puis il
       l'APPROUVE (joint au post), le RECOMMENCE (nouvel
       enregistrement) ou le MODIFIE (coupe début/fin). Rien n'est
       joint au post tant qu'il n'a pas approuvé. */
    var reviewPanel = sheet.querySelector("[data-record-review]");
    var reviewPlayer = sheet.querySelector("[data-record-player]");
    var reviewDuration = sheet.querySelector("[data-record-duration]");
    var reviewTrimStart = sheet.querySelector("[data-record-trim-start]");
    var reviewTrimEnd = sheet.querySelector("[data-record-trim-end]");
    var reviewUrl = null;
    function hideRecordReview() {
      if (reviewPanel) reviewPanel.hidden = true;
      if (reviewPlayer) { try { reviewPlayer.pause(); } catch (e) {} reviewPlayer.removeAttribute("src"); try { reviewPlayer.load(); } catch (e) {} }
      if (reviewUrl) { try { URL.revokeObjectURL(reviewUrl); } catch (e) {} reviewUrl = null; }
      rec.pending = null;
    }
    function showRecordReview() {
      var p = rec.pending;
      if (!p || !reviewPanel || !reviewPlayer) return;
      if (reviewUrl) { try { URL.revokeObjectURL(reviewUrl); } catch (e) {} }
      reviewUrl = URL.createObjectURL(p.blob);
      reviewPlayer.src = reviewUrl;
      if (reviewDuration) reviewDuration.textContent = "";
      if (reviewTrimStart) reviewTrimStart.value = "0";
      if (reviewTrimEnd) reviewTrimEnd.value = "";
      reviewPanel.hidden = false;
      say(t("Écoutez votre message vocal, puis approuvez-le, recommencez-le ou coupez-le.",
        "Listen to your voice message, then approve it, record it again or trim it."));
    }
    if (reviewPlayer) {
      reviewPlayer.addEventListener("loadedmetadata", function () {
        var d = reviewPlayer.duration;
        if (isFinite(d) && d > 0) {
          if (rec.pending) rec.pending.duration = d;
          if (reviewDuration) reviewDuration.textContent = t("Durée : ", "Length: ") + formatRecordTime(d);
          if (reviewTrimEnd) { reviewTrimEnd.value = String(Math.round(d * 10) / 10); reviewTrimEnd.max = String(Math.round(d * 10) / 10); }
        }
      });
    }
    function approveRecordReview() {
      var p = rec.pending;
      if (!p) return;
      var file;
      try {
        file = new File([p.blob], p.name, { type: p.blob.type });
      } catch (e) {
        file = p.blob;
        try { file.name = p.name; } catch (e2) {}
      }
      hideRecordReview();
      /* Même pipeline que les fichiers audio joints (compression puis
         R2, repli local) et même règle audio/vidéo. */
      addFiles([file], currentStatus(), function () {
        renderPreviewInto(composerPreview);
        if (sheetPreview) renderPreviewInto(sheetPreview);
      });
      say(t("Message vocal ajouté — vous pouvez publier.",
        "Voice message added — you can post it."));
    }
    function redoRecordReview() {
      hideRecordReview();
      startRecording();
    }
    function applyRecordTrim() {
      var p = rec.pending;
      if (!p) return;
      var d = (p.duration && isFinite(p.duration) && p.duration > 0)
        ? p.duration
        : (reviewPlayer && isFinite(reviewPlayer.duration) ? reviewPlayer.duration : NaN);
      var range = clampTrim(
        reviewTrimStart ? reviewTrimStart.value : 0,
        reviewTrimEnd ? reviewTrimEnd.value : d, d);
      if (!range) {
        say(t("Coupe invalide : vérifiez le début et la fin.",
          "Invalid trim: check the start and end times."));
        return;
      }
      if (range.start === 0 && range.end >= d) {
        say(t("Rien à couper : la coupe couvre tout le message.",
          "Nothing to trim: the trim covers the whole message."));
        return;
      }
      say(t("Coupe en cours…", "Trimming…"));
      trimAudioBlob(p.blob, range.start, range.end).then(function (cut) {
        p.blob = cut;
        p.name = trimFileName(p.name);
        p.duration = range.end - range.start;
        showRecordReview();
        say(t("Coupe appliquée — écoutez et approuvez.",
          "Trim applied — listen and approve."));
      }).catch(function (err) {
        say(err && err.message ? err.message : t("Impossible de modifier cet audio.",
          "Could not edit this audio."));
      });
    }
    var approveBtn = sheet.querySelector("[data-record-approve]");
    var redoBtn = sheet.querySelector("[data-record-redo]");
    var trimBtn = sheet.querySelector("[data-record-trim-apply]");
    if (approveBtn) approveBtn.addEventListener("click", approveRecordReview);
    if (redoBtn) redoBtn.addEventListener("click", redoRecordReview);
    if (trimBtn) trimBtn.addEventListener("click", applyRecordTrim);
    function finishRecording() {
      var chunks = rec.chunks.slice();
      var mime = (rec.recorder && rec.recorder.mimeType) || "";
      stopRecordTracks();
      resetRecordBtn();
      if (!chunks.length) { say(t("Enregistrement vide : rien n'a été enregistré.", "Empty recording: nothing was recorded.")); return; }
      var blob = new Blob(chunks, { type: mime || "audio/webm" });
      if (!blob.size) { say(t("Enregistrement vide : rien n'a été enregistré.", "Empty recording: nothing was recorded.")); return; }
      /* Pas d'ajout direct : le vocal attend l'approbation (écoute,
         recommencer ou couper) avant d'être joint au post. */
      rec.pending = { blob: blob, mime: mime, name: recorderFileName(mime), duration: NaN };
      showRecordReview();
    }
    function startRecording() {
      rec.discard = false;
      /* Règle audio/vidéo d'abord : inutile d'enregistrer un vocal
         qu'on ne pourra pas joindre à cause d'une vidéo déjà là. */
      if (mediaHasType(pendingMedia(), "video")) {
        say(validatePostMedia(pendingMedia().concat([{ type: "audio" }])).error);
        return;
      }
      if (typeof navigator === "undefined" || !navigator.mediaDevices ||
          typeof navigator.mediaDevices.getUserMedia !== "function" ||
          typeof MediaRecorder === "undefined") {
        say(t("Votre navigateur ne permet pas l'enregistrement vocal.",
          "Your browser does not support voice recording."));
        return;
      }
      say("");
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        var mime = "";
        try {
          mime = pickRecorderMime(function (c) {
            try { return MediaRecorder.isTypeSupported(c); } catch (e) { return false; }
          });
        } catch (e) { mime = ""; }
        var recorder;
        try {
          recorder = mime
            ? new MediaRecorder(stream, { mimeType: mime })
            : new MediaRecorder(stream);
        } catch (e) {
          try { stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e2) {} }); } catch (e2) {}
          say(t("Impossible de démarrer l'enregistrement vocal.", "Could not start voice recording."));
          return;
        }
        rec.stream = stream;
        rec.recorder = recorder;
        rec.chunks = [];
        rec.startedAt = Date.now();
        recorder.ondataavailable = function (e) { if (e.data && e.data.size) rec.chunks.push(e.data); };
        recorder.onerror = function () { stopRecordTracks(); resetRecordBtn(); say(t("Enregistrement vocal interrompu.", "Voice recording interrupted.")); };
        recorder.onstop = function () {
          if (rec.discard) { rec.discard = false; return; }
          finishRecording();
        };
        try { recorder.start(500); } catch (e) {
          stopRecordTracks(); resetRecordBtn();
          say(t("Impossible de démarrer l'enregistrement vocal.", "Could not start voice recording."));
          return;
        }
        if (recordBtn) {
          recordBtn.textContent = recordLabel();
          recordBtn.setAttribute("data-recording", "true");
        }
        say(t("Enregistrement en cours — appuyez sur Arrêter quand vous avez fini.",
          "Recording — tap Stop when you are done."));
        rec.timer = setInterval(function () {
          if (recordBtn) recordBtn.textContent = recordLabel();
        }, 1000);
        /* Maximum 10 minutes : arrêt automatique. */
        rec.stopAt = setTimeout(function () {
          try { if (rec.recorder && rec.recorder.state !== "inactive") rec.recorder.stop(); } catch (e) {}
        }, RECORDER_MAX_SECONDS * 1000);
      }).catch(function () {
        say(t("Accès au micro refusé : autorisez le micro pour enregistrer un message vocal.",
          "Microphone access denied: allow the microphone to record a voice message."));
      });
    }
    if (recordBtn) {
      recordBtn.addEventListener("click", function () {
        if (rec.recorder && rec.recorder.state !== "inactive") {
          try { rec.recorder.stop(); } catch (e) { stopRecordTracks(); resetRecordBtn(); }
          return;
        }
        startRecording();
      });
    }
    sheet.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });

    sheet.querySelector("[data-publish-submit]").addEventListener("click", function () {
      var text = sheetText ? sheetText.value : "";
      var media = pendingMedia().slice();
      /* Post audio (8 déc. 2026, Steve) : jamais de vidéo sur le même
         post qu'un audio — deuxième barrière, avant l'envoi. */
      var mediaCheck = validatePostMedia(media);
      if (!mediaCheck.ok) { say(mediaCheck.error); return; }
      if (!canPublish(text, media)) {
        say(t("Écrivez un texte ou ajoutez une photo, une vidéo, un audio ou un extrait Spotify.", "Write some text or add a photo, a video, an audio or a Spotify excerpt."));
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
      validatePostMedia: validatePostMedia, sanitizePostMedia: sanitizePostMedia,
      parseSpotifyExcerpt: parseSpotifyExcerpt, parseSpotifyExcerptLocal: parseSpotifyExcerptLocal,
      addSpotifyExcerptToMedia: addSpotifyExcerptToMedia, spotifySearchUrl: spotifySearchUrl,
      mediaHasAudioLike: mediaHasAudioLike,
      pickRecorderMime: pickRecorderMime, recorderExtension: recorderExtension,
      recorderFileName: recorderFileName, formatRecordTime: formatRecordTime,
      clampTrim: clampTrim, trimFileName: trimFileName,
      RECORDER_MAX_SECONDS: RECORDER_MAX_SECONDS,
      normalizeAgeRating: normalizeAgeRating,
      selectedAgeRating: selectedAgeRating,
      AGE_RATING_OPTIONS: AGE_RATING_OPTIONS,
      MAX_VIDEO_BYTES: MAX_VIDEO_BYTES, MAX_VIDEO_BYTES_R2: MAX_VIDEO_BYTES_R2,
      MAX_MEDIA: MAX_MEDIA };
  }
  if (typeof window !== "undefined") {
    window.XchanGePendingMedia = window.XchanGePendingMedia || [];
    window.XchanGePublier = { canPublish: canPublish, buildPost: buildPost,
      validatePostMedia: validatePostMedia, sanitizePostMedia: sanitizePostMedia,
      parseSpotifyExcerpt: parseSpotifyExcerpt, addSpotifyExcerptToMedia: addSpotifyExcerptToMedia,
      spotifySearchUrl: spotifySearchUrl, mediaHasAudioLike: mediaHasAudioLike,
      pickRecorderMime: pickRecorderMime, recorderExtension: recorderExtension,
      recorderFileName: recorderFileName, formatRecordTime: formatRecordTime,
      clampTrim: clampTrim, trimFileName: trimFileName,
      RECORDER_MAX_SECONDS: RECORDER_MAX_SECONDS,
      normalizeAgeRating: normalizeAgeRating, selectedAgeRating: selectedAgeRating,
      AGE_RATING_OPTIONS: AGE_RATING_OPTIONS };
  }
})();
