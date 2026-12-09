/* Fame Software — petit JS statique (groupe A)
   Bascule FR/EN, menu mobile, annee courante.
   Aucun appel reseau, aucune donnee simulee, aucune IA en direct. */
(function () {
  "use strict";

  // Annee courante dans le pied de page
  var yearEls = document.querySelectorAll("[data-year]");
  var year = new Date().getFullYear();
  yearEls.forEach(function (el) { el.textContent = String(year); });

  // Menu mobile
  var toggle = document.querySelector("[data-nav-toggle]");
  var nav = document.querySelector("[data-main-nav]");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Bascule FR / EN : change html lang + les textes avec data-fr / data-en
  var buttons = document.querySelectorAll("[data-lang-toggle]");
  function applyLang(lang) {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-fr]").forEach(function (el) {
      var text = el.getAttribute(lang === "en" ? "data-en" : "data-fr");
      if (text) el.textContent = text;
    });
    buttons.forEach(function (btn) {
      btn.textContent = lang === "en" ? "FR" : "EN";
      btn.setAttribute("aria-label", lang === "en" ? "Passer au francais" : "Switch to English");
    });
    try { localStorage.setItem("fame-lang", lang); } catch (e) { /* stockage indisponible : on ignore */ }
    // Le contenu généré par JS (badges, listes vérifiées, fil) se re-rend
    // dans la nouvelle langue en écoutant cet événement.
    try {
      document.dispatchEvent(new CustomEvent("fame-lang-changed", { detail: { lang: lang } }));
    } catch (e) { /* CustomEvent indisponible : on ignore */ }
  }
  // Exposé pour les autres modules (détection automatique de la langue).
  if (typeof window !== "undefined") {
    window.FameLang = {
      apply: applyLang,
      current: function () { return document.documentElement.lang === "en" ? "en" : "fr"; }
    };
  }
  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyLang(document.documentElement.lang === "en" ? "fr" : "en");
    });
  });
  var saved = null;
  try { saved = localStorage.getItem("fame-lang"); } catch (e) { saved = null; }
  if (saved === "en" || saved === "fr") {
    applyLang(saved);
  } else {
    // Détection automatique : première visite, la langue du navigateur décide
    // (anglais -> EN, toute autre langue -> FR, langue par défaut du site).
    var navLang = "";
    try { navLang = (navigator.language || navigator.userLanguage || "").toLowerCase(); } catch (e) { navLang = ""; }
    applyLang(navLang.indexOf("en") === 0 ? "en" : "fr");
  }
})();

