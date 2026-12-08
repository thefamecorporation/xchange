/* XchanGe — Compte créateur de Steve : @SteveFame.
   Badge créateur : DIAMANT — un cercle couleur diamant avec « XG »
   dedans, suivi du libellé « Créateur — Diamant », visible relié à
   son IDENTIFIANT seulement, partout où il apparaît (8 déc. 2026,
   Steve, capture 6692_41_arjd.jpg) : jamais après le nom « Steve
   Fame ». SAUF sur le profil et sur les posts : depuis le 8 déc.
   2026 (Steve), aucun badge Créateur à côté du nom ni de
   l'identifiant sur le profil — nom en gros, identifiant à côté,
   bio en dessous — et aucun badge Créateur injecté dans l'en-tête
   auteur des posts et des publicités (la pastille y est rendue
   après l'identifiant par fame.js / xchange-profile-edit.js /
   xchange-ads.js).
   Sur chaque post, le badge apparaît après l'identifiant dans
   l'en-tête, et comme bouton du badge sous le texte (Modifier /
   Effacer / Republier).
   Compte LOCAL (démo) : le profil est affiché, mais il n'existe pas
   encore de vrai compte serveur. Aucun mot de passe, aucun secret,
   aucune information sensible dans ce fichier.
   Ce module NE déverrouille RIEN et NE contourne PAS la boîte de
   connexion obligatoire : la vraie connexion se fait par le gate
   (compte owner vérifié côté serveur). Il affiche seulement le profil.
   Bilingue FR/EN. Fond noir seulement (styles dans fame.css). */
