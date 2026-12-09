/* ==========================================================================
   XchanGe — Stories plein écran v1.0.0 (8 déc. 2026)
   L'onglet Stories mène aux stories, affichées en plein écran
   (visionneuse noire, média adapté, texte en gros), dans l'ordre de
   l'algorithme du fil (badge + follows + engagement + fraîcheur) :
   XchanGeFeedAlgorithm.rankFeed quand il est chargé, sinon repli
   (poids du badge, puis récence). Les stories sont locales seulement
   (localStorage, ce navigateur) — comme les publications, le backend
   serveur qui synchronisera les stories est à venir (Kit1).
   « + Votre story » crée une story (texte + photo facultative, 1080 px).
   v1.1.0 (8 déc. 2026, Steve) : EXTRAITS SPOTIFY — l'utilisateur
   choisit une chanson Spotify et la met en extrait dans sa story
   (champ « Extrait Spotify » du compositeur). L'extrait s'écoute
   dans la visionneuse, sans quitter XchanGe : aperçu de 30 s sans
   compte Spotify, chanson entière avec un compte connecté. AUCUNE
   LIMITE DE LONGUEUR imposée par XchanGe sur l'extrait choisi.
   Une story avec un extrait reste affichée 30 s (durée de
   l'aperçu) au lieu de 5 s. Texte et photo restent facultatifs :
   une story peut n'être qu'un extrait.
   Aucune story inventée : sans story locale, la page reste vide.
   ========================================================================== */