/* XchanGe — démo locale seulement : aucune donnée envoyée, tout reste dans ce navigateur. */
(function () {
  "use strict";
  var feed = document.getElementById("feed");
  /* Fil que-posts (8 déc. 2026) : le compositeur a été retiré de fil.html —
     la publication passe par le bouton Publier (xchange-publier.js). Le fil
     ne dépend plus du compositeur : il s'affiche même sans lui. */
  var composer = document.getElementById("composer");
  if (!feed) return;
  var textarea = composer ? document.getElementById("composer-text") : null;
  var count = composer ? document.getElementById("char-count") : null;
  var KEY = "xchange-local-posts-v1";
  var posts = [];
  /* Stockage IndexedDB (8 déc. 2026, Steve : xchange-indexeddb.js) :
     le fil lit le cache synchrone du module quand il est chargé, sinon
     localStorage comme avant. Les écritures passent par save(), qui
     persiste en IndexedDB (repli localStorage dans le module). */
  function dbPosts() {
    try {
      if (typeof window !== "undefined" && window.XchanGeDB) return window.XchanGeDB.posts();
    } catch (e) {}
    return null;
  }
  function loadPostsIntoMemory() {
    var fromDb = dbPosts();
    if (fromDb) { posts = fromDb; return; }
    try { posts = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { posts = []; }
  }
  loadPostsIntoMemory();
  /* Vues (8 déc. 2026, Steve) : posts déjà comptés dans cette lecture
     (un chargement de la page) — un post compte 1 vue par lecture,
     jamais plus, même après vote, republication ou modification. */
  var __viewedInLoad = {};
  var __viewsAdded = false;
  /* 2e visite : les données ne vivent plus qu'en IndexedDB — le cache
     est complété quand le module est prêt, on re-rend alors le fil. */
  try {
    if (typeof document !== "undefined" && document.addEventListener) {
      document.addEventListener("xchange-db-ready", function () {
        var fresh = dbPosts();
        if (fresh && (fresh.length !== posts.length || JSON.stringify(fresh) !== JSON.stringify(posts))) {
          posts = fresh;
          shownCount = PAGE_SIZE;
          render(currentFilter);
        }
      });
    }
  } catch (e) {}

  function save() {
    if (typeof window !== "undefined" && window.XchanGeDB) {
      try { window.XchanGeDB.savePosts(posts); return; } catch (e) {}
    }
    try { localStorage.setItem(KEY, JSON.stringify(posts)); } catch (e) {}
  }

  /* Version unique d'un post modifié (8 déc. 2026, Steve : seule la
     version modifiée doit apparaître, nulle part l'ancienne — ni sur
     le fil, ni sur le profil). Chaque post a un id stable ; les
     republications et les citations pures sont liées à leur source
     (repostOf / quoteOf) et suivent toujours sa version courante :
     modifier la source met à jour toutes ses copies, dans le stockage
     comme à l'affichage. */
  var __postSeq = 0;
  function newPostId() {
    __postSeq += 1;
    return "p" + Date.now().toString(36) + __postSeq.toString(36) +
      Math.floor(Math.random() * 1296).toString(36);
  }
  function ensurePostIds(list) {
    var changed = false;
    list.forEach(function (p) {
      if (p && !p.id) { p.id = newPostId(); changed = true; }
    });
    return changed;
  }
  /* Statistiques du post (8 déc. 2026, Steve) : nombres de J'aime /
     Je n'aime pas / Triste / Fâché / Republier, affichés sous la barre
     rouge de chaque post. Local seulement : les compteurs comptent les
     interactions enregistrées dans ce navigateur (un seul vote par post
     et par navigateur, un seul choix à la fois ; une republication
     compte 1 pour la source). */
  function emptyCounts() { return { like: 0, dislike: 0, sad: 0, angry: 0, repost: 0, views: 0 }; }
  function ensurePostCounts(list) {
    var changed = false;
    list.forEach(function (p) {
      if (!p) return;
      if (!p.counts || typeof p.counts !== "object") {
        p.counts = emptyCounts();
        /* Ancien post : on compte le vote déjà enregistré, rien d'autre. */
        if (p.vote && p.counts.hasOwnProperty(p.vote)) p.counts[p.vote] = 1;
        else if (p.liked) p.counts.like = 1;
        changed = true;
      } else {
        ["like", "dislike", "sad", "angry", "repost", "views"].forEach(function (k) {
          if (typeof p.counts[k] !== "number" || p.counts[k] < 0) { p.counts[k] = 0; changed = true; }
        });
      }
    });
    return changed;
  }
  function countNum(v) { var x = parseInt(v, 10); return (isNaN(x) || x < 0) ? 0 : x; }
  /* Reconstruit une citation pure depuis le texte courant de sa source,
     en gardant la signature (« — auteur ») telle qu'elle a été créée. */
  function rebuildQuoteText(oldQuote, newSourceText) {
    var m = /^« ([\s\S]*) » — ([\s\S]*)$/.exec(oldQuote || "");
    var by = m ? m[2] : "";
    return by ? "« " + (newSourceText || "") + " » — " + by
      : "« " + (newSourceText || "") + " »";
  }
  function syncLinkedCopies(list) {
    var byId = {};
    list.forEach(function (p) { if (p && p.id) byId[p.id] = p; });
    var changed = false;
    list.forEach(function (q) {
      if (!q) return;
      var src = (q.repostOf && byId[q.repostOf]) ||
        (q.quoteOf && byId[q.quoteOf]) || null;
      if (!src) return;
      if (q.repostOf) {
        if (q.text !== src.text) { q.text = src.text; changed = true; }
        var qm = JSON.stringify(Array.isArray(q.media) ? q.media : []);
        var sm = JSON.stringify(Array.isArray(src.media) ? src.media : []);
        if (qm !== sm) { q.media = (src.media || []).slice(); changed = true; }
      } else if (q.quoteOf) {
        /* Citation : on ne remplace que le préfixe cité, le texte que
           l'utilisateur a ajouté après est conservé tel quel. */
        var newQt = q.quoteBy ? "« " + (src.text || "") + " » — " + q.quoteBy
          : rebuildQuoteText(q.text, src.text);
        if (q.quotePrefix && q.text.indexOf(q.quotePrefix) === 0) {
          var nt = newQt + q.text.slice(q.quotePrefix.length);
          if (nt !== q.text) { q.text = nt; changed = true; }
          if (q.quotePrefix !== newQt) { q.quotePrefix = newQt; changed = true; }
        } else if (!q.quotePrefix) {
          if (q.text !== newQt) { q.text = newQt; changed = true; }
        }
      }
    });
    return changed;
  }
  /* Migration des posts déjà stockés : id stable + compteurs + copies remises à jour. */
  var __migrated = ensurePostIds(posts);
  __migrated = ensurePostCounts(posts) || __migrated;
  __migrated = syncLinkedCopies(posts) || __migrated;
  if (__migrated) save();
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function t(lang) { return document.documentElement.lang === "en" ? lang.en : lang.fr; }

  /* Photo + nom + identifiant de l'auteur en haut de chaque post
     (8 déc. 2026, Steve) : la photo de profil de l'auteur s'affiche
     à côté de son nom et de son identifiant, en haut du post — avant
     le texte. Résolu à l'affichage depuis le profil enregistré dans
     ce navigateur, donc changer sa photo met à jour tous ses posts.
     Repli : initiale dans un cercle quand l'auteur n'a pas de photo
     (autre identifiant, profil non enregistré ici). Un post peut
     aussi porter authorPhoto / authorName (données serveur à venir) :
     ces champs priment. */
  function readStoredProfile(key) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return (parsed && typeof parsed === "object") ? parsed : null;
    } catch (e) { return null; }
  }
  /* Page de profil d'un identifiant (8 déc. 2026, Steve : photo de
     profil cliquable partout sur XchanGe) : mêmes règles que
     XchanGeProfileEdit.profilePageUrl (canonique, dans
     xchange-profile-edit.js) — recopiées ici car le fil se rend sans
     ce module dans les tests ; la version canonique prime quand elle
     est chargée. */
  function ownHandle() {
    try {
      if (typeof localStorage === "undefined") return "";
      var raw = localStorage.getItem("xchange-my-profile-v1");
      if (!raw) return "";
      var p = JSON.parse(raw);
      return (p && p.handle) ? String(p.handle).replace(/^@/, "").toLowerCase() : "";
    } catch (e) { return ""; }
  }
  function profilePageUrl(handle) {
    if (typeof window !== "undefined" && window.XchanGeProfileEdit &&
        typeof window.XchanGeProfileEdit.profilePageUrl === "function") {
      try { return window.XchanGeProfileEdit.profilePageUrl(handle); } catch (e) {}
    }
    var h = String(handle == null ? "" : handle).replace(/^@/, "").trim().toLowerCase();
    if (h === "stevefame" || h === "stevepronovost") return "profils.html#creator-profile";
    if (!h || h === "vous" || h === "you" || h === ownHandle()) return "profils.html#my-profile-card";
    return "profils.html";
  }
  function authorInfo(p) {
    var handle = String((p && p.authorHandle) || "vous").replace(/^@/, "");
    var key = handle.toLowerCase();
    var name = (p && p.authorName) ? String(p.authorName) : "";
    var displayHandle = "";
    var photo = (p && p.authorPhoto) ? String(p.authorPhoto) : "";
    if (key === "vous" || key === "") {
      var mine = readStoredProfile("xchange-my-profile-v1");
      if (mine) {
        if (!name && mine.name) name = String(mine.name);
        if (!photo && mine.photo) photo = String(mine.photo);
        if (mine.handle) displayHandle = "@" + String(mine.handle).replace(/^@/, "");
      }
      if (!name) name = t({ fr: "vous", en: "you" });
    } else if (key === "stevefame") {
      var creator = readStoredProfile("xchange-creator-profile-v1");
      if (creator) {
        if (!name && creator.name) name = String(creator.name);
        if (!photo && creator.photo) photo = String(creator.photo);
        if (creator.handle) displayHandle = "@" + String(creator.handle).replace(/^@/, "");
      }
      if (!name) name = "Steve Fame";
      if (!displayHandle) displayHandle = "@SteveFame";
      if (!photo) photo = "assets/img/stevefame-profile.jpg";
    } else {
      /* Switch (8 déc. 2026) : une identité liée affiche son nom et
         sa photo enregistrés, comme le profil principal. */
      var linked = (typeof window !== "undefined" && window.XchanGeSwitch &&
        typeof window.XchanGeSwitch.getIdentity === "function")
        ? window.XchanGeSwitch.getIdentity(handle) : null;
      if (linked) {
        if (!name && linked.name) name = linked.name;
        if (!photo && linked.photo) photo = linked.photo;
        displayHandle = linked.display || ("@" + handle);
      } else {
        if (!name) {
          name = (window.XchanGeBadges && typeof window.XchanGeBadges.displayHandle === "function")
            ? window.XchanGeBadges.displayHandle(handle) : "@" + handle;
        }
        displayHandle = "@" + handle;
      }
    }
    var initial = (name || "?").replace(/^@/, "").charAt(0).toUpperCase() || "?";
    return { name: name, handle: displayHandle, photo: photo, initial: initial };
  }
  /* Pastille du badge après l'identifiant seulement (8 déc. 2026,
     Steve, capture 6692_41_arjd.jpg) : jamais après le nom. Le
     badge Standard (blanc) n'a pas de pastille dans l'en-tête, comme
     sous le texte (bouton •••). Sans badge dans le post, le badge de
     l'identifiant est relu dans badges.js quand il est chargé. */
  function bylineBadgePill(p, a) {
    var badge = (p && p.badge) || "";
    if ((!badge || badge === "white") && a && a.handle &&
        typeof window !== "undefined" && window.XchanGeBadges &&
        typeof window.XchanGeBadges.getBadgeForHandle === "function") {
      try { badge = window.XchanGeBadges.getBadgeForHandle(a.handle) || ""; } catch (e) { badge = ""; }
    }
    if (!badge || badge === "white") return "";
    var pill = "";
    if (typeof window !== "undefined" && window.XchanGeBadges &&
        typeof window.XchanGeBadges.badgeHTML === "function") {
      try { pill = window.XchanGeBadges.badgeHTML(badge); } catch (e) { pill = ""; }
    }
    if (!pill) {
      var label = { diamond: t({ fr: "Diamant", en: "Diamond" }), gold: t({ fr: "Or", en: "Gold" }), silver: t({ fr: "Argent", en: "Silver" }), blue: t({ fr: "Bleu", en: "Blue" }), green: t({ fr: "Vert", en: "Green" }), white: t({ fr: "Standard", en: "Standard" }) }[badge] || badge;
      pill = "<span class='badge badge-" + esc(badge) + "'><span class='badge-xg'>XG</span><span class='badge-label'>" + esc(label) + "</span></span>";
    }
    return pill;
  }
  function bylineHtml(p) {
    var a = authorInfo(p);
    /* Photo cliquable (8 déc. 2026, Steve) : un clic sur la photo de
       profil de l'auteur ouvre sa page (lien réel, pas un bouton). */
    var url = profilePageUrl(a.handle || (p && p.authorHandle) || "");
    var label = (t({ fr: "Voir le profil de ", en: "View the profile of " }) + a.name)
      .replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/"/g, "&quot;");
    var photoHtml = a.photo
      ? "<img class='post-byline-photo' src='" + esc(a.photo) + "' alt=''>"
      : "<span class='post-byline-photo post-byline-photo-fallback' aria-hidden='true'>" + esc(a.initial) + "</span>";
    photoHtml = "<a class='post-byline-photo-link' href='" + esc(url) + "' aria-label='" + label + "'>" + photoHtml + "</a>";
    return "<div class='post-byline'>" + photoHtml +
      "<span class='post-byline-names'><span class='post-byline-name'>" + esc(a.name) + "</span>" +
      (a.handle ? "<span class='post-byline-handle'>" + esc(a.handle) + bylineBadgePill(p, a) + "</span>" : "") + "</span></div>";
  }

  /* Algorithme du fil par badge (assets/js/xchange-feed-algorithm.js v1.0.0) :
     les publications locales sont celles de l'utilisateur de ce navigateur
     (auteur « vous ») : elles restent toujours visibles pour lui, et le
     fil est classé par l'algorithme quand il est chargé, sinon par date. */
  var Algo = (typeof window !== "undefined") ? window.XchanGeFeedAlgorithm : null;
  var VIEWER = { handle: "vous", following: [] };
  /* Âge du lecteur pour le classement d'âge des posts (8 déc. 2026,
     Steve) : lu dans son propre profil (date de naissance, déjà
     enregistrée au profil — aucune nouvelle donnée). Inconnu sans
     date de naissance : seuls les posts « Tous âges » s'affichent.
     Préférence d'âge (section « Âges du fil » du menu) : les
     catégories que le lecteur veut voir — elle ne fait que
     restreindre, jamais élargir au-delà de son âge. */
  function ownBirthdate() {
    try {
      var raw = localStorage.getItem("xchange-my-profile-v1");
      if (!raw) return "";
      var p = JSON.parse(raw);
      return (p && p.birthdate) ? String(p.birthdate) : "";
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
  function refreshViewerAge() {
    VIEWER.birthdate = ownBirthdate();
    VIEWER.ageRatings = ownAgeFilter();
    if (Algo && typeof Algo.viewerAge === "function") {
      try { VIEWER.age = Algo.viewerAge(VIEWER, Date.now()); } catch (e) {}
    }
  }
  /* Classement d'âge d'un post (auteur) — normalisé par l'algorithme
     quand il est chargé, sinon « Tous âges » par défaut. */
  function postAgeRating(p) {
    var raw = (p && (p.ageRating || p.age_rating || p.ageClass)) || "all";
    if (Algo && typeof Algo.normalizeAgeRating === "function") {
      try { return Algo.normalizeAgeRating(raw); } catch (e) { return "all"; }
    }
    return (["all", "8+", "13+", "16+", "18+"].indexOf(String(raw)) !== -1) ? String(raw) : "all";
  }
  /* Classement EFFECTIF (auteur, ou pluralité des contestations). */
  function effectiveAgeRating(p) {
    if (Algo && typeof Algo.effectiveAgeRating === "function") {
      try { return Algo.effectiveAgeRating(p); } catch (e) {}
    }
    return postAgeRating(p);
  }
  function ageRatingLabel(rating, langEn) {
    if (Algo && typeof Algo.ageRatingLabel === "function") {
      try { return Algo.ageRatingLabel(rating, langEn); } catch (e) {}
    }
    if (String(rating) === "all") return langEn ? "All ages" : "Tous âges";
    return String(rating);
  }
  /* Pastille du classement d'âge (8 déc. 2026, Steve) : CHAQUE post
     du fil affiche son classement — 18+, 16+, 13+, 8+ ou Tous âges.
     Quand les utilisateurs ont contesté le classement, la pastille
     montre le classement effectif et le titre l'indique. */
  function ageRatingPill(p) {
    var rating = effectiveAgeRating(p);
    var author = postAgeRating(p);
    var langEn = document.documentElement.lang === "en";
    var label = ageRatingLabel(rating, langEn);
    var title = t({ fr: "Classement d'âge : ", en: "Age rating: " }) + label;
    if (rating !== author) {
      title += t({ fr: " (contesté par les utilisateurs — l'auteur avait choisi ", en: " (contested by users — the author chose " }) +
        ageRatingLabel(author, langEn) + ")";
    }
    return "<span class='post-age-rating' title='" + esc(title) + "'>" + esc(label) + "</span>";
  }
  /* Ligne de contestation du classement (8 déc. 2026, Steve) : dans
     le menu •••, l'utilisateur propose un autre classement ; le
     classement du post est modifié automatiquement selon la pluralité
     des contestations (algorithme v1.4.2 : le plus voté gagne). */
  function contestRowHtml(p) {
    var counts = {};
    if (Algo && typeof Algo.ageContestCounts === "function") {
      try { counts = Algo.ageContestCounts(p); } catch (e) { counts = {}; }
    } else if (p && p.ageContests) {
      counts = p.ageContests;
    }
    var langEn = document.documentElement.lang === "en";
    var tallies = ["all", "8+", "13+", "16+", "18+"].map(function (k) {
      var n = Number(counts[k]) || 0;
      return n > 0 ? ageRatingLabel(k, langEn) + " (" + n + ")" : "";
    }).filter(Boolean).join(" · ");
    var label = t({ fr: "Proposer un autre classement :", en: "Suggest another age rating:" }) +
      (tallies ? " " + tallies : "");
    var buttons = ["all", "8+", "13+", "16+", "18+"].map(function (k) {
      return "<button type='button' data-contest-rating='" + k + "'>" + esc(ageRatingLabel(k, langEn)) + "</button>";
    }).join("");
    return "<div class='post-contest' hidden><p class='post-contest-label'>" + esc(label) + "</p>" +
      "<div class='post-contest-buttons'>" + buttons + "</div></div>";
  }
  /* Enregistre un vote de contestation (algorithme si chargé, sinon
     comptage local avec la même règle de pluralité). */
  function recordContest(p, rating) {
    if (Algo && typeof Algo.recordAgeContest === "function") {
      try { return Algo.recordAgeContest(p, rating, p.ageContestVote || ""); } catch (e) {}
    }
    if (!p.ageContests || typeof p.ageContests !== "object") p.ageContests = {};
    var prev = p.ageContestVote || "";
    if (prev && prev !== rating) {
      var had = Number(p.ageContests[prev]) || 0;
      if (had > 1) p.ageContests[prev] = had - 1;
      else delete p.ageContests[prev];
    }
    if (!prev || prev !== rating) p.ageContests[rating] = (Number(p.ageContests[rating]) || 0) + 1;
    return { ok: true };
  }
  var currentTab = "pour-vous";
  function algoPost(p) {
    return { id: p.id || p.text, authorHandle: p.authorHandle || "vous",
      badge: p.badge || "white", text: p.text, createdAt: p.createdAt || p.date,
      ageRating: postAgeRating(p),
      ageContests: p.ageContests || undefined, ageContestVote: p.ageContestVote || undefined,
      likes: p.liked ? 1 : 0, reposts: p.reposted ? 1 : 0, replies: p.replies || [] };
  }
  function rankShown(shown) {
    /* Défilement infini par blocs de 25 (Steve, 8 déc. 2026) : le
       premier bloc est les 25 posts les plus récents, classés par
       l'algorithme des badges ; le scroll charge ensuite les 25
       suivants plus anciens, ainsi de suite. rankFeed renvoie le
       pool classé par blocs ; l'affichage découpe par shownCount. */
    if (!Algo) return shown;
    try {
      refreshViewerAge();
      var ranked = Algo.rankFeed(shown.map(algoPost), VIEWER, currentTab, Date.now());
      var byText = {};
      ranked.forEach(function (rp) { byText[rp.text] = rp; });
      return shown.filter(function (p) { return byText[p.text]; })
        .sort(function (a, b) { return ranked.indexOf(byText[a.text]) - ranked.indexOf(byText[b.text]); });
    } catch (e) { return shown; }
  }


  /* Publication illimitée (8 déc. 2026) : le texte du post s'affiche
     en gros en haut du post (CSS .post-text), suivi de ses photos /
     vidéos jointes. Les médias viennent de window.XchanGePendingMedia
     (module xchange-publier.js) ; rien n'est envoyé à un serveur. */
  /* Lecteurs embarqués YouTube + Spotify (8 déc. 2026, Steve) :
     un lien YouTube ou Spotify collé dans le texte devient un lecteur
     dans le post (module xchange-embeds.js) ; les entrées média de
     type "youtube" / "spotify" sont rendues pareil. Sans le module,
     ces entrées restent des liens cliquables — rien n'est perdu. */
  function embedsApi() {
    return (typeof window !== "undefined") ? window.XchanGeEmbeds : null;
  }
  function postTextHtml(p) {
    var E = embedsApi();
    if (E && typeof E.renderPostText === "function") {
      try { return "<p class='post-text'>" + E.renderPostText(p.text) + "</p>"; } catch (e) {}
    }
    return "<p class='post-text'>" + esc(p.text) + "</p>";
  }
  function mediaHtml(p) {
    var E = embedsApi();
    var media = Array.isArray(p.media) ? p.media : [];
    /* Post audio (8 déc. 2026, Steve) : jamais de vidéo sur le même
       post qu'un audio — un post déjà sauvé avec les deux n'affiche
       que l'audio (l'audio gagne), la vidéo est retirée à l'affichage. */
    /* Extrait Spotify (8 déc. 2026, Steve) : un extrait est de la
       musique — il compte comme un audio : jamais de vidéo sur le
       même post qu'un extrait, comme pour un post audio. */
    if (media.some(function (m) { var ty = m && String(m.type || "").toLowerCase(); return ty === "audio" || ty === "spotify-excerpt"; })) {
      media = media.filter(function (m) { return !(m && String(m.type || "").toLowerCase() === "video"); });
    }
    var imgs = media.map(function (m) {
      if (!m || !m.src) return "";
      var mt = String(m.type || "").toLowerCase();
      if (mt === "youtube" || mt === "spotify" || mt === "spotify-excerpt") {
        if (E) return ""; /* rendu par les embeds ci-dessous */
        return "<p class='post-link-wrap'><a class='post-link' href='" + esc(m.src) + "' target='_blank' rel='noopener noreferrer'>" + esc(m.src) + "</a></p>";
      }
      if (mt === "video") return "<video class='post-media-video' src='" + esc(m.src) + "' controls preload='metadata'></video>";
      if (mt === "audio") return "<audio class='post-media-audio' src='" + esc(m.src) + "' controls preload='metadata'></audio>";
      return "<img class='post-media-img' src='" + esc(m.src) + "' alt=''>";
    }).join("");
    var embeds = "";
    if (E && typeof E.embedsHtmlForPost === "function") {
      try { embeds = E.embedsHtmlForPost(p); } catch (e) { embeds = ""; }
    }
    /* Aperçus de liens (8 déc. 2026, Steve) : chaque lien du post
       (hors YouTube / Spotify) affiche une carte d'aperçu — image,
       titre, contenu — et s'ouvre dans XchanGe quand c'est possible. */
    var previews = "";
    var LP = (typeof window !== "undefined") ? window.XchanGeLinkPreviews : null;
    if (LP && typeof LP.previewsHtmlForPost === "function") {
      try { previews = LP.previewsHtmlForPost(p); } catch (e) { previews = ""; }
    }
    if (!imgs && !embeds && !previews) return "";
    return (imgs ? "<div class='post-media'>" + imgs + "</div>" : "") + embeds + previews;
  }
  /* Statistiques du post (8 déc. 2026, Steve) : affichées sous la
     barre rouge — J'aime, Je n'aime pas, Triste, Fâché, Republier. */
  function postStatsHtml(p) {
    var c = (p && p.counts) || emptyCounts();
    return "<p class='post-stats' aria-label='" + esc(t({ fr: "Statistiques du post", en: "Post statistics" })) + "'>" +
      "<span class='post-stat' data-stat='like'>👍 <b>" + countNum(c.like) + "</b></span>" +
      "<span class='post-stat' data-stat='dislike'>👎 <b>" + countNum(c.dislike) + "</b></span>" +
      "<span class='post-stat' data-stat='sad'>😢 <b>" + countNum(c.sad) + "</b></span>" +
      "<span class='post-stat' data-stat='angry'>😡 <b>" + countNum(c.angry) + "</b></span>" +
      "<span class='post-stat' data-stat='repost'>" + esc(t({ fr: "Republier", en: "Repost" })) + " <b>" + countNum(c.repost) + "</b></span>" +
      "<span class='post-stat' data-stat='views'>👁 " + esc(t({ fr: "Vues", en: "Views" })) + " <b>" + countNum(c.views) + "</b></span></p>";
  }
  /* Défilement infini par blocs de 25 (8 déc. 2026, règle de Steve) :
     le premier bloc affiché est les 25 posts les plus récents,
     classés par l'algorithme des badges ; quand on scroll down, le
     bloc suivant charge les 25 suivants plus anciens, puis les 25
     suivants, ainsi de suite. Chaque post n'apparaît qu'une seule
     fois par lecture (une lecture = un chargement de la page) : quand
     le pool local (ce navigateur, sans serveur) est épuisé, le fil
     s'arrête — note « Vous avez tout vu » — et ne montre plus rien.
     Aucun post inventé, aucun doublon, aucune régénération. */
  var PAGE_SIZE = 25;
  var shownCount = PAGE_SIZE;
  var feedObserver = null;
  function displayPosts(ranked) {
    /* Les premiers shownCount posts du pool classé, dans l'ordre : un
       post ne peut pas réapparaître dans la même lecture. */
    return ranked.slice(0, shownCount);
  }
  function loadMore() {
    /* Fin du fil atteinte : plus rien à charger (aucun doublon). */
    if (shownCount >= lastShownTotal) return false;
    shownCount += PAGE_SIZE;
    render(currentFilter);
    return true;
  }
  var lastShownTotal = 0; /* nombre de posts du dernier rendu (pour loadMore) */
  function stopSentinel() {
    if (feedObserver) { try { feedObserver.disconnect(); } catch (e) {} feedObserver = null; }
  }
  function observeSentinel(sentinel) {
    if (feedObserver) { try { feedObserver.disconnect(); } catch (e) {} feedObserver = null; }
    if (typeof window === "undefined") return;
    if (typeof window.IntersectionObserver !== "undefined") {
      feedObserver = new window.IntersectionObserver(function (entries) {
        if (entries && entries[0] && entries[0].isIntersecting) loadMore();
      }, { rootMargin: "200px" });
      feedObserver.observe(sentinel);
      return;
    }
    /* Repli sans IntersectionObserver : défilement de la fenêtre. */
    if (window.addEventListener && !window.__xchangeFeedScroll) {
      window.__xchangeFeedScroll = true;
      window.addEventListener("scroll", function () {
        var s2 = document.querySelector(".feed-sentinel");
        if (!s2 || typeof s2.getBoundingClientRect !== "function") return;
        if (s2.getBoundingClientRect().top < (window.innerHeight || 800) + 200) loadMore();
      }, { passive: true });
    }
  }
  function render(filter) {
    feed.innerHTML = "";
    var shown = posts.filter(function (p) { return !filter || p.text.toLowerCase().indexOf(filter.toLowerCase()) !== -1; });
    shown = rankShown(shown);
    lastShownTotal = shown.length; /* pour loadMore, même quand le filtre ne donne rien */
    if (!shown.length) {
      var empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = t({ fr: "Aucune publication pour l'instant. Appuyez sur Publier pour écrire la première.", en: "No posts yet. Tap Post to write the first one." });
      feed.appendChild(empty);
      return;
    }
    var visible = displayPosts(shown);
    var adSlot = 0;
    visible.forEach(function (p, i) {
      /* Vues : +1 la première fois que le post s'affiche dans cette
         lecture ; les réaffichages ne comptent pas. */
      if (p && p.id && !__viewedInLoad[p.id]) {
        __viewedInLoad[p.id] = true;
        ensurePostCounts([p]);
        p.counts.views = (p.counts.views || 0) + 1;
        __viewsAdded = true;
      }
      var art = document.createElement("article");
      art.className = "post";
      var why = "";
      if (Algo) {
        try { why = "<p class='post-algo-note'>" + esc(Algo.explainPost(algoPost(p), VIEWER, currentTab, Date.now()).text) + "</p>"; } catch (e) {}
      }
      // Traduction automatique du post : l'original reste toujours affiché,
      // la traduction s'ajoute en dessous, en option, sans jamais remplacer
      // l'original (règle de Steve).
      var tr = window.XchanGeAutoTranslate;
      var target = tr && typeof tr.targetLang === "function" ? tr.targetLang() : (document.documentElement.lang === "en" ? "fr" : "en");
      var trBtnLabel = t({ fr: "Traduire", en: "Translate" }) + " (" + (target === "en" ? "EN" : "FR") + ")";
      var badge = p.badge || "white";
      var vote = p.vote || (p.liked ? "like" : null);
      /* Barre rouge des options v4.0.0 (8 déc. 2026, modèle de Steve) :
         une seule ligne, rouge, en bas de l'image — ou du texte s'il
         n'y a aucune image ni vidéo (CSS .post-actions-bar). Un symbole
         par option, tous les boutons de la même taille (44 px de haut,
         largeur égale) : J'aime / Je n'aime pas / Triste / Fâché,
         puis un bouton texte « Republier » à la fin de la barre
         (8 déc. 2026, Steve : le bouton Citer est retiré de la barre).
         Traduction : bouton texte rouge sous la barre,
         à droite (CSS .post-translate-link). Pas de bouton Commenter,
         pas de Copier / Partager. Modifier reste dans le menu du badge
         (Modifier / Effacer / Republier). Les libellés passent en
         aria-label / title — l'écran ne montre que le symbole, sauf
         Republier qui est écrit en toutes lettres. */
      var barHtml =
        "<div class='post-actions-bar' role='group' aria-label='" + esc(t({ fr: "Actions du post", en: "Post actions" })) + "'>" +
        "<button type='button' class='post-action-btn" + (vote === "like" ? " on" : "") + "' data-vote='like' aria-label='" + esc(t({ fr: "J'aime", en: "Like" })) + "' title='" + esc(t({ fr: "J'aime", en: "Like" })) + "'>👍</button>" +
        "<button type='button' class='post-action-btn" + (vote === "dislike" ? " on" : "") + "' data-vote='dislike' aria-label='" + esc(t({ fr: "Je n'aime pas", en: "Dislike" })) + "' title='" + esc(t({ fr: "Je n'aime pas", en: "Dislike" })) + "'>👎</button>" +
        "<button type='button' class='post-action-btn" + (vote === "sad" ? " on" : "") + "' data-vote='sad' aria-label='" + esc(t({ fr: "Triste", en: "Sad" })) + "' title='" + esc(t({ fr: "Triste", en: "Sad" })) + "'>😢</button>" +
        "<button type='button' class='post-action-btn" + (vote === "angry" ? " on" : "") + "' data-vote='angry' aria-label='" + esc(t({ fr: "Fâché", en: "Angry" })) + "' title='" + esc(t({ fr: "Fâché", en: "Angry" })) + "'>😡</button>" +
        "<button type='button' class='post-action-btn post-action-repost' data-act='repost' aria-label='" + esc(t({ fr: "Republier", en: "Repost" })) + "' title='" + esc(t({ fr: "Republier", en: "Repost" })) + "'>" + esc(t({ fr: "Republier", en: "Repost" })) + "</button></div>" + postStatsHtml(p) +
        "<button type='button' class='post-translate-link' data-act='translate' aria-label='" + esc(trBtnLabel) + "' title='" + esc(trBtnLabel) + "'>" + esc(trBtnLabel) + "</button>";
      /* Bouton du badge sous le texte (8 déc. 2026) : la pastille du
         badge de l'auteur ouvre Modifier / Effacer / Republier.
         L'icône XG en haut à droite du post est retirée.
         Pastille Standard (8 déc. 2026, Steve) : la pastille « Standard »
         devient un bouton ••• en haut à droite du post — les autres
         badges gardent leur pastille sous le texte. */
      var badgeLabel = { diamond: t({ fr: "Diamant", en: "Diamond" }), gold: t({ fr: "Or", en: "Gold" }), silver: t({ fr: "Argent", en: "Silver" }), blue: t({ fr: "Bleu", en: "Blue" }), green: t({ fr: "Vert", en: "Green" }), white: t({ fr: "Standard", en: "Standard" }) }[badge] || badge;
      var isStandard = badge === "white";
      var badgePill = "";
      if (!isStandard) {
        if (window.XchanGeBadges && typeof window.XchanGeBadges.badgeHTML === "function") {
          try { badgePill = window.XchanGeBadges.badgeHTML(badge); } catch (e) { badgePill = ""; }
        }
        if (!badgePill) {
          badgePill = "<span class='badge badge-" + esc(badge) + "'><span class='badge-xg'>XG</span><span class='badge-label'>" + esc(badgeLabel) + "</span></span>";
        }
      } else {
        badgePill = "•••";
      }
      var badgeHtml = "<div class='post-badge-wrap" + (isStandard ? " post-badge-standard" : "") + "'><button type='button' class='post-badge-btn' aria-label='" + esc(t({ fr: "Options du post", en: "Post options" })) + "' aria-expanded='false' aria-haspopup='true'>" + badgePill + "</button>" +
        "<div class='post-menu' hidden>" +
        "<button type='button' data-menu-act='edit'>" + esc(t({ fr: "Modifier", en: "Edit" })) + "</button>" +
        "<button type='button' data-menu-act='delete'>" + esc(t({ fr: "Effacer", en: "Delete" })) + "</button>" +
        "<button type='button' data-menu-act='repost'>" + esc(t({ fr: "Republier", en: "Repost" })) + "</button>" +
        "<button type='button' data-menu-act='contest-age'>" + esc(t({ fr: "Contester le classement d'âge", en: "Contest the age rating" })) + "</button>" +
        contestRowHtml(p) + "</div></div>";
      if (isStandard) art.classList.add("post-badge-corner");
      art.innerHTML = "<div class='post-body'>" + bylineHtml(p) + ageRatingPill(p) + (p.text ? postTextHtml(p) : "") + badgeHtml + mediaHtml(p) + barHtml + "<time>" + esc(p.date) + "</time>" + why +
        "<div class='post-translation' hidden></div>" +
        "<div class='replies'>" + p.replies.map(function (r) { return "<p>↳ " + esc(r) + "</p>"; }).join("") + "</div></div>";
      art.querySelectorAll("[data-vote]").forEach(function (b) {
        b.addEventListener("click", function () {
          var v = b.getAttribute("data-vote");
          var old = p.vote || (p.liked ? "like" : null);
          p.vote = (p.vote === v) ? null : v;
          p.liked = p.vote === "like";
          /* Statistiques : l'ancien choix perd 1, le nouveau gagne 1. */
          ensurePostCounts([p]);
          if (old && p.counts[old] > 0) p.counts[old] -= 1;
          if (p.vote) p.counts[p.vote] = (p.counts[p.vote] || 0) + 1;
          save(); render(currentFilter);
        });
      });
      art.querySelector("[data-act='repost']").addEventListener("click", function () {
        /* Statistiques : la source gagne 1 republication. */
        ensurePostCounts([p]);
        p.counts.repost = (p.counts.repost || 0) + 1;
        posts.unshift({ id: newPostId(), repostOf: p.id, text: p.text, date: new Date().toLocaleString(document.documentElement.lang === "en" ? "en-CA" : "fr-CA"), createdAt: Date.now(), authorHandle: p.authorHandle || "vous", badge: p.badge || "white", ageRating: postAgeRating(p), liked: false, reposted: false, replies: [], counts: emptyCounts(), media: Array.isArray(p.media) ? p.media.slice() : [] });
        save(); render(currentFilter);
      });
      art.querySelector("[data-act='translate']").addEventListener("click", function () {
        var box = art.querySelector(".post-translation");
        var btn = art.querySelector("[data-act='translate']");
        if (!box.hidden) { box.hidden = true; box.innerHTML = ""; btn.classList.remove("on"); btn.setAttribute("aria-label", trBtnLabel); btn.setAttribute("title", trBtnLabel); return; }
        var tgt = tr && typeof tr.targetLang === "function" ? tr.targetLang() : (document.documentElement.lang === "en" ? "fr" : "en");
        box.hidden = false;
        box.innerHTML = "<p class='post-translation-note'>" + esc(t({ fr: "Traduction en cours…", en: "Translating…" })) + "</p>";
        if (!tr || typeof tr.translate !== "function") {
          box.innerHTML = "<p class='post-translation-note'>" + esc(t({ fr: "Traduction automatique indisponible pour le moment — le texte original reste affiché.", en: "Automatic translation unavailable right now — the original text stays shown." })) + "</p>";
          return;
        }
        tr.translate(p.text, tgt).then(function (translated) {
          box.innerHTML = "<p class='post-translation-label'>" + esc(t({ fr: "Traduction automatique (", en: "Automatic translation (" })) + (tgt === "en" ? "EN" : "FR") + ") :</p><p class='post-translation-text'>" + esc(translated) + "</p>" +
            "<button type='button' class='post-translation-hide'>" + esc(t({ fr: "Masquer la traduction", en: "Hide translation" })) + "</button>";
          btn.classList.add("on");
          btn.setAttribute("aria-label", t({ fr: "Masquer la traduction", en: "Hide translation" }));
          btn.setAttribute("title", t({ fr: "Masquer la traduction", en: "Hide translation" }));
          box.querySelector(".post-translation-hide").addEventListener("click", function () {
            box.hidden = true; box.innerHTML = ""; btn.classList.remove("on"); btn.setAttribute("aria-label", trBtnLabel); btn.setAttribute("title", trBtnLabel);
          });
        }).catch(function () {
          box.innerHTML = "<p class='post-translation-note'>" + esc(t({ fr: "Traduction automatique indisponible pour le moment — le texte original reste affiché.", en: "Automatic translation unavailable right now — the original text stays shown." })) + "</p>";
        });
      });
      (function () {
        var btn = art.querySelector(".post-badge-btn");
        var menu = art.querySelector(".post-menu");
        if (!btn || !menu) return;
        function closeMenu() { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); }
        btn.addEventListener("click", function (e) {
          e.stopPropagation();
          var open = menu.hidden;
          document.querySelectorAll(".post-menu").forEach(function (m) { m.hidden = true; });
          document.querySelectorAll(".post-badge-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
          menu.hidden = !open;
          btn.setAttribute("aria-expanded", open ? "true" : "false");
        });
        menu.addEventListener("click", function (e) {
          /* Contestation du classement d'âge (8 déc. 2026, Steve) :
             un clic sur une catégorie proposée enregistre le vote et
             re-rend le fil — le classement change automatiquement
             quand une catégorie obtient le plus de votes. */
          var contestRating = e.target && e.target.getAttribute && e.target.getAttribute("data-contest-rating");
          if (contestRating) {
            var res = recordContest(p, contestRating);
            if (res && res.ok) p.ageContestVote = contestRating;
            save(); render(currentFilter);
            return;
          }
          var act = e.target && e.target.getAttribute("data-menu-act");
          if (!act) return;
          if (act === "contest-age") {
            /* On montre la ligne de vote sans fermer le menu. */
            var row = art.querySelector(".post-contest");
            if (row) row.hidden = false;
            return;
          }
          closeMenu();
          if (act === "delete") {
            if (window.confirm(t({ fr: "Effacer ce post ?", en: "Delete this post?" }))) {
              posts = posts.filter(function (x) { return x !== p; });
              save(); render(currentFilter);
            }
          } else if (act === "repost") {
            ensurePostCounts([p]);
            p.counts.repost = (p.counts.repost || 0) + 1;
            posts.unshift({ id: newPostId(), repostOf: p.id, text: p.text, date: new Date().toLocaleString(document.documentElement.lang === "en" ? "en-CA" : "fr-CA"), createdAt: Date.now(), authorHandle: p.authorHandle || "vous", badge: p.badge || "white", ageRating: postAgeRating(p), liked: false, reposted: false, replies: [], counts: emptyCounts(), media: Array.isArray(p.media) ? p.media.slice() : [] });
            save(); render(currentFilter);
          } else if (act === "edit") {
            var textEl = art.querySelector(".post-text");
            if (!textEl) return;
            var ta = document.createElement("textarea");
            ta.className = "post-edit-text";
            ta.value = p.text || "";
            ta.rows = 4;
            textEl.replaceWith(ta);
            var bar = document.createElement("div");
            bar.className = "post-edit-actions";
            bar.innerHTML = "<button type='button' class='btn' data-edit-save>" + esc(t({ fr: "Enregistrer", en: "Save" })) + "</button>" +
              "<button type='button' class='btn btn-ghost' data-edit-cancel>" + esc(t({ fr: "Annuler", en: "Cancel" })) + "</button>";
            ta.after(bar);
            ta.focus();
            bar.querySelector("[data-edit-save]").addEventListener("click", function () {
              if (!ta.value.trim() && !(Array.isArray(p.media) && p.media.length)) return;
              /* Modifier un repost / une citation : la copie devient son
                 propre post (détachée de sa source) avec le nouveau texte. */
              delete p.repostOf; delete p.quoteOf; delete p.quoteBy;
              p.text = ta.value;
              /* Seule la version modifiée doit apparaître : toutes les
                 copies liées à ce post suivent son nouveau texte. */
              syncLinkedCopies(posts);
              save(); render(currentFilter);
            });
            bar.querySelector("[data-edit-cancel]").addEventListener("click", function () { render(currentFilter); });
          }
        });
      })();
      /* Fermer le menu en cliquant ailleurs ou avec Échap (un seul écouteur). */
      if (typeof document !== "undefined" && !document.__xchangeMenuCloser) {
        document.__xchangeMenuCloser = true;
        document.addEventListener("click", function (e) {
          if (!e.target.closest || !e.target.closest(".post-menu, .post-badge-btn")) {
            document.querySelectorAll(".post-menu").forEach(function (m) { m.hidden = true; });
            document.querySelectorAll(".post-badge-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
          }
        });
        document.addEventListener("keydown", function (e) {
          if (e.key === "Escape") {
            document.querySelectorAll(".post-menu").forEach(function (m) { m.hidden = true; });
            document.querySelectorAll(".post-badge-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
          }
        });
      }
      feed.appendChild(art);
      /* Aperçus de liens (8 déc. 2026, Steve) : remplir les cartes
         d'aperçu de ce post (métadonnées du lien, image, contenu). */
      try {
        var LP2 = (typeof window !== "undefined") ? window.XchanGeLinkPreviews : null;
        if (LP2 && typeof LP2.enhanceAll === "function") LP2.enhanceAll(art);
      } catch (e) {}
      /* All in one fil (8 déc. 2026) : une publicité tous les 5 posts,
         dans le même flux que les posts des utilisateurs — un seul fil
         pour tout, pas de section séparée. */
      if ((i + 1) % 5 === 0) {
        var slot = document.createElement("div");
        slot.className = "feed-ad-slot";
        slot.setAttribute("data-ad-slot", String(adSlot));
        adSlot++;
        feed.appendChild(slot);
      }
    });
    /* Vues comptées dans cette lecture : on les sauve une fois. */
    if (__viewsAdded) { __viewsAdded = false; save(); }
    if (visible.length < shown.length) {
      /* Il reste des posts non affichés : sentinelle du défilement
         infini — dès qu'elle entre dans la fenêtre, le bloc suivant
         de 25 posts plus anciens s'affiche. */
      var sentinel = document.createElement("div");
      sentinel.className = "feed-sentinel";
      sentinel.setAttribute("aria-hidden", "true");
      feed.appendChild(sentinel);
      observeSentinel(sentinel);
    } else {
      /* Fin du fil : tous les posts ont été affichés une fois, aucun
         doublon — la lecture s'arrête ici. */
      stopSentinel();
      var end = document.createElement("p");
      end.className = "feed-end";
      end.textContent = t({ fr: "Vous avez tout vu — fin du fil.", en: "You're all caught up — end of the feed." });
      feed.appendChild(end);
    }
    /* Remplir les emplacements publicitaires du fil (module publicités). */
    if (typeof window !== "undefined" && window.XchanGeAds && typeof window.XchanGeAds.fillFeedSlots === "function") {
      try { window.XchanGeAds.fillFeedSlots(); } catch (e) {}
    }
  }

  var currentFilter = "";
  /* Rafraîchissement sans rechargement (feuille Publier sans compositeur) :
     relit les posts locaux puis re-rend le fil. */
  function refreshFeed() {
    loadPostsIntoMemory();
    var __migrated = ensurePostIds(posts);
    __migrated = ensurePostCounts(posts) || __migrated;
    __migrated = syncLinkedCopies(posts) || __migrated;
    if (__migrated) save();
    shownCount = PAGE_SIZE;
    render(currentFilter);
  }
  if (typeof window !== "undefined") window.XchanGeFeed = { refresh: refreshFeed, loadMore: loadMore, pageSize: PAGE_SIZE };
  if (textarea && count) textarea.addEventListener("input", function () { count.textContent = String(textarea.value.length); });
  if (composer && textarea) composer.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = textarea.value; /* publication illimitée : aucun maximum de caractères */
    var media = (typeof window !== "undefined" && Array.isArray(window.XchanGePendingMedia))
      ? window.XchanGePendingMedia.slice() : [];
    if (!text.trim() && !media.length) return;
    /* Classement d'âge obligatoire (8 déc. 2026, Steve) : le
       compositeur lit le choix fait dans la feuille Publier ; sans
       choix, rien n'est publié. */
    var composerRating = (typeof window !== "undefined" && window.XchanGePublier &&
      typeof window.XchanGePublier.selectedAgeRating === "function")
      ? window.XchanGePublier.selectedAgeRating() : "";
    if (!composerRating) return;
    var newPost = { id: newPostId(), text: text, date: new Date().toLocaleString(document.documentElement.lang === "en" ? "en-CA" : "fr-CA"), createdAt: Date.now(), authorHandle: "vous", badge: "white", ageRating: postAgeRating({ ageRating: composerRating }), liked: false, reposted: false, replies: [], counts: emptyCounts(), media: (media.some(function (m) { return m && String(m.type || "").toLowerCase() === "audio"; }) ? media.filter(function (m) { return !(m && String(m.type || "").toLowerCase() === "video"); }) : media) };
    /* Citation publiée via le compositeur : on la lie à sa source si le
       texte commence toujours par la citation (sinon, post indépendant). */
    var pq = (typeof window !== "undefined") ? window.XchanGePendingQuote : null;
    if (pq && pq.sourceId && text.indexOf(pq.text) === 0) {
      newPost.quoteOf = pq.sourceId;
      newPost.quoteBy = pq.quoteBy || "";
      newPost.quotePrefix = pq.text;
    }
    if (typeof window !== "undefined") window.XchanGePendingQuote = null;
    posts.unshift(newPost);
    textarea.value = ""; count.textContent = "0";
    if (typeof window !== "undefined") {
      window.XchanGePendingMedia = [];
      try { document.dispatchEvent(new CustomEvent("xchange-media-cleared")); } catch (err) {}
    }
    save(); render(currentFilter);
  });
  document.querySelectorAll("[data-feed-tab]").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll("[data-feed-tab]").forEach(function (x) { x.classList.remove("active"); });
      b.classList.add("active");
      currentTab = b.getAttribute("data-feed-tab") || "pour-vous";
      render(currentFilter);
    });
  });
  var search = document.getElementById("search");
  if (search) search.addEventListener("input", function () { currentFilter = search.value; render(currentFilter); });
  // Bascule de langue : le fil (auteur, boutons, note d'algorithme) se re-rend
  // dans la nouvelle langue — les posts originaux ne sont jamais modifiés.
  document.addEventListener("fame-lang-changed", function () { render(currentFilter); });
  render("");
})();
