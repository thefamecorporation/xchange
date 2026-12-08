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
      art.innerHTML = "<p class='post-author'>" + esc(authorLabel) + "</p><p class='post-text'>" + esc(p.text) + "</p><time>" + esc(p.date) + "</time>" + why +
        "<div class='post-translation' hidden></div>" +
        "<div class='post-actions'>" +
        "<button type='button' data-act='like' class='" + (p.liked ? "on" : "") + "'>♥ " + (p.liked ? 1 : 0) + "</button>" +
        "<button type='button' data-act='repost' class='" + (p.reposted ? "on" : "") + "'>↻ " + (p.reposted ? 1 : 0) + "</button>" +
        "<button type='button' data-act='reply'>💬 " + p.replies.length + "</button>" +
        "<button type='button' data-act='share'>↗ " + t({ fr: "Partager", en: "Share" }) + "</button>" +
        "<button type='button' data-act='translate'>" + esc(trBtnLabel) + "</button>" +
        "<button type='button' data-act='delete'>✕</button></div>" +
        "<div class='replies'>" + p.replies.map(function (r) { return "<p>↳ " + esc(r) + "</p>"; }).join("") +
        "<form class='reply-form'><input maxlength='280' placeholder='" + esc(t({ fr: "Répondre…", en: "Reply…" })) + "'><button type='submit' class='btn'>OK</button></form></div>";
      art.querySelector("[data-act='like']").addEventListener("click", function () { p.liked = !p.liked; save(); render(currentFilter); });
      art.querySelector("[data-act='repost']").addEventListener("click", function () { p.reposted = !p.reposted; save(); render(currentFilter); });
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
    var text = textarea.value.trim();
    if (!text) return;
    posts.unshift({ text: text, date: new Date().toLocaleString(document.documentElement.lang === "en" ? "en-CA" : "fr-CA"), createdAt: Date.now(), authorHandle: "vous", badge: "white", liked: false, reposted: false, replies: [] });
    textarea.value = ""; count.textContent = "0";
    save(); render(currentFilter);
  });
  document.querySelectorAll("[data-composer-media]").forEach(function (b) {
    b.addEventListener("click", function () {
      textarea.focus();
      textarea.value += textarea.value ? " " : "";
    });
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
