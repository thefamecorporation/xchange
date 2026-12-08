/* ==========================================================================
   XchanGe — Recherche globale dans l'en-tête v1.1.2 (8 déc. 2026)
   Une seule boîte de recherche, en haut, visible sur toutes les pages.
   Cherche dans : les 10 sections (la page Accueil n'existe plus :
   l'appli ouvre directement sur le fil), les 16 produits, les 15 profils
   historiques (badge vert) et les 6 badges. Aucun réseau, aucune donnée
   envoyée : l'index est local, les résultats sont des liens de pages.
   La boîte s'ouvre toujours vide : aucun texte pré-rempli, aucune
   recherche précédente gardée — ni au chargement, ni au retour en
   arrière (pageshow / bfcache, où le navigateur restaure les champs).
   Sous la boîte : le top 5 des résultats, classés par pertinence —
   identifiant exact d'abord, puis nom complet exact, puis identifiant /
   nom qui commence par la requête, puis les contenus. Taper un nom
   complet (« Steve Fame », « Albert Einstein ») ou un identifiant
   (« @SteveFame », « @AlbertEinstein ») met le bon profil en tête.
   Sur profils.html, la recherche filtre aussi les cartes de profils en
   direct. Sur fil.html, elle recopie la requête dans la recherche du fil.
   Les placeholders FR/EN sont appliqués ici : fame.js ne traduit que le
   texte des éléments [data-fr], pas les placeholders.
   ========================================================================== */
