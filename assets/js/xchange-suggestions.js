/*! XchanGe — Suggestions de comptes et de pages à suivre (9 déc. 2026, Steve).
   Données réelles seulement, lues à l'exécution :
   - comptes : window.XchanGeBadges.STEVE_PRODUCTS (16 comptes diamant) ;
   - pages : window.XchanGeBadges.getHistoricalAccounts() (15 personnes
     historiques, badge vert, pages personnes/<identifiant>.html).
   Suivi conservé localement (localStorage "xchange-following-v1"), comme
   les publications locales. Aucune donnée inventée, aucune simulation. */
(function () {
  "use strict";

  var STORE_KEY = "xchange-following-v1";
  var VISIBLE = 5;

  var STR = {
    fr: {
      follow: "Suivre", following: "Suivi ✓",
      more: "Voir plus", less: "Voir moins",
      unavailable: "Suggestions indisponibles pour le moment.",
      empty: "Aucune suggestion pour l'instant.",
      diamond: "Diamant", green: "Personne historique"
    },
    en: {
      follow: "Follow", following: "Following ✓",
      more: "Show more", less: "Show less",
      unavailable: "Suggestions unavailable right now.",
      empty: "No suggestions yet.",
      diamond: "Diamond", green: "Historical person"
    }
  };

  function lang() {
    var l = (document.documentElement.getAttribute("lang") || "fr").slice(0, 2);
    return l === "en" ? "en" : "fr";
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
      return v && typeof v === "object" ? v : {};
    } catch (e) { return {}; }
  }

  function save(s) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) {}
  }

  function initials(name) {
    var parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    var a = parts.length ? parts[0].charAt(0) : "?";
    var b = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
    return (a + b).toUpperCase();
  }

  /* Comptes diamant : lien vers leur section dans PROFIL (là où ils sont
     listés). Steve Fame -> sa fiche créateur ; compagnies -> #compagnies ;
     applis et artistes -> #profils-produits. */
  function accountUrl(a) {
    var h = String(a.handle || "").toLowerCase();
    if (h === "stevefame") return "profils.html#creator-profile";
    if (["thefamecorporation", "famesoftware", "r3rproduction", "xchange"].indexOf(h) >= 0) return "profils.html#compagnies";
    return "profils.html#profils-produits";
  }

  function keyOf(kind, it) {
    var raw = String(it.normalizedHandle || it.handle || "").toLowerCase().replace(/^@/, "");
    return kind + ":" + raw;
  }

  function badgeHTML(kind, L) {
    if (kind === "page") {
      return '<span class="badge badge-green" data-badge="green" title="' + esc(L.green) + '"><span class="badge-xg" aria-hidden="true">XG</span></span>';
    }
    return '<span class="badge badge-diamond" data-badge="diamond" title="' + esc(L.diamond) + '"><span class="badge-xg" aria-hidden="true">XG</span></span>';
  }

  function itemHTML(kind, it, following, extra) {
    var L = STR[lang()];
    var key = keyOf(kind, it);
    var isPage = kind === "page";
    var url = isPage ? "personnes/" + it.normalizedHandle + ".html" : accountUrl(it);
    var name = it.name || it.display || it.handle || "";
    var handle = it.display || it.handle || "";
    var followed = !!following[key];
    var photo = it.photo
      ? '<img src="' + esc(it.photo) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
      : "";
    /* Badge DANS le span de l'identifiant : badges.js (Y/addBadges) insère
       un badge après tout @identifiant connu dont le parent n'en a pas déjà
       un — le placer ici empêche tout doublon (garde querySelector). */
    return '<li class="xg-sugg-item"' + (extra ? ' hidden' : '') + '>' +
      '<span class="xg-sugg-avatar" aria-hidden="true"><span>' + esc(initials(name)) + '</span>' + photo + '</span>' +
      '<span class="xg-sugg-meta"><a href="' + esc(url) + '">' + esc(name) + '</a>' +
      '<span class="xg-sugg-handle">' + esc(handle) + ' ' + badgeHTML(kind, L) + '</span></span>' +
      '<span class="xg-sugg-follow"><button type="button" class="btn' + (followed ? ' btn-ghost' : '') +
      '" data-follow-key="' + esc(key) + '" aria-pressed="' + (followed ? 'true' : 'false') + '">' +
      esc(followed ? L.following : L.follow) + '</button></span>' +
      '</li>';
  }

  var expanded = { account: false, page: false };

  function renderList(ulId, moreId, kind, items, following) {
    var ul = document.getElementById(ulId);
    var more = document.getElementById(moreId);
    if (!ul) return;
    var L = STR[lang()];
    var html = "";
    for (var i = 0; i < items.length; i++) {
      html += itemHTML(kind, items[i], following, !expanded[kind] && i >= VISIBLE);
    }
    ul.innerHTML = html;
    if (more) {
      if (items.length > VISIBLE) {
        more.hidden = false;
        more.textContent = expanded[kind] ? L.less : L.more;
      } else {
        more.hidden = true;
      }
    }
  }

  function render() {
    var box = document.getElementById("suggestions");
    if (!box) return;
    var empty = document.getElementById("suggestions-empty");
    var B = window.XchanGeBadges;
    var accounts = (B && Array.isArray(B.STEVE_PRODUCTS)) ? B.STEVE_PRODUCTS : null;
    var pages = (B && typeof B.getHistoricalAccounts === "function") ? B.getHistoricalAccounts() : null;
    if (!accounts || !pages) {
      if (empty) {
        empty.hidden = false;
        empty.textContent = STR[lang()].unavailable;
      }
      return;
    }
    if (empty) empty.hidden = true;
    var following = load();
    renderList("suggestions-accounts", "suggestions-accounts-more", "account", accounts, following);
    renderList("suggestions-pages", "suggestions-pages-more", "page", pages, following);
  }

  function onClick(ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest("[data-follow-key]") : null;
    if (t) {
      var key = t.getAttribute("data-follow-key");
      var following = load();
      if (following[key]) delete following[key]; else following[key] = true;
      save(following);
      render();
      return;
    }
    var m = ev.target && ev.target.closest ? ev.target.closest("#suggestions-accounts-more, #suggestions-pages-more") : null;
    if (m) {
      var kind = m.id.indexOf("accounts") >= 0 ? "account" : "page";
      expanded[kind] = !expanded[kind];
      render();
    }
  }

  function init() {
    var box = document.getElementById("suggestions");
    if (!box) return;
    box.addEventListener("click", onClick);
    render();
    document.addEventListener("fame-lang-changed", render);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
