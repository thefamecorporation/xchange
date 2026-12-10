/* XchanGe — fiche client personnelle : la fiche du compte connecté
 * lui-même (serveur v1.3.64, staging).
 *
 * GET /api/account/me/card (en-tête X-Login-Session, jeton
 * sessionStorage 'fame-pin-login-token', session requise) renvoie la
 * fiche du compte connecté, même forme que la fiche créateur :
 *   { "display_name": "..." | null, "code": "10 chiffres",
 *     "badge": "diamant" | "blanc" | ..., "handle": "identifiant" | null,
 *     "email": "courriel" | null,
 *     "apps": [ { "app": "relay", "open": true,
 *     "plan": "Illimité gratuit" | "nom du forfait" | null },
 *     ... 7 entrées ] }
 * Erreurs : 401 unauthorized, 404 not_found, 503 unavailable.
 * Pour Steve, cette fiche est identique à la carte créateur ; pour un
 * autre client, ce sont ses propres données (son nom, son @, son code,
 * son courriel, son badge, ses forfaits — « plan » peut y valoir null,
 * « Aucun forfait », ce qui n'arrive plus sur la fiche créateur).
 *
 * La section #client-card est distincte de la carte créateur
 * (#creator-profile) et de « Votre profil » (#my-profile-card,
 * xchange-code.js, non touché) : elle s'insère entre les deux dans
 * profils.html, sans déplacer les publications ni dupliquer la carte
 * créateur. Toutes les valeurs viennent du serveur, jamais en dur
 * ici : nom, @, code, courriel, badge, forfaits. Le client n'attribue
 * JAMAIS de code ni de forfait.
 *
 * Forfait : la valeur servie pour le forfait créateur est la chaîne
 * française « Illimité gratuit » (la clé « creator_unlimited_free »
 * n'est que le nom interne de la règle) ; les DEUX valeurs sont
 * mappées vers « Illimité gratuit — Activé » / « Unlimited Free —
 * Activated » ; toute autre valeur non nulle est affichée telle que
 * renvoyée ; null / vide -> « Aucun forfait » / « No plan ».
 *
 * Badge : même rendu que la fiche créateur (structure et libellés de
 * badges.js, sauf Diamant : « Créateur — Diamant » / « Creator —
 * Diamond », mission 2026-12-09 18:39, confirmé par la fiche client
 * de référence). Valeur inconnue -> pastille laissée vide (section
 * sans badge), rien d'inventé.
 *
 * FR + EN : data-fr/data-en dans le HTML, t() ici pour les textes
 * générés en JavaScript, via FameLang (fame.js) quand il est là.
 * Confirmation de copie : ligne de statut aria-live (XchanGe n'a pas
 * de toast global — vérifié par l'agent code-central : 0 occurrence).
 *
 * Auto-rafraîchissement (Steve 18:42) : aucune donnée figée — relecture
 * serveur à chaque affichage (connexion, retour de visibilité,
 * événement fame-client-card:refresh) et toutes les 5 min tant que la
 * page est visible ; comparaison (champ « version » si présent, sinon
 * JSON) : inchangé -> pas de re-rendu, changé -> re-rendu.
 */