(function () {
  "use strict";

  var SECTIONS = [
    { fr: "Fil", en: "Feed", href: "fil.html", keys: "fil feed publications posts tendances repost" },
    { fr: "Profils", en: "Profiles", href: "profils.html", keys: "profils profiles profil profile photo biographie bio liens" },
    { fr: "Tarifs", en: "Pricing", href: "tarifs.html", keys: "tarifs pricing badges prix diamant or argent bleu vert blanc" },
    { fr: "Publicités", en: "Ads", href: "publicites.html", keys: "publicités publicites ads publicité pub" },
    { fr: "Pages", en: "Pages", href: "pages.html", keys: "pages page" },
    { fr: "Groupes", en: "Groups", href: "groupes.html", keys: "groupes groups groupe group" },
    { fr: "Événements", en: "Events", href: "evenements.html", keys: "événements evenements events événement" },
    { fr: "Stories", en: "Stories", href: "stories.html", keys: "stories story" },
    { fr: "Messagerie", en: "Messages", href: "messagerie.html", keys: "messagerie messages message conversation" },
    { fr: "Switch", en: "Switch", href: "switch.html", keys: "switch comptes pages basculer changer compte compte principal" }
  ];

  var PRODUCTS = [
    ["@TheFameCorporation", "The Fame Corporation"], ["@FameSoftware", "Fame Software"],
    ["@Relay", "Relay"], ["@OmegaAI", "OMEGA AI"], ["@MarketPulse", "MarketPulse"],
    ["@BusinessUltimum", "Business Ultimum"], ["@BunkersOSZeta", "Bunkers OS Zeta"],
    ["@WB1", "WB1"], ["@XchanGe", "XchanGe"], ["@R3RProduction", "R3R Production"],
    ["@SteveFame", "Steve Fame"], ["@FameStyle", "Fame Style"], ["@Chikas", "Chikas"],
    ["@ElPadreDeLaCornus", "El-Padré de la Cornus"], ["@KingCognacBear", "King Cognac Bear"],
    ["@FTN", "F.T.N."]
  ];

  var HISTORICAL = [
    ["@AlbertEinstein", "Albert Einstein"], ["@NicolasTesla", "Nikola Tesla"],
    ["@NapoleonBonaparte", "Napoléon Bonaparte"], ["@CharlesDeGaulle", "Charles de Gaulle"],
    ["@MargaretThatcher", "Margaret Thatcher"], ["@JohnAMacdonald", "John A. Macdonald"],
    ["@SamuelMorse", "Samuel Morse"], ["@AlanTuring", "Alan Turing"],
    ["@AdaLovelace", "Ada Lovelace"], ["@LouisXIV", "Louis XIV"],
    ["@QueenVictoria", "Queen Victoria"], ["@ElizabethII", "Elizabeth II"],
    ["@Charlemagne", "Charlemagne"], ["@CatherineTheGreat", "Catherine the Great"],
    ["@NicolausCopernicus", "Nicolaus Copernicus"]
  ];

  var BADGES = [
    ["Diamant", "Diamond"], ["Or", "Gold"], ["Argent", "Silver"],
    ["Bleu", "Blue"], ["Vert", "Green"], ["Blanc", "White"]
  ];

  function normalize(s) {
    return String(s == null ? "" : s).toLowerCase()
      .replace(/[@_]/g, " ")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function buildIndex() {
    var out = [];
    SECTIONS.forEach(function (s) {
      out.push({ title: s.fr, titleEn: s.en, sub: s.fr === s.en ? "" : s.en,
        href: s.href, kind: "section", hay: normalize(s.fr + " " + s.en + " " + s.keys) });
    });
    PRODUCTS.forEach(function (p) {
      out.push({ title: p[0], titleEn: p[0], sub: p[1],
        href: p[0] === "@SteveFame" ? "profils.html#creator-profile" : "profils.html",
        kind: "profil", hay: normalize(p[0] + " " + p[1] + " profil profile") });
    });
    HISTORICAL.forEach(function (p) {
      out.push({ title: p[0], titleEn: p[0], sub: p[1], href: "profils.html",
        kind: "profil", hay: normalize(p[0] + " " + p[1] + " historique historical vert green") });
    });
    BADGES.forEach(function (b) {
      out.push({ title: b[0], titleEn: b[1], sub: "Badge", href: "tarifs.html",
        kind: "badge", hay: normalize(b[0] + " " + b[1] + " badge") });
    });
    return out;
  }

  /* Top 5 sous la boîte : l'identifiant exact et le nom complet exact
     d'abord, puis les préfixes, puis les contenus. */
  var TOP_RESULTS = 5;

  function scoreItem(item, words, queryNorm) {
    var titleNorm = normalize(item.title).replace(/\s+/g, " ").trim();
    var subNorm = normalize(item.sub || "").replace(/\s+/g, " ").trim();
    var handle = titleNorm.replace(/\s+/g, "");
    var qJoined = words.join("");
    if (handle === qJoined) return 100;               /* identifiant exact */
    if (subNorm === queryNorm) return 95;             /* nom complet exact */
    if (handle.indexOf(qJoined) === 0) return 90;     /* identifiant : préfixe */
    if (subNorm.indexOf(queryNorm) === 0) return 85;  /* nom complet : préfixe */
    var hayWords = (titleNorm + " " + subNorm).split(" ").filter(Boolean);
    var prefix = words.every(function (w) {
      return hayWords.some(function (hw) { return hw.indexOf(w) === 0; });
    });
    if (prefix) return 70;                            /* chaque mot est un début de mot */
    return 50;                                        /* contient (filtre déjà vérifié) */
  }

  /* Recherche : tous les mots de la requête doivent apparaître. */
  function findResults(query, lang) {
    var words = normalize(query).split(/\s+/).filter(Boolean);
    if (words.length === 0 || words.join("").length < 2) return [];
    var lang2 = lang === "en" ? "en" : "fr";
    var queryNorm = words.join(" ");
    /* Le top 5 couvre tous les contenus — comptes, pages, événements,
       sections, badges — classés par pertinence seulement : un nom ou
       un identifiant exact reste en tête, mais une page ou un événement
       qui correspond mieux passe devant un compte moins pertinent. */
    return buildIndex()
      .map(function (item, i) { return { item: item, order: i }; })
      .filter(function (entry) {
        return words.every(function (w) { return entry.item.hay.indexOf(w) !== -1; });
      })
      .map(function (entry) {
        return { item: entry.item, order: entry.order,
          score: scoreItem(entry.item, words, queryNorm) };
      })
      .sort(function (a, b) { return (b.score - a.score) || (a.order - b.order); })
      .slice(0, TOP_RESULTS)
      .map(function (entry) {
        var item = entry.item;
        return {
          title: lang2 === "en" ? item.titleEn : item.title,
          sub: item.sub, href: item.href, kind: item.kind
        };
      });
  }

  /* Photo d'un profil pour les résultats (8 déc. 2026, Steve :
     photo de profil cliquable dans la recherche) : photo officielle
     du produit (badges.js : getSteveProduct) ou de la personne
     historique (getHistoricalAccount) quand elle est connue ; rien
     sinon — aucune photo inventée (le résultat reste un lien texte
     vers la page du profil). La vignette est dans le lien du
     résultat : cliquer dessus ouvre la page du profil. */
  function searchPhotoFor(handle) {
    try {
      var b = (typeof window !== "undefined") ? window.XchanGeBadges : null;
      if (!b) return "";
      var prod = (typeof b.getSteveProduct === "function") ? b.getSteveProduct(handle) : null;
      if (prod && prod.photo) return prod.photo;
      var hist = (typeof b.getHistoricalAccount === "function") ? b.getHistoricalAccount(handle) : null;
      if (hist && hist.photo) return hist.photo;
    } catch (e) {}
    return "";
  }

  function lang() {
    return (typeof document !== "undefined" && document.documentElement.lang === "en") ? "en" : "fr";
  }

  function init() {
    if (typeof document === "undefined") return;
    var form = document.querySelector("[data-site-search]");
    if (!form) return;
    var input = form.querySelector("input[type=search]");
    var box = form.querySelector("[data-search-results]");
    if (!input || !box) return;

    function applyPlaceholder() {
      var ph = input.getAttribute(lang() === "en" ? "data-en-placeholder" : "data-fr-placeholder");
      if (ph) input.setAttribute("placeholder", ph);
    }
    applyPlaceholder();
    document.addEventListener("fame-lang-changed", applyPlaceholder);

    function close() { box.hidden = true; box.innerHTML = ""; }
    /* La boîte s'ouvre toujours vide : aucun texte pré-rempli, aucune
       recherche précédente gardée — ni au chargement, ni au retour en
       arrière (pageshow / bfcache, où le navigateur restaure les champs). */
    input.value = "";
    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("pageshow", function () { input.value = ""; close(); });
    }
    function render(q) {
      var results = findResults(q, lang());
      if (!results.length) { close(); return; }
      box.innerHTML = "";
      results.forEach(function (r) {
        var a = document.createElement("a");
        a.href = r.href;
        a.className = "site-search-result";
        a.setAttribute("data-kind", r.kind);
        if (r.kind === "profil") {
          var photo = searchPhotoFor(r.title);
          if (photo) {
            var im = document.createElement("img");
            im.className = "site-search-result-photo";
            im.setAttribute("src", photo);
            im.setAttribute("alt", "");
            im.setAttribute("width", "32");
            im.setAttribute("height", "32");
            a.appendChild(im);
          }
        }
        var t = document.createElement("span");
        t.className = "site-search-result-title";
        t.textContent = r.title;
        a.appendChild(t);
        if (r.sub) {
          var s = document.createElement("span");
          s.className = "site-search-result-sub";
          s.textContent = r.sub;
          a.appendChild(s);
        }
        box.appendChild(a);
      });
      box.hidden = false;
    }

    input.addEventListener("input", function () {
      var q = input.value;
      if (q.trim().length < 2) { close(); return; }
      render(q);
      /* Sur la page Profils : filtrer les cartes en direct. */
      if (document.body && document.body.getAttribute("data-page") === "profils") {
        filterProfileCards(q);
      }
      /* Sur la page Fil : recopier dans la recherche du fil. */
      var feedSearch = document.getElementById("search");
      if (feedSearch && feedSearch !== input) {
        feedSearch.value = q;
        try { feedSearch.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
      }
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { close(); input.blur(); }
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var results = findResults(input.value, lang());
      if (results.length) window.location.href = results[0].href;
      else if (input.value.trim()) window.location.href = "fil.html";
    });
    document.addEventListener("click", function (e) {
      if (!form.contains(e.target)) close();
    });
  }

  function filterProfileCards(q) {
    var needle = normalize(q);
    document.querySelectorAll(".profile-card").forEach(function (card) {
      var text = normalize(card.textContent || "");
      card.style.display = text.indexOf(needle) !== -1 ? "" : "none";
    });
    document.querySelectorAll(".verified-list-wrap, .company-list-wrap, .product-profiles-wrap, .badge-legend").forEach(function (wrap) {
      var text = normalize(wrap.textContent || "");
      wrap.style.display = text.indexOf(needle) !== -1 ? "" : "none";
    });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }

  /* Export pour les tests Node (aucun effet dans le navigateur). */
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { findResults: findResults, normalize: normalize, buildIndex: buildIndex, searchPhotoFor: searchPhotoFor };
  }
  if (typeof window !== "undefined") window.XchanGeSearch = { findResults: findResults, searchPhotoFor: searchPhotoFor };
})();