(function () {
  "use strict";

  var CREATOR_ACCOUNT = {
    handle: "@SteveFame",
    normalizedHandle: "stevefame",
    displayName: "Steve Fame",
    photo: "assets/img/stevefame-profile.jpg",
    photoAlt: "Photo de profil de Steve Fame (@SteveFame)",
    name: "Steve Pronovost",
    role: "creator",
    roleFr: "Créateur",
    roleEn: "Creator",
    verified: true,
    status: "active",
    owner: true,
    reserved: true,
    created: "2026-12-07",
    site: "XchanGe",
    organization: "R3R Production / The Fame Corporation",
    founderOf: ["The Fame Corporation", "Fame Software", "R3R Production"],
    bioFr: "Fondateur de The Fame Corporation, de Fame Software et du label R3R Production. Créateur de XchanGe.",
    bioEn: "Founder of The Fame Corporation, Fame Software and the R3R Production label. Creator of XchanGe.",
    badge: "diamond",
    badgeFr: "Créateur — Diamant",
    badgeEn: "Creator — Diamond",
    links: [
      { label: "Steve Fame", url: "https://r3rproduction.github.io/stevefame/" },
      { label: "R3R Production", url: "https://thefamecorporation.github.io/r3rproduction/" },
      { label: "Fame Software", url: "https://thefamecorporation.github.io/famesoftware/" }
    ],
    accountKind: "local-demo",
    accountKindNoteFr: "Compte créateur local (démo) : le profil est affiché sur XchanGe, mais il n'existe pas encore de vrai compte serveur. La création du compte serveur (inscription, mot de passe, PIN, vérification côté serveur, journalisation) reste à faire côté backend.",
    accountKindNoteEn: "Local creator account (demo): the profile is shown on XchanGe, but no real server account exists yet. Creating the server account (sign-up, password, PIN, server-side verification, logging) is still to be done on the backend."
  };

  var STORAGE_KEY = "xchange-creator-account-v1";

  function lang() {
    return (typeof document !== "undefined" && document.documentElement &&
      document.documentElement.lang === "en") ? "en" : "fr";
  }

  function t(fr, en) { return lang() === "en" ? en : fr; }

  function isCreatorHandle(handle) {
    if (!handle) return false;
    var norm = String(handle).trim().replace(/^@/, "").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
    return norm === CREATOR_ACCOUNT.normalizedHandle;
  }

  function checkHandleWithCreator(handle) {
    // Réutilise la réservation déjà en place : @SteveFame doit être
    // accepté pour le créateur (isOwner: true) et refusé aux autres.
    if (typeof window !== "undefined" && window.XchanGeHandles &&
        typeof window.XchanGeHandles.checkHandle === "function") {
      return window.XchanGeHandles.checkHandle(handle, { isOwner: isCreatorHandle(handle) });
    }
    return null;
  }

  function diamondBadgeHTML() {
    var label = lang() === "en" ? CREATOR_ACCOUNT.badgeEn : CREATOR_ACCOUNT.badgeFr;
    return '<span class="badge badge-diamond" data-badge="diamond" title="' +
      (lang() === "en" ? "Creator — Diamond badge" : "Créateur — Badge diamant") +
      '"><span class="badge-xg" aria-hidden="true">XG</span>' +
      '<span class="badge-label">' + label + "</span></span>";
  }

  function seedLocalProfile() {
    try {
      var existing = localStorage.getItem(STORAGE_KEY);
      if (!existing) localStorage.setItem(STORAGE_KEY, JSON.stringify(CREATOR_ACCOUNT));
    } catch (e) { /* stockage indisponible : on ignore, le profil reste affiché en dur */ }
  }

  function getAccount() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* on ignore, on retourne la fiche en dur */ }
    return CREATOR_ACCOUNT;
  }

  // Ajoute le badge diamant relié à l'identifiant de Steve
  // (@SteveFame) partout où il apparaît dans la page (mentions hors
  // posts), sauf sur le profil et sauf dans les posts et les
  // publicités (8 déc. 2026, Steve) : la pastille n'est JAMAIS mise
  // après le nom « Steve Fame » — seulement après l'identifiant
  // @SteveFame, quand c'est la dernière mention de Steve dans le
  // nœud de texte (capture 6692_41_arjd.jpg). Dans l'en-tête auteur
  // des posts et des publicités, la pastille est rendue après
  // l'identifiant par fame.js / xchange-profile-edit.js /
  // xchange-ads.js, jamais injectée ici.
  function addDiamondBadges(root) {
    if (typeof document === "undefined" || !root) return 0;
    var added = 0;
    var walker = document.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */, null);
    var texts = [];
    var node;
    while ((node = walker.nextNode())) texts.push(node);
    texts.forEach(function (textNode) {
      var text = textNode.nodeValue || "";
      /* Badge relié à l'identifiant seulement : on n'injecte que si
         la dernière mention de Steve dans ce nœud est son
         identifiant @SteveFame — un nom seul (« Steve Fame ») ou un
         nom qui suit l'identifiant ne reçoit aucune pastille. */
      var lastHandle = text.lastIndexOf("@SteveFame");
      var lastName = text.lastIndexOf("Steve Fame");
      if (lastHandle === -1 || lastHandle < lastName) return;
      var parent = textNode.parentNode;
      if (!parent || parent.closest("[data-badge-added]")) return;
      /* Profil (8 déc. 2026, Steve) : aucun badge Créateur à côté du
         nom ni de l'identifiant sur le profil — ni dans l'en-tête, ni
         dans les infos. */
      if (parent.closest && parent.closest(".profile-hero-card")) return;
      /* Posts et publicités (8 déc. 2026, Steve) : le badge n'apparaît
         qu'une seule fois par post, sous le texte — jamais à côté du
         nom ni de l'identifiant dans l'en-tête auteur (.post-byline),
         jamais dans le texte du post, jamais dans une publicité
         (la carte pub porte déjà son badge dans son titre). */
      if (parent.closest && (parent.closest(".post") || parent.closest(".xchange-ad-card"))) return;
      // Ne pas doubler un badge déjà présent à côté du nom.
      if (parent.querySelector && parent.querySelector(".badge-diamond")) return;
      var span = document.createElement("span");
      span.innerHTML = diamondBadgeHTML();
      /* firstChild en navigateur ; repli childNodes[0] (mini-DOM de
         test, sans firstChild) — même résultat dans les deux cas. */
      var badge = span.firstChild || (span.childNodes && span.childNodes[0]);
      if (badge) {
        parent.insertBefore(badge, textNode.nextSibling);
        parent.setAttribute("data-badge-added", "true");
        added++;
      }
    });
    return added;
  }

  function renderCreatorCard() {
    if (typeof document === "undefined") return;
    var card = document.querySelector(".profile-card--steve");
    if (!card) return;
    // 0) Photo de profil du createur, ajoutee si elle manque.
    if (!card.querySelector(".creator-photo")) {
      var img = document.createElement("img");
      img.className = "creator-photo";
      img.src = CREATOR_ACCOUNT.photo;
      img.alt = CREATOR_ACCOUNT.photoAlt;
      img.width = 160; img.height = 160;
      card.insertBefore(img, card.firstChild);
    }
    // 1) (Retiré le 8 déc. 2026, Steve : aucun badge Créateur dans le
    // titre du profil — le nom et l'identifiant restent sans pastille.)
    // 2) Champs du compte créateur, ajoutés s'ils manquent.
    var dl = card.querySelector("dl.profile-fields");
    if (dl && !dl.querySelector("[data-creator-field]")) {
      var fields = [
        { fr: "Rôle", en: "Role", valueFr: "Créateur — Diamant ◆", valueEn: "Creator — Diamond ◆", field: "role" },
        { fr: "Fondateur de", en: "Founder of", valueFr: "The Fame Corporation, Fame Software, R3R Production", valueEn: "The Fame Corporation, Fame Software, R3R Production", field: "founder" },
        { fr: "Membre depuis", en: "Member since", valueFr: "7 décembre 2026", valueEn: "December 7, 2026", field: "since" },
        { fr: "Compte", en: "Account", valueFr: "Compte créateur local (démo) — vérification serveur à venir", valueEn: "Local creator account (demo) — server verification coming soon", field: "kind" }
      ];
      fields.forEach(function (f) {
        var dt = document.createElement("dt");
        dt.setAttribute("data-creator-field", f.field);
        dt.setAttribute("data-fr", f.fr);
        dt.setAttribute("data-en", f.en);
        dt.textContent = lang() === "en" ? f.en : f.fr;
        var dd = document.createElement("dd");
        dd.setAttribute("data-creator-field", f.field);
        dd.textContent = lang() === "en" ? f.valueEn : f.valueFr;
        dl.appendChild(dt);
        dl.appendChild(dd);
      });
    }
    // 3) Liens du créateur, ajoutés s'ils manquent.
    if (!card.querySelector(".creator-links")) {
      var p = document.createElement("p");
      p.className = "creator-links";
      p.innerHTML = CREATOR_ACCOUNT.links.map(function (l) {
        return '<a href="' + l.url + '">' + l.label + "</a>";
      }).join(" ⇄ ");
      card.appendChild(p);
    }
    // 4) Badge diamant relié à son identifiant partout dans la carte.
    addDiamondBadges(card);
  }

  var api = {
    CREATOR_ACCOUNT: CREATOR_ACCOUNT,
    STORAGE_KEY: STORAGE_KEY,
    getAccount: getAccount,
    isCreatorHandle: isCreatorHandle,
    checkHandleWithCreator: checkHandleWithCreator,
    diamondBadgeHTML: diamondBadgeHTML,
    addDiamondBadges: addDiamondBadges,
    renderCreatorCard: renderCreatorCard
  };

  if (typeof window !== "undefined") window.XchanGeCreator = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", function () {
      seedLocalProfile();
      renderCreatorCard();
      // Badge diamant aussi relié à son identifiant ailleurs sur la
      // page (mentions hors posts et hors publicités), sans toucher à
      // la boîte de connexion ni aux en-têtes auteur des posts.
      addDiamondBadges(document.body);
    });
  }
})();