(function () {
  "use strict";

  var KEY = "xchange-local-stories-v1";
  var FOLLOW_KEY = "xchange-following-v1";
  var VIEW_MS = 5000;
  var MAX_PHOTO_PX = 1080;

  function load() {
    /* Stockage IndexedDB (8 déc. 2026, Steve : xchange-indexeddb.js). */
    if (typeof window !== "undefined" && window.XchanGeDB) {
      try { return window.XchanGeDB.stories(); } catch (e) {}
    }
    try {
      var list = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function save(list) {
    if (typeof window !== "undefined" && window.XchanGeDB) {
      try { window.XchanGeDB.saveStories(list); return true; } catch (e) {}
    }
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; }
    catch (e) { return false; }
  }

  function loadFollowing() {
    try {
      var f = JSON.parse(localStorage.getItem(FOLLOW_KEY) || "[]");
      return Array.isArray(f) ? f : [];
    } catch (e) { return []; }
  }

  /* Badge de l'auteur : lu dans badges.js quand il est chargé, sinon
     celui de la story, sinon blanc. Le badge est LU, jamais accordé ici. */
  function badgeFor(handle) {
    try {
      if (typeof window !== "undefined" && window.XchanGeBadges &&
          typeof window.XchanGeBadges.getBadgeForHandle === "function") {
        var b = window.XchanGeBadges.getBadgeForHandle(handle);
        if (b) return b;
      }
    } catch (e) {}
    return "white";
  }

  /* Âge du lecteur et préférence d'âge (8 déc. 2026, Steve :
     classement d'âge des posts) : la date de naissance vient de son
     propre profil, les catégories voulues de la section « Âges du
     fil » du menu. Même règle que le fil : un post 18+ ne paraît
     jamais dans les stories d'un lecteur de moins de 18 ans. */
  function ownBirthdate() {
    try {
      var raw = localStorage.getItem("xchange-my-profile-v1");
      if (!raw) return "";
      var pr = JSON.parse(raw);
      return (pr && pr.birthdate) ? String(pr.birthdate) : "";
    } catch (e) { return ""; }
  }
  function ownAgeFilter() {
    try {
      var raw = localStorage.getItem("xchange-feed-age-filter-v1");
      if (!raw) return undefined;
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : undefined;
    } catch (e) { return undefined; }
  }

  function viewer() { return { handle: "vous", following: loadFollowing(), birthdate: ownBirthdate(), ageRatings: ownAgeFilter() }; }

  var BADGE_ORDER = { diamond: 6, gold: 5, blue: 4, green: 3, silver: 2, white: 1 };

  /* Repli sans l'algorithme : poids du badge, puis récence. */
  function rankFallback(stories) {
    return stories.slice().sort(function (a, b) {
      var d = (BADGE_ORDER[b.badge || "white"] || 1) - (BADGE_ORDER[a.badge || "white"] || 1);
      if (d) return d;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }

  /* Ordre des stories : le MÊME algorithme que le fil (badge + follows
     + engagement + fraîcheur). Une story blanche d'un compte non suivi
     n'apparaît pas — comme un post blanc sur le fil. */
  function rankStories(stories) {
    var Algo = (typeof window !== "undefined") ? window.XchanGeFeedAlgorithm : null;
    if (Algo && typeof Algo.rankFeed === "function") {
      try {
        var byId = {};
        stories.forEach(function (s) { byId[s.id] = s; });
        var mapped = stories.map(function (s) {
          return { id: s.id, authorHandle: s.authorHandle,
            badge: s.badge || badgeFor(s.authorHandle),
            text: s.text || "", createdAt: s.createdAt,
            ageRating: s.ageRating || "all",
            ageContests: s.ageContests || undefined,
            likes: s.likes || 0, reposts: s.reposts || 0, replies: s.replies || [] };
        });
        return Algo.rankFeed(mapped, viewer(), "pour-vous", Date.now())
          .map(function (p) { return byId[p.id]; })
          .filter(function (s) { return !!s; });
      } catch (e) { return rankFallback(stories); }
    }
    return rankFallback(stories);
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function t(fr, en) {
    return (typeof document !== "undefined" && document.documentElement.lang === "en") ? en : fr;
  }

  /* --- Extraits Spotify (8 déc. 2026, Steve) ---
     Même règle que les posts : seule une PISTE Spotify est un
     extrait de chanson ; aucune limite de longueur. Le module
     xchange-embeds.js fait foi quand il est chargé, sinon le repli
     local ci-dessous valide les mêmes formes. */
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
  /* Durée d'affichage d'une story : 30 s si elle porte un extrait
     Spotify (durée de l'aperçu), 5 s sinon. */
  function storyViewMs(story) {
    return (story && story.spotifyExcerpt) ? 30000 : VIEW_MS;
  }

  function authorLabel(handle) {
    if (!handle || handle === "vous") return t("Vous", "You");
    return "@" + handle;
  }

  /* --- Rangée de stories (page Stories) --- */
  function renderRow() {
    var row = document.getElementById("stories-row");
    if (!row) return;
    var add = row.querySelector(".story-add");
    row.innerHTML = "";
    if (add) row.appendChild(add);
    var ranked = rankStories(load());
    ranked.forEach(function (s, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "story-item";
      b.setAttribute("data-story-id", s.id);
      b.setAttribute("aria-label", t("Story de ", "Story by ") + authorLabel(s.authorHandle));
      var inner = "";
      if (s.media && s.media.src) {
        inner += "<span class='story-item-thumb' style=\"background-image:url('" + esc(s.media.src) + "')\"></span>";
      } else if (s.spotifyExcerpt) {
        inner += "<span class='story-item-thumb story-item-excerpt'>🎵</span>";
      } else {
        inner += "<span class='story-item-thumb story-item-initial'>" +
          esc((s.authorHandle || "?").charAt(0).toUpperCase()) + "</span>";
      }
      inner += "<span class='story-item-author'>" + esc(authorLabel(s.authorHandle)) + "</span>";
      b.innerHTML = inner;
      b.addEventListener("click", function () { openViewer(ranked, i); });
      row.appendChild(b);
    });
    var empty = document.querySelector("#stories .empty-state");
    if (empty) empty.hidden = ranked.length > 0;
  }

  /* --- Visionneuse plein écran --- */
  var viewerEl = null, viewerList = [], viewerIndex = 0, viewerTimer = null;

  function stopTimer() {
    if (viewerTimer) { clearTimeout(viewerTimer); viewerTimer = null; }
  }

  function closeViewer() {
    stopTimer();
    if (viewerEl) { viewerEl.remove(); viewerEl = null; }
    if (document.body) document.body.style.overflow = "";
  }

  function nextStory() {
    if (viewerIndex + 1 < viewerList.length) showStory(viewerIndex + 1);
    else closeViewer();
  }

  function prevStory() {
    if (viewerIndex > 0) showStory(viewerIndex - 1);
  }

  function showStory(i) {
    if (!viewerEl || !viewerList.length) return;
    viewerIndex = (i + viewerList.length) % viewerList.length;
    var s = viewerList[viewerIndex];
    var media = viewerEl.querySelector(".story-viewer-media");
    var text = viewerEl.querySelector(".story-viewer-text");
    var author = viewerEl.querySelector(".story-viewer-author");
    var progress = viewerEl.querySelector(".story-viewer-progress span");
    if (author) author.textContent = authorLabel(s.authorHandle);
    if (text) text.textContent = s.text || "";
    if (media) {
      media.innerHTML = "";
      if (s.media && s.media.src) {
        if (s.media.type === "video") {
          var v = document.createElement("video");
          v.src = s.media.src; v.controls = true; v.autoplay = true; v.loop = true;
          media.appendChild(v);
        } else {
          var img = document.createElement("img");
          img.src = s.media.src; img.alt = "";
          media.appendChild(img);
        }
      }
      /* Extrait Spotify (8 déc. 2026, Steve) : lecteur embarqué dans
         la visionneuse, écoute sans quitter XchanGe. */
      if (s.spotifyExcerpt) {
        var E = (typeof window !== "undefined") ? window.XchanGeEmbeds : null;
        var ex = null;
        if (E && typeof E.excerptFromMedia === "function") {
          try { ex = E.excerptFromMedia(s.spotifyExcerpt); } catch (e) {}
        }
        if (!ex) ex = parseSpotifyExcerpt(s.spotifyExcerpt.src || "");
        var wrap = document.createElement("div");
        wrap.className = "story-viewer-spotify";
        if (E && ex && typeof E.excerptHtml === "function") {
          try { wrap.innerHTML = E.excerptHtml(ex); } catch (e) {}
        }
        if (!wrap.innerHTML) {
          var a = document.createElement("a");
          a.href = s.spotifyExcerpt.src || ""; a.target = "_blank"; a.rel = "noopener noreferrer";
          a.textContent = "🎵 " + (s.spotifyExcerpt.src || "");
          wrap.appendChild(a);
        }
        media.appendChild(wrap);
      }
    }
    if (progress) progress.style.width = Math.round(((viewerIndex + 1) / viewerList.length) * 100) + "%";
    stopTimer();
    /* 30 s si la story porte un extrait Spotify (durée de l'aperçu),
       5 s sinon. */
    viewerTimer = setTimeout(nextStory, storyViewMs(s));
  }

  function openViewer(list, index) {
    viewerList = list || [];
    if (!viewerList.length) return;
    if (!viewerEl) {
      viewerEl = document.createElement("div");
      viewerEl.className = "story-viewer";
      viewerEl.id = "story-viewer";
      viewerEl.setAttribute("role", "dialog");
      viewerEl.setAttribute("aria-modal", "true");
      viewerEl.setAttribute("aria-label", t("Story", "Story"));
      viewerEl.innerHTML =
        "<div class='story-viewer-progress'><span></span></div>" +
        "<div class='story-viewer-head'>" +
          "<span class='story-viewer-author'></span>" +
          "<button type='button' class='story-viewer-close' aria-label='" + esc(t("Fermer", "Close")) + "'>×</button>" +
        "</div>" +
        "<div class='story-viewer-media'></div>" +
        "<p class='story-viewer-text'></p>" +
        "<button type='button' class='story-viewer-prev' aria-label='" + esc(t("Précédente", "Previous")) + "'>‹</button>" +
        "<button type='button' class='story-viewer-next' aria-label='" + esc(t("Suivante", "Next")) + "'>›</button>";
      viewerEl.querySelector(".story-viewer-close").addEventListener("click", closeViewer);
      viewerEl.querySelector(".story-viewer-prev").addEventListener("click", prevStory);
      viewerEl.querySelector(".story-viewer-next").addEventListener("click", nextStory);
      document.addEventListener("keydown", function (e) {
        if (!viewerEl) return;
        if (e.key === "Escape") closeViewer();
        else if (e.key === "ArrowRight") nextStory();
        else if (e.key === "ArrowLeft") prevStory();
      });
      document.body.appendChild(viewerEl);
    }
    if (document.body) document.body.style.overflow = "hidden";
    showStory(index || 0);
  }

  /* --- Création : « + Votre story » (texte + photo facultative,
     extrait Spotify facultatif) --- */
  var composerEl = null, composerPhoto = null, composerExcerpt = null;

  function fileToPhoto(file, done) {
    if (!file) { done(null); return; }
    var reader = new FileReader();
    reader.onerror = function () { done(null); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { done(reader.result); };
      img.onload = function () {
        try {
          var scale = Math.min(1, MAX_PHOTO_PX / Math.max(img.width, img.height));
          var c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.width * scale));
          c.height = Math.max(1, Math.round(img.height * scale));
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          done(c.toDataURL("image/jpeg", 0.85));
        } catch (e) { done(reader.result); }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function openComposer() {
    if (!composerEl) {
      composerEl = document.createElement("div");
      composerEl.className = "story-composer";
      composerEl.id = "story-composer";
      composerEl.innerHTML =
        "<textarea data-story-text rows='3' placeholder='" + esc(t("Votre story…", "Your story…")) + "'></textarea>" +
        "<label class='story-composer-photo'>" + esc(t("Photo (facultatif)", "Photo (optional)")) +
          " <input type='file' accept='image/*' data-story-photo></label>" +
        "<label class='story-composer-spotify'>" + esc(t("Extrait Spotify (facultatif) — lien de la chanson", "Spotify excerpt (optional) — song link")) +
          " <input type='url' data-story-spotify placeholder='https://open.spotify.com/track/…' autocomplete='off'></label>" +
        "<p class='story-composer-spotify-note'>" + esc(t("L'extrait s'écoute dans la story, sans quitter XchanGe, sans limite de longueur : aperçu de 30 s sans compte Spotify, chanson entière avec un compte connecté. Cherchez la chanson sur Spotify, puis collez son lien ici.", "The excerpt plays in the story, without leaving XchanGe, with no length limit: 30-second preview without a Spotify account, full song with a connected account. Find the song on Spotify, then paste its link here.")) + "</p>" +
        "<p class='story-composer-spotify-status' data-story-spotify-status role='status' aria-live='polite' hidden></p>" +
        "<div class='story-composer-actions'>" +
          "<button type='button' data-story-publish>" + esc(t("Publier la story", "Post story")) + "</button>" +
          "<button type='button' data-story-cancel>" + esc(t("Annuler", "Cancel")) + "</button>" +
        "</div>";
      composerEl.querySelector("[data-story-photo]").addEventListener("change", function (e) {
        var f = e.target && e.target.files ? e.target.files[0] : null;
        fileToPhoto(f, function (dataUrl) { composerPhoto = dataUrl; });
      });
      composerEl.querySelector("[data-story-spotify]").addEventListener("change", function (e) {
        var raw = e.target ? e.target.value : "";
        var st = composerEl.querySelector("[data-story-spotify-status]");
        if (!raw.trim()) { composerExcerpt = null; if (st) st.hidden = true; return; }
        var ex = parseSpotifyExcerpt(raw);
        if (!ex) {
          composerExcerpt = null;
          if (st) { st.textContent = t("Lien Spotify invalide : collez le lien d'une chanson Spotify.", "Invalid Spotify link: paste a Spotify song link."); st.hidden = false; }
          return;
        }
        composerExcerpt = { type: "spotify-excerpt", src: "https://open.spotify.com/track/" + ex.id };
        if (st) { st.textContent = t("Extrait Spotify ajouté à la story.", "Spotify excerpt added to the story."); st.hidden = false; }
      });
      composerEl.querySelector("[data-story-publish]").addEventListener("click", publishStory);
      composerEl.querySelector("[data-story-cancel]").addEventListener("click", function () {
        composerEl.hidden = true;
      });
      var row = document.getElementById("stories-row");
      if (row && row.parentNode) row.parentNode.insertBefore(composerEl, row.nextSibling);
      else document.body.appendChild(composerEl);
    }
    composerPhoto = null;
    composerExcerpt = null;
    var ta = composerEl.querySelector("[data-story-text]");
    if (ta) ta.value = "";
    var fi = composerEl.querySelector("[data-story-photo]");
    if (fi) fi.value = "";
    var sp = composerEl.querySelector("[data-story-spotify]");
    if (sp) sp.value = "";
    var sps = composerEl.querySelector("[data-story-spotify-status]");
    if (sps) sps.hidden = true;
    composerEl.hidden = false;
    if (ta) ta.focus();
  }

  function publishStory() {
    if (!composerEl) return;
    var ta = composerEl.querySelector("[data-story-text]");
    var text = ta ? ta.value.trim() : "";
    /* Une story peut n'être qu'un extrait Spotify (texte et photo
       facultatifs). */
    if (!text && !composerPhoto && !composerExcerpt) return;
    var list = load();
    var story = { id: "story-" + Date.now(), authorHandle: "vous", badge: "white",
      text: text, createdAt: Date.now(), likes: 0, reposts: 0, replies: [] };
    if (composerPhoto) story.media = { type: "image", src: composerPhoto };
    if (composerExcerpt) story.spotifyExcerpt = composerExcerpt;
    list.unshift(story);
    if (!save(list)) return;
    composerEl.hidden = true;
    renderRow();
    var ranked = rankStories(load());
    var at = -1;
    ranked.forEach(function (s, i) { if (s.id === story.id) at = i; });
    if (at !== -1) openViewer(ranked, at);
  }

  function init() {
    var row = document.getElementById("stories-row");
    if (!row) return;
    var add = row.querySelector(".story-add");
    if (add) add.addEventListener("click", openComposer);
    renderRow();
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { load: load, save: save, rankStories: rankStories, KEY: KEY,
      parseSpotifyExcerpt: parseSpotifyExcerpt, parseSpotifyExcerptLocal: parseSpotifyExcerptLocal,
      storyViewMs: storyViewMs, VIEW_MS: VIEW_MS };
  }
  if (typeof window !== "undefined") {
    window.XchanGeStories = { load: load, save: save, rankStories: rankStories, openViewer: openViewer,
      parseSpotifyExcerpt: parseSpotifyExcerpt, storyViewMs: storyViewMs };
  }
})();
