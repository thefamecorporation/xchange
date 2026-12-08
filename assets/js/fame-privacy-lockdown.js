/* fame-privacy-lockdown.js — Verrouillage vie privée XchanGe v1.0.0 (8 déc. 2026).
   Ordre de Steve : bloquer sur XchanGe tout accès aux informations
   personnelles des utilisateurs, même pour le compte créateur de Steve.
   Ce module est PARTAGÉ et RÉUTILISABLE : même règle sur les 7 applications.
   Usage navigateur : window.FamePrivacyLockdown. Usage Node (tests) : require().
 *
 * RÈGLE DE PORTÉE — écrite noir sur blanc, aucune exception :
 * - BLOQUÉ : courriel, mot de passe / PIN, téléphone / appareil,
 *   localisation précise (ville, latitude, longitude), date de naissance,
 *   contenu des messages d'autrui, informations de paiement, export de
 *   données personnelles d'autrui. Aucun accès administrateur ni créateur
 *   aux données personnelles d'autrui, même @SteveFame / compte créateur.
 *   Le rôle « owner » ne contourne RIEN côté client ; le serveur doit
 *   appliquer la même règle (voir docs/SPEC-serveur-vie-privee.md).
 * - RESTE VISIBLE (ce n'est pas du privé, c'est le produit) : nom public,
 *   identifiant, badge, photo de profil publique, posts publics. Le pays +
 *   drapeau restent sur la page personnelle seulement (déjà la règle).
 * - RESTE POSSIBLE : chacun voit et modifie SES propres informations
 *   personnelles ; statistiques agrégées anonymes (page En chiffres)
 *   sans identification.
 * - MESSAGERIE : le contenu d'une conversation n'est lisible que par ses
 *   participants (plus le message système @XchanGe, identique pour tous,
 *   qui n'est pas un échange privé).
 *
 * LIMITE HONNÊTE : ce verrouillage est côté client. Il masque, refuse et
 * journalise dans CE navigateur, mais il ne remplace pas l'application
 * côté serveur (Kit1) : un serveur qui renverrait les données d'autrui
 * ne serait pas arrêté par ce module. Le chiffrement de bout en bout
 * des données compilées (fame-compiled-data-e2ee.js) est la seconde
 * couche : même si le serveur est compromis, les données restent
 * chiffrées. Voir la spec serveur pour l'application réelle.
 * Ce module n'écrit JAMAIS de donnée personnelle en clair : le journal
 * des refus ne contient que l'horodatage, l'action et l'identifiant visé. */
