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
  var composer = document.getElementById("composer");
  if (!feed || !composer) return;
  var textarea = document.getElementById("composer-text");
  var count = document.getElementById("char-count");
  var KEY = "xchange-local-posts-v1";
  var posts = [];
  try { posts = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { posts = []; }

  function save() { try { localStorage.setItem(KEY, JSON.stringify(posts)); } catch (e) {} }
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function t(lang) { return document.documentElement.lang === "en" ? lang.en : lang.fr; }

  /* Algorithme du fil par badge (assets/js/xchange-feed-algorithm.js v1.0.0) :
     les publications locales sont celles de l'utilisateur de ce navigateur
     (auteur « vous ») : elles restent toujours visibles pour lui, et le
     fil est classé par l'algorithme quand il est chargé, sinon par date. */
  var Algo = (typeof window !== "undefined") ? window.XchanGeFeedAlgorithm : null;
  var VIEWER = { handle: "vous", following: [] };
  var currentTab = "pour-vous";
  function algoPost(p) {
    return { id: p.id || p.text, authorHandle: p.authorHandle || "vous",
      badge: p.badge || "white", text: p.text, createdAt: p.createdAt || p.date,
      likes: p.liked ? 1 : 0, reposts: p.reposted ? 1 : 0, replies: p.replies || [] };
  }
  function rankShown(shown) {
    if (!Algo) return shown;
    try {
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
  function mediaHtml(p) {
    var media = Array.isArray(p.media) ? p.media : [];
    if (!media.length) return "";
    return "<div class='post-media'>" + media.map(function (m) {
      if (!m || !m.src) return "";
      if (m.type === "video") return "<video class='post-media-video' src='" + esc(m.src) + "' controls preload='metadata'></video>";
      return "<img class='post-media-img' src='" + esc(m.src) + "' alt=''>";
    }).join("") + "</div>";
  }
  function render(filter) {
    feed.innerHTML = "";
    var shown = posts.filter(function (p) { return !filter || p.text.toLowerCase().indexOf(filter.toLowerCase()) !== -1; });
    shown = rankShown(shown);
    if (!shown.length) {
      var empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = t({ fr: "Aucune publication pour l'instant. Écrivez la première ci-dessus.", en: "No posts yet. Write the first one above." });
      feed.appendChild(empty);
      return;
    }
    shown.forEach(function (p) {
      var art = document.createElement("article");
      art.className = "post";
      var why = "";
      if (Algo) {
        try { why = "<p class='post-algo-note'>" + esc(Algo.explainPost(algoPost(p), VIEWER, currentTab, Date.now()).text) + "</p>"; } catch (e) {}
      }
      var author = p.authorHandle || "vous";
      var authorLabel = author === "vous" ? t({ fr: "vous", en: "you" })
        : (window.XchanGeBadges && typeof window.XchanGeBadges.displayHandle === "function"
          ? window.XchanGeBadges.displayHandle(author) : "@" + author);
      // Traduction automatique du post : l'original reste toujours affiché,
      // la traduction s'ajoute en dessous, en option, sans jamais remplacer
      // l'original (règle de Steve).
      var tr = window.XchanGeAutoTranslate;
      var target = tr && typeof tr.targetLang === "function" ? tr.targetLang() : (document.documentElement.lang === "en" ? "fr" : "en");
      var trBtnLabel = t({ fr: "Traduire", en: "Translate" }) + " (" + (target === "en" ? "EN" : "FR") + ")";
      var badge = p.badge || "white";
      var vote = p.vote || (p.liked ? "like" : null);
      /* Icône XG en haut à droite du post, aux couleurs du badge de
         l'utilisateur (8 déc. 2026) : ouvre Modifier / Effacer / Republier. */
      var menuHtml = "<button type='button' class='post-menu-btn badge badge-" + esc(badge) + "' data-badge='" + esc(badge) + "' aria-label='" + esc(t({ fr: "Options du post", en: "Post options" })) + "' aria-expanded='false' aria-haspopup='true'><span class='badge-xg'>XG</span></button>" +
        "<div class='post-menu' hidden>" +
        "<button type='button' data-menu-act='edit'>" + esc(t({ fr: "Modifier", en: "Edit" })) + "</button>" +
        "<button type='button' data-menu-act='delete'>" + esc(t({ fr: "Effacer", en: "Delete" })) + "</button>" +
        "<button type='button' data-menu-act='repost'>" + esc(t({ fr: "Republier", en: "Repost" })) + "</button></div>";
      art.innerHTML = menuHtml + (p.text ? "<p class='post-text'>" + esc(p.text) + "</p>" : "") + mediaHtml(p) + "<p class='post-author'>" + esc(authorLabel) + "</p><time>" + esc(p.date) + "</time>" + why +
        "<div class='post-translation' hidden></div>" +
        "<div class='post-actions'>" +
        "<div class='post-actions-left' role='group' aria-label='" + esc(t({ fr: "Votre avis", en: "Your reaction" })) + "'>" +
        "<button type='button' data-vote='like' class='" + (vote === "like" ? "on" : "") + "'>👍 " + esc(t({ fr: "J'aime", en: "Like" })) + "</button>" +
        "<button type='button' data-vote='dislike' class='" + (vote === "dislike" ? "on" : "") + "'>👎 " + esc(t({ fr: "Je n'aime pas", en: "Dislike" })) + "</button>" +
        "<button type='button' data-vote='neutral' class='" + (vote === "neutral" ? "on" : "") + "'>😐 " + esc(t({ fr: "Neutre", en: "Neutral" })) + "</button></div>" +
        "<div class='post-actions-mid'><button type='button' data-act='reply'>💬 " + p.replies.length + " " + esc(t({ fr: "Commenter", en: "Comment" })) + "</button></div>" +
        "<div class='post-actions-right'>" +
        "<button type='button' data-act='repost'>↻ " + esc(t({ fr: "Republier", en: "Repost" })) + "</button>" +
        "<button type='button' data-act='quote'>❝ " + esc(t({ fr: "Citer", en: "Quote" })) + "</button>" +
        "<button type='button' data-act='share'>↗ " + esc(t({ fr: "Partager", en: "Share" })) + "</button>" +
        "<button type='button' data-act='translate'>" + esc(trBtnLabel) + "</button>" +
        "<button type='button' data-act='delete'>✕</button></div></div>" +
        "<div class='replies'>" + p.replies.map(function (r) { return "<p>↳ " + esc(r) + "</p>"; }).join("") +
        "<form class='reply-form'><input maxlength='280' placeholder='" + esc(t({ fr: "Répondre…", en: "Reply…" })) + "'><button type='submit' class='btn'>OK</button></form></div>";
      art.querySelectorAll("[data-vote]").forEach(function (b) {
        b.addEventListener("click", function () {
          var v = b.getAttribute("data-vote");
          p.vote = (p.vote === v) ? null : v;
          p.liked = p.vote === "like";
          save(); render(currentFilter);
        });
      });
      art.querySelector("[data-act='repost']").addEventListener("click", function () {
        posts.unshift({ text: p.text, date: new Date().toLocaleString(document.documentElement.lang === "en" ? "en-CA" : "fr-CA"), createdAt: Date.now(), authorHandle: p.authorHandle || "vous", badge: p.badge || "white", liked: false, reposted: false, replies: [], media: Array.isArray(p.media) ? p.media.slice() : [] });
        save(); render(currentFilter);
      });
      art.querySelector("[data-act='quote']").addEventListener("click", function () {
        var quote = "« " + (p.text || "") + " » — " + authorLabel;
        if (typeof window !== "undefined" && window.XchanGePublier) {
          try { document.dispatchEvent(new CustomEvent("xchange-quote", { detail: { quote: quote } })); return; } catch (e) {}
        }
        posts.unshift({ text: quote, date: new Date().toLocaleString(document.documentElement.lang === "en" ? "en-CA" : "fr-CA"), createdAt: Date.now(), authorHandle: "vous", badge: "white", liked: false, reposted: false, replies: [], media: [] });
        save(); render(currentFilter);
      });
      art.querySelector("[data-act='reply']").addEventListener("click", function () { var i = art.querySelector(".reply-form input"); if (i) i.focus(); });
      art.querySelector("[data-act='share']").addEventListener("click", function () {
        if (navigator.clipboard) navigator.clipboard.writeText(p.text).catch(function () {});
      });
      art.querySelector("[data-act='translate']").addEventListener("click", function () {
        var box = art.querySelector(".post-translation");
        var btn = art.querySelector("[data-act='translate']");
        if (!box.hidden) { box.hidden = true; box.innerHTML = ""; btn.textContent = trBtnLabel; return; }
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
          btn.textContent = t({ fr: "Masquer la traduction", en: "Hide translation" });
          box.querySelector(".post-translation-hide").addEventListener("click", function () {
            box.hidden = true; box.innerHTML = ""; btn.textContent = trBtnLabel;
          });
        }).catch(function () {
          box.innerHTML = "<p class='post-translation-note'>" + esc(t({ fr: "Traduction automatique indisponible pour le moment — le texte original reste affiché.", en: "Automatic translation unavailable right now — the original text stays shown." })) + "</p>";
        });
      });
      art.querySelector("[data-act='delete']").addEventListener("click", function () { posts = posts.filter(function (x) { return x !== p; }); save(); render(currentFilter); });
      (function () {
        var btn = art.querySelector(".post-menu-btn");
        var menu = art.querySelector(".post-menu");
        if (!btn || !menu) return;
        function closeMenu() { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); }
        btn.addEventListener("click", function (e) {
          e.stopPropagation();
          var open = menu.hidden;
          document.querySelectorAll(".post-menu").forEach(function (m) { m.hidden = true; });
          document.querySelectorAll(".post-menu-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
          menu.hidden = !open;
          btn.setAttribute("aria-expanded", open ? "true" : "false");
        });
        menu.addEventListener("click", function (e) {
          var act = e.target && e.target.getAttribute("data-menu-act");
          if (!act) return;
          closeMenu();
          if (act === "delete") {
            if (window.confirm(t({ fr: "Effacer ce post ?", en: "Delete this post?" }))) {
              posts = posts.filter(function (x) { return x !== p; });
              save(); render(currentFilter);
            }
          } else if (act === "repost") {
            posts.unshift({ text: p.text, date: new Date().toLocaleString(document.documentElement.lang === "en" ? "en-CA" : "fr-CA"), createdAt: Date.now(), authorHandle: p.authorHandle || "vous", badge: p.badge || "white", liked: false, reposted: false, replies: [], media: Array.isArray(p.media) ? p.media.slice() : [] });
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
              p.text = ta.value;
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
          if (!e.target.closest || !e.target.closest(".post-menu, .post-menu-btn")) {
            document.querySelectorAll(".post-menu").forEach(function (m) { m.hidden = true; });
            document.querySelectorAll(".post-menu-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
          }
        });
        document.addEventListener("keydown", function (e) {
          if (e.key === "Escape") {
            document.querySelectorAll(".post-menu").forEach(function (m) { m.hidden = true; });
            document.querySelectorAll(".post-menu-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
          }
        });
      }
      art.querySelector(".reply-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var input = art.querySelector(".reply-form input");
        if (input.value.trim()) { p.replies.push(input.value.trim()); save(); render(currentFilter); }
      });
      feed.appendChild(art);
    });
  }

  var currentFilter = "";
  textarea.addEventListener("input", function () { count.textContent = String(textarea.value.length); });
  composer.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = textarea.value; /* publication illimitée : aucun maximum de caractères */
    var media = (typeof window !== "undefined" && Array.isArray(window.XchanGePendingMedia))
      ? window.XchanGePendingMedia.slice() : [];
    if (!text.trim() && !media.length) return;
    posts.unshift({ text: text, date: new Date().toLocaleString(document.documentElement.lang === "en" ? "en-CA" : "fr-CA"), createdAt: Date.now(), authorHandle: "vous", badge: "white", liked: false, reposted: false, replies: [], media: media });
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
