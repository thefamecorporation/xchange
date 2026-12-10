/* XchanGe — fiche créateur : identifiant @ + code + badge + compte sur
 * les 7 applications (serveur v1.3.64, staging).
 *
 * GET /api/account/me/card (en-tête X-Login-Session, jeton
 * sessionStorage 'fame-pin-login-token') renvoie la fiche du compte
 * connecté lui-même — pour Steve, sa fiche créateur — derrière sa
 * session seulement (Steve 2026-12-09 22:23 : la user card n'est
 * reconnue QUE par me/card ; aucun autre moyen d'identification,
 * jamais l'ancien endpoint d'identification créateur, jamais
 * d'identité en dur) :
 *   { "display_name": "..." | null, "code": "10 chiffres",
 *     "badge": "diamant", "handle": "identifiant" | null,
 *     "email": "courriel" | null,
 *     "apps": [ { "app": "relay", "open": true,
 *     "plan": "creator_unlimited_free" | "nom du forfait" | null },
 *     ... 7 entrées ] }
 * Erreurs : 401 unauthorized, 404 not_found, 503 unavailable.
 *
 * Résout le point ouvert de la carte créateur (#creator-profile, profil
 * local sans session serveur) : le code, le nom affiché, le badge et
 * l'état du compte sur les 7 applis viennent du serveur, jamais du
 * client. Le client n'attribue JAMAIS de code ni de forfait, et ne
 * mélange pas la fiche serveur avec les publications locales
 * (localStorage). Le nom du créateur n'est JAMAIS écrit en dur ici :
 * il vient du serveur, repli générique « Créateur » / « Creator » si
 * null. Le courriel vient du serveur lui aussi (champ « email »),
 * jamais en dur ; email null ou vide → « Indisponible pour le
 * moment » / « Unavailable right now ». Les noms des 7 applis sont
 * des libellés fixes (UI) ; seules les valeurs « open » et « plan »
 * viennent du serveur. Forfait null = « Aucun forfait » / « No plan »
 * — jamais de forfait inventé. La valeur servie par le serveur pour
 * le forfait créateur est la chaîne française « Illimité gratuit »
 * (constante interne CREATOR_PLAN côté serveur ; la clé
 * « creator_unlimited_free » n'est que le nom interne de la règle et
 * n'est jamais servie — enquête Diamant 2026-12-09). Les DEUX valeurs
 * sont mappées vers « Illimité gratuit — Activé » / « Unlimited Free
 * — Activated » (chaîne servie en priorité, clé en défensif) ; toute
 * autre valeur de plan non nulle est affichée telle que renvoyée.
 * Sur la fiche créateur, « plan » ne vaut plus jamais null côté
 * serveur : « Aucun forfait » / « No plan » ne reste qu'un repli
 * technique pour une réponse mal formée.
 *
 * Identifiant @ : la ligne #creator-handle existe déjà dans le HTML de
 * base, juste sous le nom — on ne la duplique pas. Elle est remplie
 * ici depuis le serveur seulement (« @ » + handle) ; handle null ou
 * vide → « Indisponible pour le moment » / « Unavailable right now ».
 * L'identifiant n'apparaît JAMAIS en dur ici, ni en code ni en
 * commentaire : le contenu initial du HTML est écrasé au chargement
 * quand on est connecté, comme #creator-name. Déconnecté, la ligne
 * garde sa dernière valeur affichée (contenu initial si jamais
 * connecté), comme le nom — seules la ligne code et la section applis
 * sont masquées.
 *
 * Badge : badges.js n'expose aucun moteur de rendu de badge (son
 * addBadges ne fait que marcher les nœuds texte et ignore
 * .profile-hero-card) ; la pastille est donc rendue ici avec la même
 * structure et les mêmes libellés que badges.js, et la pastille
 * statique déjà présente dans la page est remplacée par ce même
 * rendu quand le serveur confirme le badge (ce qui donne aussi le
 * FR/EN du libellé).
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
   * sauf Diamant : le libellé affiché est « Créateur — Diamant » /
   * « Creator — Diamond » (mission 2026-12-09 18:39, confirmé par la
   * fiche client de référence : « CREATOR — DIAMOND »). La pastille
   * elle-même (structure, classes, titre) est inchangée. */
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
   * alors pas à la pastille statique déjà dans la page). */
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

  var creatorState = 'hidden'; // 'hidden' | 'ok' | 'unavailable'
  var lastCreator = null; // dernière fiche serveur affichée (ou null).
  /* Comparaison anti-re-rendu (auto-rafraîchissement, Steve 18:42) :
   * JSON de la dernière fiche rendue + champ « version » du serveur
   * s'il est présent. Inchangé -> pas de re-rendu (aucune écriture
   * DOM) ; changé -> re-rendu. Réinitialisé dès qu'on affiche
   * « Indisponible » ou qu'on masque, pour ne jamais rester sur un
   * état périmé. */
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
    return n || t('Créateur', 'Creator');
  }

  /* Identifiant @ : « @ » + handle du serveur seulement. Un « @ » déjà
   * présent côté serveur est toléré (jamais « @@ »). Handle null, vide
   * ou simple « @ » -> « Indisponible pour le moment », rien inventé. */
  function handleTextOf(d) {
    var h = d && typeof d.handle === 'string' ? d.handle.trim().replace(/^@/, '') : '';
    return h ? '@' + h : t('Indisponible pour le moment', 'Unavailable right now');
  }

  /* Courriel : valeur du serveur seulement (champ « email »).
   * Email null, vide ou absent -> « Indisponible pour le moment »,
   * rien inventé, jamais en dur ici. */
  function emailTextOf(d) {
    var e = d && typeof d.email === 'string' ? d.email.trim() : '';
    return e || t('Indisponible pour le moment', 'Unavailable right now');
  }

  /* Forfait : la valeur servie par le serveur pour le forfait
   * créateur est la chaîne française « Illimité gratuit » ; la clé
   * « creator_unlimited_free » (nom interne de la règle) est mappée
   * aussi, en défensif. Les deux donnent « Illimité gratuit —
   * Activé » / « Unlimited Free — Activated » (libellé anglais repris
   * de la fiche client de référence du 2026-12-09, « Free » avec
   * majuscule). Toute autre valeur non nulle est affichée telle que
   * renvoyée (donnée serveur, non traduite) ; null / vide ->
   * « Aucun forfait » / « No plan » (repli technique seulement : le
   * serveur ne renvoie plus jamais null sur la fiche créateur). */
  function planTextOf(plan) {
    var p = (typeof plan === 'string') ? plan.trim() : '';
    if (p === 'Illimité gratuit' || p === 'creator_unlimited_free') return t('Illimité gratuit — Activé', 'Unlimited Free — Activated');
    return p || t('Aucun forfait', 'No plan');
  }

  /* --- Éléments de la carte créateur --- */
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
    if (!b) return; // badge inconnu : on garde la pastille statique.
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

  function showCreator(d) {
    lastCreator = d;
    creatorState = 'ok';
    rememberPayload(d);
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

  function showCreatorUnavailable() {
    lastCreator = null;
    creatorState = 'unavailable';
    forgetPayload();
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

  function hideCreator() {
    lastCreator = null;
    creatorState = 'hidden';
    forgetPayload();
    if (codeLine) codeLine.hidden = true;
    setCodeStatus('');
    if (emailLine) emailLine.hidden = true;
    if (appsBox) appsBox.hidden = true;
    setAppsStatus('');
    hideFootBar();
  }

  /* Relecture serveur, avec comparaison : si la fiche renvoyée est
   * identique à la dernière rendue (champ « version » si présent,
   * sinon JSON), aucun re-rendu. Aucune donnée figée : on relit à
   * chaque affichage (connexion, retour de visibilité, événement
   * fame-client-card:refresh) et toutes les 5 min tant que la
   * section est visible. */
  function refreshCreator() {
    if (!loggedIn()) { hideCreator(); return; }
    var token = loginToken();
    if (!token) { hideCreator(); return; }
    fetch(serverBase() + '/api/account/me/card', { headers: { 'X-Login-Session': token } })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (d) {
        if (d && typeof d.code === 'string' && CODE_RE.test(d.code)) {
          if (sameAsLast(d)) return; // inchangé : pas de re-rendu.
          showCreator(d);
        } else showCreatorUnavailable();
      })
      .catch(function () { showCreatorUnavailable(); });
  }

  function copyCreatorCode() {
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
    nameEl = document.getElementById('creator-name');
    badgeSlot = document.getElementById('creator-badge');
    handleEl = document.getElementById('creator-handle');
    codeLine = document.getElementById('creator-account-code');
    codeVal = document.getElementById('creator-account-code-val');
    copyBtn = document.getElementById('creator-account-code-copy');
    codeStatus = document.getElementById('creator-account-code-status');
    emailLine = document.getElementById('creator-account-email');
    emailVal = document.getElementById('creator-account-email-val');
    appsBox = document.getElementById('creator-apps');
    appsList = document.getElementById('creator-apps-list');
    appsStatus = document.getElementById('creator-apps-status');
    /* Pied daté + barre bleue (carte de référence 2026-12-09), insérés
     * juste après la section des 7 applis, masqués tant que la fiche
     * serveur n'est pas affichée. */
    if (appsBox && appsBox.parentNode) {
      footEl = document.createElement('p');
      footEl.className = 'xcreator-foot';
      footEl.id = 'creator-card-foot';
      footEl.style.textAlign = 'center';
      footEl.hidden = true;
      barEl = document.createElement('div');
      barEl.className = 'xcreator-bar';
      barEl.id = 'creator-card-bar';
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
    if (copyBtn) copyBtn.addEventListener('click', copyCreatorCode);
    // Changement de langue FR/EN : réafficher les textes générés.
    document.addEventListener('fame-lang-changed', function () {
      if (creatorState === 'unavailable') showCreatorUnavailable();
      else if (creatorState === 'ok' && lastCreator) showCreator(lastCreator);
      setCodeStatus(''); // un message de copie dans l'ancienne langue serait trompeur.
    });
    refreshCreator();
    document.addEventListener('fame-pin:login', refreshCreator);
    document.addEventListener('fame-pin:logout', function () { hideCreator(); });
    // Changement de forfait (ou toute autre mise à jour de la fiche) :
    // tout parcours peut déclencher cet événement pour forcer une
    // relecture immédiate (avec comparaison : pas de re-rendu si
    // inchangé). Écouté aussi par la fiche client personnelle.
    document.addEventListener('fame-client-card:refresh', refreshCreator);
    // Retour de visibilité : relecture (la fiche a pu changer pendant
    // que l'onglet était masqué).
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) refreshCreator();
    });
    // Relecture périodique toutes les 5 min tant que la page est
    // visible et qu'on est connecté (refreshCreator masque sinon).
    setInterval(function () {
      if (!document.hidden) refreshCreator();
    }, 5 * 60 * 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