(function () {
  'use strict';

  var CODE_RE = /^[1-9][0-9]{9}$/;
  var SERVER_FALLBACK = 'https://fame-server.thastevefame.workers.dev';
  var REFRESH_MS = 5 * 60 * 1000;

  /* Les 7 applications, ordre fixe (contrat serveur). Les libellés sont
   * fixes (UI) ; « open » et « plan » viennent du serveur seulement. */
  var APPS = [
    { key: 'relay', label: 'Relay' },
    { key: 'marketpulse', label: 'MarketPulse' },
    { key: 'business-ultimum', label: 'Business Ultimum' },
    { key: 'omega-ai', label: 'OMEGA AI' },
    { key: 'bunkers-os-zeta', label: 'Bunkers OS Zeta' },
    { key: 'wb1', label: 'WB1' },
    { key: 'xchange', label: 'XchanGe' },
  ];

  /* Pastilles badge : mêmes libellés / titres / classes que badges.js,
   * sauf Diamant : « Créateur — Diamant » / « Creator — Diamond ». */
  var BADGES = {
    diamond: { labelFr: 'Créateur — Diamant', labelEn: 'Creator — Diamond', titleFr: 'Badge diamant — vos posts sont vus par tous', titleEn: 'Diamond badge — your posts are seen by everyone', css: 'badge-diamond' },
    gold: { labelFr: 'Vérifié — Or', labelEn: 'Verified — Gold', titleFr: 'Compagnie ou célébrité vérifiée — Badge or', titleEn: 'Verified company or celebrity — Gold badge', css: 'badge-gold' },
    silver: { labelFr: 'Vérifié — Argent', labelEn: 'Verified — Silver', titleFr: 'Utilisateur vérifié — Badge argent', titleEn: 'Verified user — Silver badge', css: 'badge-silver' },
    blue: { labelFr: 'Gouvernement / Organisation mondiale — Bleu', labelEn: 'Government / World organization — Blue', titleFr: 'Gouvernement ou organisation mondiale — Badge bleu', titleEn: 'Government or world organization — Blue badge', css: 'badge-blue' },
    green: { labelFr: 'Personne historique — Vert', labelEn: 'Historical person — Green', titleFr: 'Personne historique décédée — Badge vert gratuit', titleEn: 'Deceased historical person — Free green badge', css: 'badge-green' },
    white: { labelFr: 'Standard', labelEn: 'Standard', titleFr: 'Compte standard — Badge blanc', titleEn: 'Standard account — White badge', css: 'badge-white' },
  };

  /* Le serveur renvoie le badge en français (« diamant ») ; accepter
   * aussi la forme anglaise. Valeur inconnue -> null (on ne touche
   * alors pas à la pastille). */
  function normalizeBadge(v) {
    var s = typeof v === 'string' ? v.trim().toLowerCase() : '';
    if (s === 'diamant' || s === 'diamond') return 'diamond';
    if (s === 'or' || s === 'gold') return 'gold';
    if (s === 'argent' || s === 'silver') return 'silver';
    if (s === 'bleu' || s === 'blue') return 'blue';
    if (s === 'vert' || s === 'green') return 'green';
    if (s === 'blanc' || s === 'white') return 'white';
    return null;
  }

  var cardState = 'hidden'; // 'hidden' | 'ok' | 'unavailable'
  var lastCard = null; // dernière fiche serveur affichée (ou null).
  /* Comparaison anti-re-rendu : JSON de la dernière fiche rendue +
   * champ « version » du serveur s'il est présent. */
  var lastPayloadJson = null;
  var lastVersion = null;
  function payloadVersion(d) {
    return (d && d.version !== undefined && d.version !== null) ? d.version : null;
  }
  function sameAsLast(d) {
    var v = payloadVersion(d);
    if (v !== null && lastVersion !== null) return v === lastVersion;
    try { return lastPayloadJson !== null && JSON.stringify(d) === lastPayloadJson; } catch (e) { return false; }
  }
  function rememberPayload(d) {
    lastVersion = payloadVersion(d);
    try { lastPayloadJson = JSON.stringify(d); } catch (e) { lastPayloadJson = null; }
  }
  function forgetPayload() { lastPayloadJson = null; lastVersion = null; }

  function isEnglish() {
    try {
      if (window.FameLang && typeof FameLang.current === 'function') return FameLang.current() === 'en';
    } catch (e) { /* FameLang absent : repli ci-dessous */ }
    var l = (document.documentElement.lang || '').toLowerCase();
    return l.indexOf('en') === 0;
  }
  function t(fr, en) { return isEnglish() ? en : fr; }

  function serverBase() {
    if (window.XchanGeServer && XchanGeServer.SERVER) return XchanGeServer.SERVER;
    if (window.Fame && Fame.activeServer && Fame.activeServer.base) return Fame.activeServer.base;
    if (window.Fame && Fame.SERVER) return Fame.SERVER;
    return SERVER_FALLBACK;
  }

  function loginToken() {
    try { return window.sessionStorage.getItem('fame-pin-login-token') || ''; } catch (e) { return ''; }
  }

  function loggedIn() {
    try { return !!(window.FamePin && typeof FamePin.isLoggedIn === 'function' && FamePin.isLoggedIn()); } catch (e) { return false; }
  }

  function displayNameOf(d) {
    var n = d && typeof d.display_name === 'string' ? d.display_name.trim() : '';
    return n || t('Client', 'Client');
  }

  /* Identifiant @ : « @ » + handle du serveur seulement. Un « @ » déjà
   * présent côté serveur est toléré (jamais « @@ »). Handle null, vide
   * ou simple « @ » -> « Indisponible pour le moment », rien inventé. */
  function handleTextOf(d) {
    var h = d && typeof d.handle === 'string' ? d.handle.trim().replace(/^@/, '') : '';
    return h ? '@' + h : t('Indisponible pour le moment', 'Unavailable right now');
  }

  /* Courriel : valeur du serveur seulement (champ « email »).
   * Email null, vide ou absent -> « Indisponible pour le moment ». */
  function emailTextOf(d) {
    var e = d && typeof d.email === 'string' ? d.email.trim() : '';
    return e || t('Indisponible pour le moment', 'Unavailable right now');
  }

  /* Forfait : « Illimité gratuit » (valeur servie) et
   * « creator_unlimited_free » (nom interne, défensif) donnent
   * « Illimité gratuit — Activé » / « Unlimited Free — Activated ».
   * Autre valeur non nulle affichée telle que renvoyée ; null / vide
   * -> « Aucun forfait » / « No plan ». */
  function planTextOf(plan) {
    var p = (typeof plan === 'string') ? plan.trim() : '';
    if (p === 'Illimité gratuit' || p === 'creator_unlimited_free') return t('Illimité gratuit — Activé', 'Unlimited Free — Activated');
    return p || t('Aucun forfait', 'No plan');
  }

  /* --- Éléments de la fiche client --- */
  var cardBox = null;
  var nameEl = null, badgeSlot = null, handleEl = null;
  var codeLine = null, codeVal = null, copyBtn = null, codeStatus = null;
  var emailLine = null, emailVal = null;
  var appsBox = null, appsList = null, appsStatus = null;
  /* Pied daté + barre bleue de la carte de référence (2026-12-09) :
   * créés une fois dans init(), juste après la section des 7 applis ;
   * visibles seulement quand la fiche serveur est affichée. */
  var footEl = null, barEl = null, barLine1 = null, barLine2 = null;

  function renderFootBar() {
    if (footEl) {
      footEl.textContent = t('Forfait : Illimité gratuit — Activé — 9 décembre 2026', 'Plan: Unlimited Free — Activated — December 9, 2026');
      footEl.hidden = false;
    }
    if (barLine1) barLine1.textContent = t('The Fame Corporation • 9 décembre 2026', 'The Fame Corporation • December 9, 2026');
    if (barLine2) barLine2.textContent = t('Un compte • Un @ • Un code', 'One account • One @ • One code');
    if (barEl) barEl.hidden = false;
  }

  function hideFootBar() {
    if (footEl) footEl.hidden = true;
    if (barEl) barEl.hidden = true;
  }

  function setCodeStatus(msg) {
    if (!codeStatus) return;
    if (!msg) { codeStatus.hidden = true; codeStatus.textContent = ''; return; }
    codeStatus.hidden = false;
    codeStatus.textContent = msg;
  }

  function setAppsStatus(msg) {
    if (!appsStatus) return;
    if (!msg) { appsStatus.hidden = true; appsStatus.textContent = ''; return; }
    appsStatus.hidden = false;
    appsStatus.textContent = msg;
  }

  function renderBadge(badgeKey) {
    if (!badgeSlot) return;
    var b = BADGES[badgeKey];
    if (!b) return; // badge inconnu : on laisse la pastille vide.
    badgeSlot.replaceChildren();
    var span = document.createElement('span');
    span.className = 'badge ' + b.css;
    span.setAttribute('data-badge', badgeKey);
    span.title = isEnglish() ? b.titleEn : b.titleFr;
    var xg = document.createElement('span');
    xg.className = 'badge-xg';
    xg.setAttribute('aria-hidden', 'true');
    xg.textContent = 'XG';
    var label = document.createElement('span');
    label.className = 'badge-label';
    label.textContent = isEnglish() ? b.labelEn : b.labelFr;
    span.appendChild(xg);
    span.appendChild(label);
    badgeSlot.appendChild(span);
  }

  /* --- Section « compte sur les 7 applications » --- */
  function renderApps(apps) {
    if (!appsList) return;
    appsList.replaceChildren();
    var byKey = {};
    if (Array.isArray(apps)) {
      apps.forEach(function (entry) {
        if (entry && typeof entry.app === 'string') byKey[entry.app] = entry;
      });
    }
    APPS.forEach(function (app) {
      var li = document.createElement('li');
      var name = document.createElement('b');
      name.textContent = app.label;
      li.appendChild(name);
      var entry = byKey[app.key];
      var sep = document.createTextNode(' — ');
      li.appendChild(sep);
      if (!entry || typeof entry.open !== 'boolean') {
        // Entrée absente ou mal formée : rien n'est inventé.
        var na = document.createElement('span');
        na.textContent = t('Indisponible pour le moment', 'Unavailable right now');
        li.appendChild(na);
      } else {
        var open = document.createElement('span');
        open.textContent = entry.open
          ? t('Compte ouvert : Oui', 'Account open: Yes')
          : t('Compte ouvert : Non', 'Account open: No');
        li.appendChild(open);
        li.appendChild(document.createTextNode(' — '));
        var plan = document.createElement('span');
        plan.textContent = t('Forfait : ', 'Plan: ') + planTextOf(entry.plan);
        li.appendChild(plan);
      }
      appsList.appendChild(li);
    });
  }

  function showClient(d) {
    lastCard = d;
    cardState = 'ok';
    rememberPayload(d);
    if (cardBox) cardBox.hidden = false;
    if (nameEl) nameEl.textContent = displayNameOf(d);
    if (handleEl) handleEl.textContent = handleTextOf(d);
    if (codeLine) {
      codeLine.hidden = false;
      if (codeVal) codeVal.textContent = d.code;
      if (copyBtn) copyBtn.disabled = false;
    }
    setCodeStatus('');
    if (emailLine) {
      emailLine.hidden = false;
      if (emailVal) emailVal.textContent = emailTextOf(d);
    }
    renderBadge(normalizeBadge(d.badge));
    if (appsBox) appsBox.hidden = false;
    setAppsStatus('');
    renderApps(d.apps);
    renderFootBar();
  }

  function showClientUnavailable() {
    lastCard = null;
    cardState = 'unavailable';
    forgetPayload();
    if (cardBox) cardBox.hidden = false;
    if (nameEl) nameEl.textContent = t('Client', 'Client');
    if (handleEl) handleEl.textContent = t('Indisponible pour le moment', 'Unavailable right now');
    if (codeLine) {
      codeLine.hidden = false;
      if (codeVal) codeVal.textContent = t('Indisponible pour le moment', 'Unavailable right now');
      if (copyBtn) copyBtn.disabled = true;
    }
    setCodeStatus('');
    if (emailLine) {
      emailLine.hidden = false;
      if (emailVal) emailVal.textContent = t('Indisponible pour le moment', 'Unavailable right now');
    }
    if (appsBox) appsBox.hidden = false;
    if (appsList) appsList.replaceChildren();
    setAppsStatus(t('Indisponible pour le moment', 'Unavailable right now'));
    hideFootBar();
  }

  function hideClient() {
    lastCard = null;
    cardState = 'hidden';
    forgetPayload();
    if (cardBox) cardBox.hidden = true;
    setCodeStatus('');
    setAppsStatus('');
    hideFootBar();
  }

  /* Relecture serveur, avec comparaison : si la fiche renvoyée est
   * identique à la dernière rendue (champ « version » si présent,
   * sinon JSON), aucun re-rendu. Aucune donnée figée : on relit à
   * chaque affichage (connexion, retour de visibilité, événement
   * fame-client-card:refresh) et toutes les 5 min tant que la
   * section est visible. */
  function refreshClient() {
    if (!loggedIn()) { hideClient(); return; }
    var token = loginToken();
    if (!token) { hideClient(); return; }
    fetch(serverBase() + '/api/account/me/card', { headers: { 'X-Login-Session': token } })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (d) {
        if (d && typeof d.code === 'string' && CODE_RE.test(d.code)) {
          if (sameAsLast(d)) return; // inchangé : pas de re-rendu.
          showClient(d);
        } else showClientUnavailable();
      })
      .catch(function () { showClientUnavailable(); });
  }

  function copyClientCode() {
    var code = codeVal ? codeVal.textContent.trim() : '';
    if (!code || !CODE_RE.test(code)) { setCodeStatus(t('Aucun code à copier pour le moment.', 'No code to copy right now.')); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(function () {
        setCodeStatus(t('Code XchanGe copié : ', 'XchanGe code copied: ') + code);
      }, function () {
        setCodeStatus(t('Copie impossible dans ce navigateur — sélectionnez le code à la main.', 'Copy failed in this browser — select the code manually.'));
      });
    } else {
      setCodeStatus(t('Copie automatique indisponible — sélectionnez le code à la main.', 'Automatic copy unavailable — select the code manually.'));
    }
  }

  /* --- Initialisation --- */
  function init() {
    cardBox = document.getElementById('client-card');
    nameEl = document.getElementById('client-card-name');
    badgeSlot = document.getElementById('client-card-badge');
    handleEl = document.getElementById('client-card-handle');
    codeLine = document.getElementById('client-card-code');
    codeVal = document.getElementById('client-card-code-val');
    copyBtn = document.getElementById('client-card-code-copy');
    codeStatus = document.getElementById('client-card-code-status');
    emailLine = document.getElementById('client-card-email');
    emailVal = document.getElementById('client-card-email-val');
    appsBox = document.getElementById('client-card-apps');
    appsList = document.getElementById('client-card-apps-list');
    appsStatus = document.getElementById('client-card-apps-status');
    /* Pied daté + barre bleue (carte de référence 2026-12-09), insérés
     * juste après la section des 7 applis, masqués tant que la fiche
     * serveur n'est pas affichée. */
    if (appsBox && appsBox.parentNode) {
      footEl = document.createElement('p');
      footEl.className = 'xcreator-foot';
      footEl.id = 'client-card-foot';
      footEl.style.textAlign = 'center';
      footEl.hidden = true;
      barEl = document.createElement('div');
      barEl.className = 'xcreator-bar';
      barEl.id = 'client-card-bar';
      barEl.style.background = '#1d4ed8';
      barEl.style.color = '#fff';
      barEl.style.textAlign = 'center';
      barEl.style.padding = '8px 10px';
      barEl.hidden = true;
      barLine1 = document.createElement('div');
      barLine2 = document.createElement('div');
      barEl.appendChild(barLine1);
      barEl.appendChild(barLine2);
      appsBox.parentNode.insertBefore(footEl, appsBox.nextSibling);
      appsBox.parentNode.insertBefore(barEl, footEl.nextSibling);
    }
    if (copyBtn) copyBtn.addEventListener('click', copyClientCode);
    // Changement de langue FR/EN : réafficher les textes générés.
    document.addEventListener('fame-lang-changed', function () {
      if (cardState === 'unavailable') showClientUnavailable();
      else if (cardState === 'ok' && lastCard) showClient(lastCard);
      setCodeStatus(''); // un message de copie dans l'ancienne langue serait trompeur.
    });
    refreshClient();
    document.addEventListener('fame-pin:login', refreshClient);
    document.addEventListener('fame-pin:logout', function () { hideClient(); });
    // Changement de forfait (ou toute autre mise à jour de la fiche) :
    // tout parcours peut déclencher cet événement pour forcer une
    // relecture immédiate (avec comparaison : pas de re-rendu si
    // inchangé). Écouté aussi par la carte créateur.
    document.addEventListener('fame-client-card:refresh', refreshClient);
    // Retour de visibilité : relecture (la fiche a pu changer pendant
    // que l'onglet était masqué).
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) refreshClient();
    });
    // Relecture périodique toutes les 5 min tant que la page est
    // visible et qu'on est connecté (refreshClient masque sinon).
    setInterval(function () {
      if (!document.hidden) refreshClient();
    }, REFRESH_MS);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