(function (root, factory) {
  "use strict";
  if (typeof module !== "undefined" && module.exports) {
    module.exports = factory();
  } else {
    root.FamePrivacyLockdown = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var VERSION = "1.0.0";
  var DENIALS_KEY = "xchange-privacy-denials-v1";
  var DENIALS_MAX = 200;
  var MY_PROFILE_KEY = "xchange-my-profile-v1";
  var CREATOR_PROFILE_KEY = "xchange-creator-profile-v1";
  var CREATOR_HANDLE = "stevefame";
  var SYSTEM_HANDLE = "@XchanGe";
  var SELF_HANDLE = "__self__";

  /* Champs personnels : jamais visibles pour autrui, jamais exportés. */
  var PRIVATE_FIELDS = ["email", "password", "pin", "pin1", "pin2",
    "phone", "birthdate", "city", "location", "latitude", "longitude",
    "device", "imei", "serial", "payment", "card", "cardNumber",
    "bankAccount", "address"];
  /* Champs publics : le produit XchanGe, visibles par tous. */
  var PUBLIC_FIELDS = ["name", "handle", "badge", "photo", "cover",
    "bio", "website", "social", "posts", "followers", "following"];
  /* Le pays + drapeau : page personnelle seulement, jamais sur la carte d'autrui. */
  var OWN_PAGE_ONLY_FIELDS = ["country"];

  var MASKED_BIRTHDATE = "••/••/••••";
  var MASKED_PLACEHOLDER = "•••";

  function normHandle(h) {
    if (h === null || h === undefined) return "";
    return String(h).trim().replace(/^@/, "").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");
  }
  function normEmail(e) {
    if (e === null || e === undefined) return "";
    return String(e).trim().toLowerCase();
  }
  function storeOf(kind, store) {
    if (store) return store;
    try {
      if (kind === "session" && typeof window !== "undefined" &&
        window.sessionStorage) return window.sessionStorage;
      if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
    } catch (e) { /* stockage indisponible : on travaille sans persistance */ }
    try {
      if (typeof globalThis !== "undefined" && globalThis.localStorage) return globalThis.localStorage;
    } catch (e) {}
    return null;
  }
  function storeGet(store, key) {
    try { return store ? store.getItem(key) : null; } catch (e) { return null; }
  }
  function storeSet(store, key, value) {
    try { if (store) store.setItem(key, value); return true; } catch (e) { return false; }
  }
  function storeDel(store, key) {
    try { if (store) store.removeItem(key); } catch (e) {}
  }
  function myEmail() {
    try {
      if (typeof window !== "undefined" && window.FamePin &&
        typeof window.FamePin.getEmail === "function") {
        return window.FamePin.getEmail() || "";
      }
    } catch (e) {}
    return "";
  }
  function readOwnProfile(store) {
    try {
      var raw = storeGet(storeOf("local", store), MY_PROFILE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  /* --- Qui est connecté, ici et maintenant. --- */
  function getCurrentUser(store) {
    var email = myEmail();
    var profile = readOwnProfile(store);
    var handle = "";
    if (profile && profile.handle) handle = String(profile.handle);
    if (!handle && email) handle = String(email).split("@")[0];
    return {
      email: email,
      handle: handle,
      normalizedHandle: normHandle(handle),
      /* « Steve » côté client = l'utilisateur connecté dont le propre
         identifiant est @SteveFame. Le serveur doit confirmer le rôle
         owner ; ici, ce n'est qu'une identité locale, pas un privilège :
         isCreator ne donne AUCUN accès aux données d'autrui. */
      isCreator: normHandle(handle) === CREATOR_HANDLE
    };
  }
  function targetOf(target) {
    if (target === null || target === undefined) return { handle: "", email: "" };
    if (typeof target === "string") {
      return target.indexOf("@") !== -1 && target.indexOf("@") > 0 &&
        target.indexOf(".") !== -1
        ? { handle: "", email: target }
        : { handle: target, email: "" };
    }
    return { handle: target.handle || "", email: target.email || "" };
  }
  /* Vrai seulement si la cible EST l'utilisateur connecté. Le créateur
     n'est pas « soi-même » pour un autre utilisateur. */
  function isOwn(target, store) {
    var t = targetOf(target);
    var me = getCurrentUser(store);
    if (t.email && me.email && normEmail(t.email) === normEmail(me.email)) return true;
    if (t.handle && me.normalizedHandle &&
      normHandle(t.handle) === me.normalizedHandle) return true;
    return false;
  }
  /* La garde : données personnelles = compte connecté seulement.
     Aucun rôle, aucun badge, aucun compte créateur ne contourne. */
  function canViewPrivate(target, store) {
    return isOwn(target, store);
  }

  /* --- Masquage : jamais en clair pour autrui. --- */
  function maskEmail(email) {
    var e = String(email || "");
    var at = e.indexOf("@");
    if (at <= 0) return MASKED_PLACEHOLDER;
    return e.charAt(0) + "***@" + e.slice(at + 1);
  }
  function maskPhone(phone) {
    var p = String(phone || "").replace(/\D/g, "");
    if (!p) return "";
    if (p.length < 2) return MASKED_PLACEHOLDER;
    return "***••" + p.slice(-2);
  }
  function maskBirthdate() { return MASKED_BIRTHDATE; }
  function maskValue(field, value) {
    if (value === null || value === undefined || value === "") return "";
    switch (String(field || "").toLowerCase()) {
      case "email": return maskEmail(value);
      case "phone": return maskPhone(value);
      case "birthdate": return maskBirthdate();
      case "city":
      case "location":
      case "country":
      case "latitude":
      case "longitude": return "";
      default: return MASKED_PLACEHOLDER;
    }
  }
  function isPrivateField(field) {
    return PRIVATE_FIELDS.indexOf(String(field || "").toLowerCase()) !== -1 ||
      OWN_PAGE_ONLY_FIELDS.indexOf(String(field || "").toLowerCase()) !== -1;
  }
  /* Copie assainie d'un profil pour affichage : propre = intacte,
     autrui = champs privés masqués ou supprimés, jamais en clair. */
  function sanitizeProfile(profile, viewer, store) {
    if (!profile || typeof profile !== "object") return profile;
    var out = {};
    Object.keys(profile).forEach(function (k) { out[k] = profile[k]; });
    if (isOwn(profile, store)) return out;
    PRIVATE_FIELDS.forEach(function (f) {
      if (f === "email" && out.email) { out.email = maskEmail(out.email); return; }
      if (f === "phone" && out.phone) { out.phone = maskPhone(out.phone); return; }
      if (f === "birthdate" && out.birthdate) { out.birthdate = maskBirthdate(); return; }
      delete out[f];
    });
    OWN_PAGE_ONLY_FIELDS.forEach(function (f) { delete out[f]; });
    return out;
  }

  /* --- Journal local des tentatives refusées (sans contenu privé). --- */
  function logDenied(action, targetHandle, store) {
    var s = storeOf("local", store);
    if (!s) return null;
    var entry = {
      ts: new Date().toISOString(),
      action: String(action || "acces-refuse"),
      target: normHandle(targetHandle || "")
    };
    var list = [];
    try {
      var raw = storeGet(s, DENIALS_KEY);
      list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) list = [];
    } catch (e) { list = []; }
    list.push(entry);
    if (list.length > DENIALS_MAX) list = list.slice(list.length - DENIALS_MAX);
    storeSet(s, DENIALS_KEY, JSON.stringify(list));
    return entry;
  }
  function getDenials(store) {
    var s = storeOf("local", store);
    try {
      var raw = storeGet(s, DENIALS_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function clearDenials(store) {
    storeDel(storeOf("local", store), DENIALS_KEY);
  }

  /* --- Export : ses propres données seulement. --- */
  function guardExport(target, store) {
    if (isOwn(target, store)) return { allowed: true, reason: "" };
    var t = targetOf(target);
    logDenied("export-autrui", t.handle || t.email, store);
    return { allowed: false,
      reason: "Export refusé : les données personnelles d'autrui ne peuvent pas être exportées, même par le compte créateur." };
  }
  function exportOwnData(target, data, store) {
    var g = guardExport(target, store);
    if (!g.allowed) return { allowed: false, reason: g.reason, data: null };
    return { allowed: true, reason: "", data: data };
  }

  /* --- Messagerie : contenu lisible seulement par ses participants. --- */
  function canReadConversation(participants, store) {
    if (!Array.isArray(participants) || participants.length === 0) return false;
    var me = getCurrentUser(store);
    var onlySystem = participants.length === 1 &&
      normHandle(participants[0]) === normHandle(SYSTEM_HANDLE);
    /* Message système @XchanGe : identique pour tous, pas un échange privé. */
    if (onlySystem) return true;
    for (var i = 0; i < participants.length; i++) {
      var p = String(participants[i] || "");
      if (p === SELF_HANDLE) return true; /* « Mes notes chiffrées » : soi-même. */
      if (me.normalizedHandle && normHandle(p) === me.normalizedHandle) return true;
      if (me.email && normEmail(p) === normEmail(me.email)) return true;
    }
    logDenied("lecture-conversation-autrui",
      participants.map(function (p) { return normHandle(p); }).join(","), store);
    return false;
  }

  /* --- Révocation : efface les copies locales de données personnelles d'autrui. --- */
  function revokeOtherCopies(localStore, sessionStore) {
    var ls = storeOf("local", localStore);
    var ss = storeOf("session", sessionStore);
    var report = { stripped: [], removed: [], keptOwn: [] };
    function sweep(store) {
      if (!store) return;
      var keys = [];
      try {
        if (typeof store.key === "function" && typeof store.length === "number") {
          for (var i = 0; i < store.length; i++) keys.push(store.key(i));
        } else if (store._store) {
          keys = Object.keys(store._store);
        }
      } catch (e) { return; }
      keys.forEach(function (key) {
        if (!key || key.indexOf("xchange-") !== 0) return;
        var isProfileKey = key.indexOf("profile") !== -1 ||
          key === CREATOR_PROFILE_KEY || key === MY_PROFILE_KEY;
        if (!isProfileKey) return;
        var raw = storeGet(store, key);
        if (!raw) return;
        var obj = null;
        try { obj = JSON.parse(raw); } catch (e) { return; }
        if (!obj || typeof obj !== "object") return;
        if (isOwn(obj, store)) { report.keptOwn.push(key); return; }
        var clean = sanitizeProfile(obj, null, store);
        var hadPrivate = PRIVATE_FIELDS.some(function (f) {
          return obj[f] !== undefined && obj[f] !== "" && obj[f] !== null;
        }) || OWN_PAGE_ONLY_FIELDS.some(function (f) { return !!obj[f]; });
        if (hadPrivate) {
          storeSet(store, key, JSON.stringify(clean));
          report.stripped.push(key);
        }
      });
    }
    sweep(ls);
    sweep(ss);
    return report;
  }

  /* --- Application à la page : masque les champs privés d'autrui. --- */
  var CREATOR_PRIVATE_IDS = [
    { id: "creator-city", field: "city" },
    { id: "creator-phone", field: "phone" },
    { id: "creator-birthdate", field: "birthdate" },
    { id: "creator-email", field: "email" }
  ];
  var CREATOR_COUNTRY_IDS = ["creator-country", "creator-country-info"];
  function applyToPage(doc) {
    var d = doc || (typeof document !== "undefined" ? document : null);
    var report = { masked: [], clearedCountry: [], hidden: [], viewerIsCreator: false };
    if (!d || typeof d.getElementById !== "function") return report;
    var me = getCurrentUser();
    report.viewerIsCreator = !!me.isCreator;
    /* Carte créateur : ville / téléphone / naissance / courriel de Steve
       visibles seulement si c'est Steve lui-même qui regarde. */
    CREATOR_PRIVATE_IDS.forEach(function (spec) {
      var el = d.getElementById(spec.id);
      if (!el) return;
      if (me.isCreator) return;
      var current = el.textContent || "";
      if (current) {
        el.textContent = maskValue(spec.field, current);
        report.masked.push(spec.id);
      }
      if (el.setAttribute) el.setAttribute("data-privacy-masked", "1");
    });
    /* Pays + drapeau : page personnelle seulement — jamais sur la carte d'autrui. */
    CREATOR_COUNTRY_IDS.forEach(function (id) {
      var el = d.getElementById(id);
      if (!el) return;
      if (me.isCreator) return;
      if ((el.textContent || "").trim() || (el.innerHTML || "").trim()) {
        el.textContent = "";
        if (el.innerHTML !== undefined) el.innerHTML = "";
        report.clearedCountry.push(id);
      }
    });
    /* Bouton « Modifier le profil de Steve Fame » : Steve seulement. */
    var editBtn = d.getElementById("edit-creator-profile-btn");
    if (editBtn && !me.isCreator) {
      editBtn.hidden = true;
      report.hidden.push("edit-creator-profile-btn");
    }
    /* Attributs génériques : data-privacy-owner + data-privacy-field. */
    if (typeof d.querySelectorAll === "function") {
      var nodes = d.querySelectorAll("[data-privacy-owner]");
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var owner = n.getAttribute ? n.getAttribute("data-privacy-owner") : "";
        if (isOwn(owner)) continue;
        var field = n.getAttribute ? n.getAttribute("data-privacy-field") : "";
        var val = n.textContent || "";
        if (val) {
          n.textContent = maskValue(field, val);
          report.masked.push(field + "@" + normHandle(owner));
        }
        if (n.setAttribute) n.setAttribute("data-privacy-masked", "1");
      }
    }
    return report;
  }
  function initPage() {
    if (typeof document === "undefined") return;
    function run() {
      applyToPage(document);
      /* xchange-profile-edit.js remplit les cartes après coup : on
         re-masque à chaque changement du DOM (sans boucle infinie —
         on ne touche que les champs privés d'autrui). */
      if (typeof MutationObserver !== "undefined" && document.body) {
        var pending = false;
        var obs = new MutationObserver(function () {
          if (pending) return;
          pending = true;
          setTimeout(function () { pending = false; applyToPage(document); }, 50);
        });
        obs.observe(document.body, { childList: true, subtree: true, characterData: true });
      }
    }
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", run);
    } else {
      run();
    }
  }
  if (typeof document !== "undefined") initPage();

  return {
    VERSION: VERSION,
    DENIALS_KEY: DENIALS_KEY,
    PRIVATE_FIELDS: PRIVATE_FIELDS,
    PUBLIC_FIELDS: PUBLIC_FIELDS,
    OWN_PAGE_ONLY_FIELDS: OWN_PAGE_ONLY_FIELDS,
    SCOPE_RULE_FR: "BLOQUÉ : courriel, mot de passe / PIN, téléphone / appareil, localisation précise, date de naissance, contenu des messages d'autrui, informations de paiement, export de données personnelles d'autrui — aucun accès administrateur ni créateur, même @SteveFame. RESTE VISIBLE : nom public, identifiant, badge, photo de profil publique, posts publics ; pays + drapeau sur la page personnelle seulement. RESTE POSSIBLE : chacun voit et modifie SES propres informations ; statistiques agrégées anonymes.",
    normHandle: normHandle,
    normEmail: normEmail,
    getCurrentUser: getCurrentUser,
    isOwn: isOwn,
    canViewPrivate: canViewPrivate,
    maskEmail: maskEmail,
    maskPhone: maskPhone,
    maskBirthdate: maskBirthdate,
    maskValue: maskValue,
    isPrivateField: isPrivateField,
    sanitizeProfile: sanitizeProfile,
    logDenied: logDenied,
    getDenials: getDenials,
    clearDenials: clearDenials,
    guardExport: guardExport,
    exportOwnData: exportOwnData,
    canReadConversation: canReadConversation,
    revokeOtherCopies: revokeOtherCopies,
    applyToPage: applyToPage
  };
});
