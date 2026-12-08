/* ==========================================================================
   XchanGe — Section « Switch » : basculer entre ses comptes et ses pages
   v1.0.0 (8 déc. 2026, Steve)
   Un seul compte principal, une seule session, un seul mot de passe, un
   seul double PIN. Tous les comptes et toutes les pages liés sont gérés
   par ce compte principal : basculer de l'un à l'autre se fait en un
   clic, sans se déconnecter, sans ressaisir mot de passe ni PIN.
   Les comptes liés n'ont JAMAIS leur propre mot de passe.
   - Le compte @SteveFame a par défaut ses 15 pages liées (ordre de
     Steve, 8 déc. 2026) : Fame Software, The Fame Corporation,
     R3R Production, Steve Fame, Fame Style, Chikas, El-Padré de la
     Cornus, King Cognac Bear, F.T.N., Relay, OMEGA AI, MarketPulse,
     Business Ultimum, Bunkers OS Zeta, WB1 — toutes en badge Diamant.
     XchanGe est la 16e : le compte lui-même, pas une page liée.
     Les 15 pages sont lues dans XchanGeBadges.STEVE_PRODUCTS quand le
     module est chargé, sinon dans la liste de repli ci-dessous
     (mêmes identifiants, noms et photos).
   - Liaison d'un nouveau compte / d'une nouvelle page : seulement avec
     la confirmation explicite du compte principal (case à cocher) ;
     l'identifiant doit être disponible (badge non nul : bloqué,
     réservé ou invalide = refusé) et ne doit pas déjà être lié.
   - Déliaison : avec confirmation, jamais le compte principal ; si
     c'était le compte actif, on revient au compte principal.
   - Local seulement (localStorage, ce navigateur) tant que le backend
     /api/xchange/switch/* n'est pas livré (Kit1) : voir
     xchange-switch/docs/SPEC-serveur-switch.md.
   - Chaque identité a un id stable (« principal » ou « li:<identifiant> ») :
     le compte principal et sa page liée @SteveFame ont le même
     identifiant, seul l'id les distingue — la bascule vers la page
     @SteveFame ne retombe jamais sur le compte principal.
   - Le compte actif est visible partout : pastille dans l'en-tête de
     chaque page (photo, nom, identifiant, badge) qui mène à switch.html,
     et événement « xchange:identity-changed » à chaque bascule.
   - Les publications utilisent le compte actif (xchange-publier.js lit
     authorForPost()) ; l'en-tête auteur des posts résout les identités
     liées (fame.js lit getIdentity()).
   Aucun secret, aucun mot de passe, aucun PIN dans ce fichier.
   ========================================================================== */
(function () {
  "use strict";

  var VERSION = "1.0.0";
  var LINKED_KEY = "xchange-linked-identities-v1";
  var ACTIVE_KEY = "xchange-active-identity-v1";
  var PROFILE_KEY = "xchange-my-profile-v1";
  var CREATOR_KEY = "xchange-creator-profile-v1";

  /* Les 15 pages de la corporation, repli si badges.js n'est pas chargé.
     Mêmes identifiants, noms et photos que STEVE_PRODUCTS (badges.js),
     sans XchanGe (la 16e, le compte lui-même). */
  var FALLBACK_CORPORATION_PAGES = [
    { handle: "thefamecorporation", display: "@TheFameCorporation", name: "The Fame Corporation", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/the-fame-corporation.jpg" },
    { handle: "famesoftware", display: "@FameSoftware", name: "Fame Software", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/fame-software.png" },
    { handle: "relay", display: "@Relay", name: "Relay", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/relay-hd-1080.png" },
    { handle: "omegaai", display: "@OmegaAI", name: "OMEGA AI", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/omega-ai-hd-1080.png" },
    { handle: "marketpulse", display: "@MarketPulse", name: "MarketPulse", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/marketpulse-hd-1080.png" },
    { handle: "businessultimum", display: "@BusinessUltimum", name: "Business Ultimum", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/business-ultimum-hd-1080.png" },
    { handle: "bunkersoszeta", display: "@BunkersOSZeta", name: "Bunkers OS Zeta", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/bunkers-os.jpg" },
    { handle: "wb1", display: "@WB1", name: "WB1", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/wb1.jpg" },
    { handle: "r3rproduction", display: "@R3RProduction", name: "R3R Production", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/r3r-production.jpg" },
    { handle: "stevefame", display: "@SteveFame", name: "Steve Fame", photo: "assets/img/stevefame-profile.jpg" },
    { handle: "famestyle", display: "@FameStyle", name: "Fame Style", photo: "https://r3rproduction.github.io/famestyle/assets/fame-style-photo.jpg" },
    { handle: "chikas", display: "@Chikas", name: "Chikas", photo: "https://r3rproduction.github.io/chikas/assets/chikas-photo.jpg" },
    { handle: "elpadredelacornus", display: "@ElPadreDeLaCornus", name: "El-Padré de la Cornus", photo: "https://r3rproduction.github.io/elpadredelacornus/assets/el-padre-photo.jpg" },
    { handle: "kingcognacbear", display: "@KingCognacBear", name: "King Cognac Bear", photo: "https://r3rproduction.github.io/kingcognacbear/assets/king-cognac-bear-photo.jpg" },
    { handle: "ftn", display: "@FTN", name: "F.T.N.", photo: "https://r3rproduction.github.io/ftn/assets/ftn-photo.jpg" }
  ];

  var BADGE_LABELS = {
    diamond: { fr: "Diamant", en: "Diamond" },
    gold: { fr: "Vérifié — Or", en: "Verified — Gold" },
    silver: { fr: "Vérifié — Argent", en: "Verified — Silver" },
    blue: { fr: "Gouvernement / Organisation mondiale — Bleu", en: "Government / World organization — Blue" },
    green: { fr: "Personne historique — Vert", en: "Historical person — Green" },
    white: { fr: "Standard", en: "Standard" }
  };

  function lsGet(key) {
    try { return (typeof localStorage !== "undefined") ? localStorage.getItem(key) : null; }
    catch (e) { return null; }
  }
  function lsSet(key, value) {
    try {
      if (typeof localStorage === "undefined") return false;
      localStorage.setItem(key, value); return true;
    } catch (e) { return false; }
  }
  function readStoredProfile(key) {
    try {
      var raw = lsGet(key);
      if (!raw) return null;
      var p = JSON.parse(raw);
      return (p && typeof p === "object") ? p : null;
    } catch (e) { return null; }
  }
  function normalizeHandle(h) {
    return String(h == null ? "" : h).replace(/^@/, "").trim().toLowerCase();
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function lang() {
    try {
      if (typeof document !== "undefined" && document.documentElement &&
          document.documentElement.lang === "en") return "en";
    } catch (e) {}
    return "fr";
  }
  function t(fr, en) { return lang() === "en" ? en : fr; }

  function badges() {
    try {
      if (typeof window !== "undefined" && window.XchanGeBadges) return window.XchanGeBadges;
    } catch (e) {}
    return null;
  }
  function getSteveProduct(handle) {
    var b = badges();
    if (b && typeof b.getSteveProduct === "function") {
      try { return b.getSteveProduct(handle) || null; } catch (e) { return null; }
    }
    for (var i = 0; i < FALLBACK_CORPORATION_PAGES.length; i++) {
      if (FALLBACK_CORPORATION_PAGES[i].handle === normalizeHandle(handle)) return FALLBACK_CORPORATION_PAGES[i];
    }
    return null;
  }
  /* null = identifiant bloqué, réservé ou invalide (badges.js). */
  function resolveBadge(handle) {
    var b = badges();
    if (b && typeof b.getBadgeForHandle === "function") {
      try { return b.getBadgeForHandle(handle); } catch (e) { return "white"; }
    }
    if (getSteveProduct(handle)) return "diamond";
    return "white";
  }
  function badgeHTML(badge) {
    var b = badges();
    if (b && typeof b.badgeHTML === "function") {
      try { return b.badgeHTML(badge); } catch (e) {}
    }
    var label = (BADGE_LABELS[badge] || BADGE_LABELS.white)[lang()];
    return "<span class=\"badge-xg badge-" + esc(badge) + "\">XG</span> " +
      "<span class=\"badge-label\">" + esc(label) + "</span>";
  }

  /* --- Compte principal : le compte de connexion (profil local). --- */
  function getPrincipal() {
    var p = readStoredProfile(PROFILE_KEY);
    var rawHandle = (p && typeof p.handle === "string") ? p.handle.replace(/^@/, "").trim() : "";
    var handle = normalizeHandle(rawHandle) || "vous";
    var name = (p && typeof p.name === "string") ? p.name.trim() : "";
    var photo = (p && typeof p.photo === "string") ? p.photo : "";
    if (handle === "stevefame") {
      if (!name) name = "Steve Fame";
      if (!photo) {
        var creator = readStoredProfile(CREATOR_KEY);
        if (creator && creator.photo) photo = creator.photo;
        else photo = "assets/img/stevefame-profile.jpg";
      }
      return { id: "principal", handle: "stevefame", name: name, display: "@SteveFame", kind: "account",
        badge: "diamond", photo: photo, isPrincipal: true };
    }
    return { id: "principal", handle: handle, name: name, display: rawHandle ? "@" + rawHandle : "",
      kind: "account", badge: "white", photo: photo, isPrincipal: true };
  }
  function isStevePrincipal() { return getPrincipal().handle === "stevefame"; }

  /* --- Les 15 pages de la corporation (sans XchanGe). --- */
  function corporationPages() {
    var list = null;
    var b = badges();
    if (b && Array.isArray(b.STEVE_PRODUCTS) && b.STEVE_PRODUCTS.length) list = b.STEVE_PRODUCTS;
    else list = FALLBACK_CORPORATION_PAGES;
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (!p || !p.handle) continue;
      var h = normalizeHandle(p.handle);
      if (h === "xchange") continue; /* XchanGe est la 16e : le compte lui-même. */
      out.push({ handle: h, name: String(p.name || p.display || h),
        display: String(p.display || ("@" + h)), kind: "page", badge: "diamond",
        photo: String(p.photo || "") });
    }
    return out;
  }

  function makeLinked(page, seeded) {
    var principal = getPrincipal();
    return { id: "li:" + page.handle, handle: page.handle, name: page.name, display: page.display,
      kind: page.kind === "account" ? "account" : "page",
      badge: page.badge || "white", photo: page.photo || "",
      linkedAt: Date.now(), linkedBy: principal.handle,
      verifiedByPrincipal: true, seeded: seeded || null };
  }
  function validLinked(e) {
    return e && typeof e === "object" && typeof e.handle === "string" && !!normalizeHandle(e.handle);
  }
  function getLinked() {
    var raw = lsGet(LINKED_KEY);
    if (raw === null || raw === undefined) {
      /* Première ouverture : @SteveFame a déjà ses 15 pages liées. */
      if (isStevePrincipal()) {
        var seeded = corporationPages().map(function (p) { return makeLinked(p, "corporation-15"); });
        lsSet(LINKED_KEY, JSON.stringify(seeded));
        return seeded;
      }
      return [];
    }
    try {
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter(validLinked).map(function (e) {
        if (!e.id) e.id = "li:" + normalizeHandle(e.handle);
        return e;
      });
    } catch (e) { return []; }
  }
  function saveLinked(list) { return lsSet(LINKED_KEY, JSON.stringify(list)); }

  function listAll() {
    /* Le compte principal et sa page liée @SteveFame ont le même
       identifiant : les deux apparaissent (ids distincts). */
    return [getPrincipal()].concat(getLinked());
  }
  function getIdentity(handle) {
    var h = normalizeHandle(handle);
    if (!h) return null;
    var all = listAll();
    for (var i = 0; i < all.length; i++) {
      if (normalizeHandle(all[i].handle) === h) return all[i];
    }
    return null;
  }
  /* Résolution par id stable (« principal » ou « li:<handle> ») ou par
     identifiant. Le compte principal et sa page liée @SteveFame ont le
     même identifiant : seul l'id les distingue. */
  function resolveIdentity(ref) {
    ref = String(ref == null ? "" : ref).trim();
    if (!ref) return null;
    var all = listAll();
    var i;
    for (i = 0; i < all.length; i++) {
      if (all[i].id === ref) return all[i];
    }
    for (i = 0; i < all.length; i++) {
      if (normalizeHandle(all[i].handle) === normalizeHandle(ref)) return all[i];
    }
    return null;
  }
  function getActive() {
    var ref = lsGet(ACTIVE_KEY);
    var id = ref ? resolveIdentity(ref) : null;
    return id || getPrincipal();
  }
  function getActiveHandle() { return getActive().handle; }

  function fireChanged(identity) {
    try {
      if (typeof document !== "undefined" && document.dispatchEvent &&
          typeof CustomEvent !== "undefined") {
        document.dispatchEvent(new CustomEvent("xchange:identity-changed",
          { detail: { handle: identity.handle, identity: identity } }));
      }
    } catch (e) {}
  }

  /* Bascule rapide : même compte principal, même session, sans
     mot de passe ni PIN. « ref » = id stable ou identifiant. */
  function switchTo(ref) {
    var id = resolveIdentity(ref);
    if (!id) return { ok: false, error: "unknown-identity" };
    lsSet(ACTIVE_KEY, id.id);
    fireChanged(id);
    return { ok: true, identity: id };
  }

  /* Liaison : seulement avec la confirmation explicite du compte
     principal (opts.confirmPrincipal), jamais sans validation. */
  function linkIdentity(input, opts) {
    input = input || {};
    opts = opts || {};
    if (!opts.confirmPrincipal) return { ok: false, error: "confirmation-required" };
    var h = normalizeHandle(input.handle);
    if (!/^[a-z0-9][a-z0-9_]{0,29}$/.test(h)) return { ok: false, error: "invalid-handle" };
    var principal = getPrincipal();
    if (h === principal.handle) return { ok: false, error: "is-principal" };
    var linked = getLinked();
    for (var i = 0; i < linked.length; i++) {
      if (normalizeHandle(linked[i].handle) === h) return { ok: false, error: "already-linked" };
    }
    var badge = resolveBadge(h);
    if (badge === null || badge === undefined) return { ok: false, error: "handle-blocked" };
    var prod = getSteveProduct(h);
    var name = String(input.name || "").trim() || (prod ? prod.name : "") || ("@" + h);
    var entry = makeLinked({
      handle: h, name: name,
      display: prod ? prod.display : ("@" + h),
      kind: input.kind === "account" ? "account" : "page",
      badge: badge, photo: (prod && prod.photo) ? prod.photo : (typeof input.photo === "string" ? input.photo : "")
    }, null);
    linked.push(entry);
    saveLinked(linked);
    return { ok: true, identity: entry };
  }

  /* Déliaison : avec confirmation côté interface ; jamais le compte
     principal ; si c'était le compte actif, retour au principal. */
  function unlinkIdentity(ref) {
    var identity = resolveIdentity(ref);
    if (!identity) return { ok: false, error: "unknown-identity" };
    if (identity.isPrincipal) return { ok: false, error: "cannot-unlink-principal" };
    var principal = getPrincipal();
    var linked = getLinked();
    var idx = -1;
    for (var i = 0; i < linked.length; i++) {
      if (linked[i].id === identity.id ||
          normalizeHandle(linked[i].handle) === normalizeHandle(identity.handle)) { idx = i; break; }
    }
    if (idx < 0) return { ok: false, error: "unknown-identity" };
    var removed = linked.splice(idx, 1)[0];
    saveLinked(linked);
    if (getActive().id === identity.id) {
      lsSet(ACTIVE_KEY, principal.id);
      fireChanged(principal);
    }
    return { ok: true, removed: removed };
  }

  /* Relie les 15 pages de la corporation (compte @SteveFame seulement) :
     ne rajoute que celles qui manquent, ne touche pas aux autres. */
  function linkCorporationPages() {
    if (!isStevePrincipal()) return { ok: false, error: "not-steve-principal" };
    var linked = getLinked();
    var have = {};
    for (var i = 0; i < linked.length; i++) have[normalizeHandle(linked[i].handle)] = true;
    var added = [];
    var pages = corporationPages();
    for (var j = 0; j < pages.length; j++) {
      if (!have[pages[j].handle]) {
        var entry = makeLinked(pages[j], "corporation-15");
        linked.push(entry);
        added.push(entry);
      }
    }
    saveLinked(linked);
    return { ok: true, added: added, total: linked.length };
  }

  /* Auteur des nouvelles publications : le compte actif. Le compte
     principal publie comme « vous » (comportement historique) ; une
     page liée publie sous son propre identifiant, nom, photo et badge. */
  function authorForPost() {
    var a = getActive();
    if (a.isPrincipal) return { authorHandle: "vous", authorName: "", authorPhoto: "", badge: "white" };
    return { authorHandle: a.handle, authorName: a.name || "", authorPhoto: a.photo || "",
      badge: a.badge || "white" };
  }

  /* --- Rendu (HTML) : photo, nom, identifiant, badge, comme les posts. --- */
  function photoHTML(identity, cls) {
    var initial = (identity.name || identity.handle || "?").replace(/^@/, "").charAt(0).toUpperCase() || "?";
    if (identity.photo) {
      return "<img class=\"" + cls + "\" src=\"" + esc(identity.photo) + "\" alt=\"\">";
    }
    return "<span class=\"" + cls + " switch-photo-fallback\" aria-hidden=\"true\">" + esc(initial) + "</span>";
  }
  function identityCardHTML(identity, activeHandle) {
    var active = getActive();
    var isActive = identity.id === active.id;
    var kindLabel = identity.kind === "account"
      ? t("Compte", "Account") : t("Page", "Page");
    var html = "<article class=\"switch-card" + (isActive ? " switch-card-active" : "") +
      "\" data-handle=\"" + esc(identity.handle) + "\">";
    html += photoHTML(identity, "switch-photo");
    html += "<span class=\"switch-names\"><span class=\"switch-name\">" +
      esc(identity.name || identity.display || ("@" + identity.handle)) + "</span>" +
      "<span class=\"switch-handle\">" + esc(identity.display || ("@" + identity.handle)) + "</span></span>";
    html += "<span class=\"switch-badge\">" + badgeHTML(identity.badge || "white") + "</span>";
    html += "<span class=\"switch-tags\">";
    if (identity.isPrincipal) html += "<span class=\"switch-tag switch-tag-principal\">" +
      t("Compte principal", "Main account") + "</span>";
    else html += "<span class=\"switch-tag\">" + esc(kindLabel) + "</span>";
    if (isActive) html += "<span class=\"switch-tag switch-tag-active\">" +
      t("Actif", "Active") + "</span>";
    html += "</span>";
    html += "<span class=\"switch-actions\">";
    if (!isActive) {
      html += "<button type=\"button\" class=\"switch-btn\" data-switch-to=\"" +
        esc(identity.id) + "\">" + t("Basculer", "Switch") + "</button>";
    }
    if (!identity.isPrincipal) {
      html += "<button type=\"button\" class=\"switch-btn switch-btn-quiet\" data-switch-unlink=\"" +
        esc(identity.id) + "\">" + t("Retirer", "Remove") + "</button>";
    }
    html += "</span></article>";
    return html;
  }
  function identitiesHTML(list, activeHandle, langCode) {
    var out = "";
    for (var i = 0; i < list.length; i++) out += identityCardHTML(list[i], activeHandle);
    return out;
  }

  /* --- Page Switch : liste, formulaire de liaison, boutons. --- */
  function showMessage(doc, key, kind) {
    var m = doc.getElementById("switch-message");
    if (!m) return;
    var msgs = {
      "switched": t("Compte actif : ", "Active account: "),
      "linked": t("Compte / page lié(e) : ", "Account / page linked: "),
      "unlinked": t("Compte / page retiré(e) : ", "Account / page removed: "),
      "corporation": t("Pages de la corporation reliées.", "Corporation pages linked."),
      "confirmation-required": t("Cochez la confirmation du compte principal pour lier ce compte / cette page.", "Check the main account confirmation to link this account / page."),
      "invalid-handle": t("Identifiant invalide : lettres, chiffres et _ seulement.", "Invalid handle: letters, numbers and _ only."),
      "is-principal": t("C'est déjà votre compte principal.", "That is already your main account."),
      "already-linked": t("Ce compte / cette page est déjà lié(e).", "This account / page is already linked."),
      "handle-blocked": t("Identifiant bloqué, réservé ou invalide. Pour demander la vérification / le déblocage, écrivez à famesoftwaresupport@gmail.com.", "Handle blocked, reserved or invalid. To request verification / unblocking, write to famesoftwaresupport@gmail.com."),
      "cannot-unlink-principal": t("Le compte principal ne peut pas être retiré.", "The main account cannot be removed."),
      "unknown-identity": t("Compte / page inconnu(e).", "Unknown account / page."),
      "not-steve-principal": t("Les pages de la corporation ne se relient qu'au compte @SteveFame.", "Corporation pages only link to the @SteveFame account.")
    };
    var text = msgs[key] || key;
    m.textContent = text;
    m.setAttribute("data-kind", kind || "info");
  }
  function renderSwitchPage(doc) {
    doc = doc || (typeof document !== "undefined" ? document : null);
    if (!doc) return;
    var listEl = doc.getElementById("switch-list");
    var activeEl = doc.getElementById("switch-active");
    var active = getActive();
    if (activeEl) {
      activeEl.innerHTML = identityCardHTML(active, active.handle);
    }
    if (listEl) {
      var all = listAll();
      listEl.innerHTML = all.length ? identitiesHTML(all, active.handle, lang()) :
        "<p class=\"switch-empty\">" + t("Aucun compte lié pour l'instant.", "No linked account yet.") + "</p>";
    }
    var corpBtn = doc.getElementById("switch-link-corporation");
    if (corpBtn) corpBtn.hidden = !isStevePrincipal();
    if (listEl && !listEl.__switchBound) {
      listEl.__switchBound = true;
      listEl.addEventListener("click", function (ev) {
        var tgt = ev && ev.target;
        if (!tgt) return;
        var to = tgt.getAttribute ? tgt.getAttribute("data-switch-to") : null;
        var un = tgt.getAttribute ? tgt.getAttribute("data-switch-unlink") : null;
        if (to) {
          var r = switchTo(to);
          if (r.ok) { renderSwitchPage(doc); renderActiveChip(doc); showMessage(doc, "switched", "ok"); }
          else showMessage(doc, r.error, "error");
        } else if (un) {
          var id = resolveIdentity(un);
          var label = id ? (id.name + " (" + (id.display || ("@" + id.handle)) + ")") : un;
          var ok = true;
          try {
            if (typeof window !== "undefined" && typeof window.confirm === "function") {
              ok = window.confirm(t("Retirer ", "Remove ") + label +
                t(" de vos comptes liés ? Il ne sera pas supprimé, seulement délié de votre compte principal.",
                  " from your linked accounts? It will not be deleted, only unlinked from your main account."));
            }
          } catch (e) { ok = true; }
          if (!ok) return;
          var r2 = unlinkIdentity(un);
          if (r2.ok) { renderSwitchPage(doc); renderActiveChip(doc); showMessage(doc, "unlinked", "ok"); }
          else showMessage(doc, r2.error, "error");
        }
      });
    }
    var form = doc.getElementById("switch-add-form");
    if (form && !form.__switchBound) {
      form.__switchBound = true;
      form.addEventListener("submit", function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        var handleEl = doc.getElementById("switch-add-handle");
        var nameEl = doc.getElementById("switch-add-name");
        var kindEl = doc.getElementById("switch-add-kind");
        var confirmEl = doc.getElementById("switch-add-confirm");
        var r = linkIdentity({
          handle: handleEl ? handleEl.value : "",
          name: nameEl ? nameEl.value : "",
          kind: kindEl ? kindEl.value : "page",
          photo: ""
        }, { confirmPrincipal: !!(confirmEl && confirmEl.checked) });
        if (r.ok) {
          if (handleEl) handleEl.value = "";
          if (nameEl) nameEl.value = "";
          if (confirmEl) confirmEl.checked = false;
          renderSwitchPage(doc);
          renderActiveChip(doc);
          showMessage(doc, "linked", "ok");
        } else {
          showMessage(doc, r.error, "error");
        }
      });
    }
    if (corpBtn && !corpBtn.__switchBound) {
      corpBtn.__switchBound = true;
      corpBtn.addEventListener("click", function () {
        var r = linkCorporationPages();
        if (r.ok) { renderSwitchPage(doc); renderActiveChip(doc); showMessage(doc, "corporation", "ok"); }
        else showMessage(doc, r.error, "error");
      });
    }
  }

  /* --- Pastille du compte actif dans l'en-tête, sur toutes les pages. --- */
  function renderActiveChip(doc) {
    doc = doc || (typeof document !== "undefined" ? document : null);
    if (!doc || typeof doc.querySelector !== "function") return;
    var header = doc.querySelector(".header-inner");
    if (!header) return;
    var old = doc.querySelector("[data-switch-chip]");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var a = getActive();
    var chip;
    try {
      chip = doc.createElement("a");
    } catch (e) { return; }
    chip.setAttribute("class", "xchange-active-identity");
    chip.setAttribute("href", "switch.html");
    chip.setAttribute("data-switch-chip", "1");
    chip.setAttribute("title", t("Compte actif — changer de compte (Switch)", "Active account — switch account (Switch)"));
    var name = a.name || a.display || ("@" + a.handle);
    var inner = photoHTML(a, "switch-chip-photo") +
      "<span class=\"switch-chip-names\"><span class=\"switch-chip-name\">" + esc(name) + "</span>" +
      "<span class=\"switch-chip-handle\">" + esc(a.display || ("@" + a.handle)) + "</span></span>" +
      "<span class=\"switch-chip-badge\">" + badgeHTML(a.badge || "white") + "</span>";
    try { chip.innerHTML = inner; } catch (e) { return; }
    var anchor = header.querySelector(".nav-toggle");
    try {
      if (anchor) header.insertBefore(chip, anchor);
      else header.appendChild(chip);
    } catch (e) {}
  }

  function init(doc) {
    doc = doc || (typeof document !== "undefined" ? document : null);
    if (!doc) return;
    renderActiveChip(doc);
    try {
      if (doc.body && doc.body.getAttribute &&
          doc.body.getAttribute("data-page") === "switch") renderSwitchPage(doc);
    } catch (e) {}
    try {
      if (typeof document !== "undefined" && document.addEventListener &&
          !doc.__switchListenerBound) {
        doc.__switchListenerBound = true;
        document.addEventListener("xchange:identity-changed", function () {
          renderActiveChip(doc);
          try {
            if (doc.body && doc.body.getAttribute &&
                doc.body.getAttribute("data-page") === "switch") renderSwitchPage(doc);
          } catch (e) {}
        });
      }
    } catch (e) {}
  }

  var api = {
    VERSION: VERSION,
    LINKED_KEY: LINKED_KEY,
    ACTIVE_KEY: ACTIVE_KEY,
    CORPORATION_PAGES_COUNT: 15,
    normalizeHandle: normalizeHandle,
    getPrincipal: getPrincipal,
    isStevePrincipal: isStevePrincipal,
    corporationPages: corporationPages,
    getLinked: getLinked,
    listAll: listAll,
    getIdentity: getIdentity,
    resolveIdentity: resolveIdentity,
    getActive: getActive,
    getActiveHandle: getActiveHandle,
    switchTo: switchTo,
    linkIdentity: linkIdentity,
    unlinkIdentity: unlinkIdentity,
    linkCorporationPages: linkCorporationPages,
    authorForPost: authorForPost,
    badgeHTML: badgeHTML,
    identitiesHTML: identitiesHTML,
    identityCardHTML: identityCardHTML,
    renderSwitchPage: renderSwitchPage,
    renderActiveChip: renderActiveChip,
    init: init
  };

  if (typeof window !== "undefined") window.XchanGeSwitch = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () { init(); });
    } else {
      init();
    }
  }
})();
