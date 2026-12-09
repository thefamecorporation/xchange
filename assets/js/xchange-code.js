/* XchanGe — code identifiant central (serveur v1.3.57, staging).
 *
 * Chaque compte possède un code à 10 chiffres (1000000000-9999999999),
 * unique et persistant, attribué par le serveur fame-server (table
 * centrale user_codes, endpoints /api/account/me/code et
 * /api/account/lookup). Un compte = un code, le même sur les 7
 * applications (Relay, MarketPulse, Business Ultimum, OMEGA AI,
 * Bunkers OS Zeta, WB1, XchanGe). Le code sert à se retrouver entre
 * utilisateurs, comme un numéro de téléphone : il n'expose ni
 * courriel ni mot de passe. Le code réservé de Steve vient du
 * serveur — il n'est JAMAIS écrit en dur dans ce fichier.
 *
 * Ce fichier ne fait qu'ajouter : affichage du code dans la carte
 * « Votre profil » de profils.html (+ bouton copier), recherche par
 * code dans la même page (carte résultat : nom affiché + code
 * seulement, jamais le courriel). Le client n'attribue JAMAIS de
 * code lui-même (serveur seul) et ne mélange pas le code (serveur)
 * avec les publications locales (localStorage).
 * FR + EN : data-fr/data-en dans le HTML, t() ici pour les textes
 * générés en JavaScript, via FameLang (fame.js) quand il est là.
 */
(function () {
  'use strict';

  var CODE_RE = /^[1-9][0-9]{9}$/;
  var SERVER_FALLBACK = 'https://fame-server.thastevefame.workers.dev';

  var myCode = null; // code du compte connecté (serveur), null si inconnu.
  var myCodeState = 'hidden'; // 'hidden' | 'ok' | 'unavailable'
  var lastLookup = null; // { user_code, display_name } — dernier résultat affiché.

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

  function displayNameOf(person) {
    var n = person && typeof person.display_name === 'string' ? person.display_name.trim() : '';
    return n || t('Utilisateur XchanGe', 'XchanGe user');
  }

  /* --- Mon code (carte « Votre profil », #my-account-code) --- */
  var codeLine = null, codeVal = null, copyBtn = null, codeStatus = null;

  function setStatus(msg) {
    if (!codeStatus) return;
    if (!msg) { codeStatus.hidden = true; codeStatus.textContent = ''; return; }
    codeStatus.hidden = false;
    codeStatus.textContent = msg;
  }

  function showMyCode(code) {
    myCode = code;
    myCodeState = 'ok';
    if (!codeLine) return;
    codeLine.hidden = false;
    if (codeVal) codeVal.textContent = code;
    if (copyBtn) copyBtn.disabled = false;
  }
  function showMyCodeUnavailable() {
    myCode = null;
    myCodeState = 'unavailable';
    if (!codeLine) return;
    codeLine.hidden = false;
    if (codeVal) codeVal.textContent = t('Indisponible pour le moment', 'Unavailable right now');
    if (copyBtn) copyBtn.disabled = true;
  }
  function hideMyCode() {
    myCode = null;
    myCodeState = 'hidden';
    if (!codeLine) return;
    codeLine.hidden = true;
    setStatus('');
  }

  function refreshMyCode() {
    if (!loggedIn()) { hideMyCode(); return; }
    var token = loginToken();
    if (!token) { hideMyCode(); return; }
    fetch(serverBase() + '/api/account/me/code', { headers: { 'X-Login-Session': token } })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (d) {
        if (d && typeof d.user_code === 'string' && CODE_RE.test(d.user_code)) showMyCode(d.user_code);
        else showMyCodeUnavailable();
      })
      .catch(function () { showMyCodeUnavailable(); });
  }

  function copyMyCode() {
    var code = codeVal ? codeVal.textContent.trim() : '';
    if (!code || !CODE_RE.test(code)) { setStatus(t('Aucun code à copier pour le moment.', 'No code to copy right now.')); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(function () {
        setStatus(t('Code XchanGe copié : ', 'XchanGe code copied: ') + code);
      }, function () {
        setStatus(t('Copie impossible dans ce navigateur — sélectionnez le code à la main.', 'Copy failed in this browser — select the code manually.'));
      });
    } else {
      setStatus(t('Copie automatique indisponible — sélectionnez le code à la main.', 'Automatic copy unavailable — select the code manually.'));
    }
  }

  /* --- Recherche par code --- */
  function renderResult(person) {
    var box = document.getElementById('xcode-search-result');
    if (!box) return;
    box.replaceChildren();
    var card = document.createElement('div');
    card.className = 'xcode-result-card';
    var name = document.createElement('b');
    name.textContent = displayNameOf(person);
    var code = document.createElement('span');
    code.className = 'xcode-result-code';
    code.textContent = t('Code XchanGe ', 'XchanGe code ') + person.user_code;
    var note = document.createElement('span');
    note.className = 'note';
    note.textContent = t('Seul le nom affiché et le code sont visibles — ni courriel, ni téléphone.', 'Only the display name and code are shown — no email, no phone number.');
    card.appendChild(name);
    card.appendChild(code);
    card.appendChild(note);
    var actions = document.createElement('div');
    actions.className = 'xcode-result-actions';
    var copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'btn btn-ghost';
    copy.textContent = t('Copier le code', 'Copy the code');
    copy.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(person.user_code).then(function () {
          setStatus(t('Code XchanGe copié : ', 'XchanGe code copied: ') + person.user_code);
        }, function () {
          setStatus(t('Copie impossible dans ce navigateur — sélectionnez le code à la main.', 'Copy failed in this browser — select the code manually.'));
        });
      } else {
        setStatus(t('Copie automatique indisponible — sélectionnez le code à la main.', 'Automatic copy unavailable — select the code manually.'));
      }
    });
    actions.appendChild(copy);
    // Lien vers le profil local seulement quand le code trouvé est le sien :
    // les profils locaux n'ont pas de code, on ne peut pas inventer de lien.
    if (myCode && person.user_code === myCode) {
      var self = document.createElement('a');
      self.className = 'btn';
      self.href = '#my-profile-card';
      self.textContent = t('Voir mon profil', 'View my profile');
      actions.appendChild(self);
    }
    card.appendChild(actions);
    box.appendChild(card);
  }

  function renderResultError(msg) {
    var box = document.getElementById('xcode-search-result');
    if (!box) return;
    box.replaceChildren();
    var p = document.createElement('p');
    p.className = 'xcode-error';
    p.textContent = msg;
    box.appendChild(p);
  }

  function doLookup() {
    var input = document.getElementById('xcode-search-input');
    if (!input) return;
    var code = input.value.replace(/\D/g, '').slice(0, 10);
    input.value = code;
    if (!CODE_RE.test(code)) {
      renderResultError(t('Code invalide — entrez 10 chiffres, de 1000000000 à 9999999999.', 'Invalid code — enter 10 digits, from 1000000000 to 9999999999.'));
      return;
    }
    if (!loggedIn()) {
      renderResultError(t('Connectez-vous pour rechercher un code XchanGe.', 'Sign in to search for an XchanGe code.'));
      return;
    }
    var token = loginToken();
    if (!token) {
      renderResultError(t('Session introuvable — reconnectez-vous.', 'Session not found — please sign in again.'));
      return;
    }
    renderResultError(t('Recherche en cours…', 'Searching…'));
    fetch(serverBase() + '/api/account/lookup?code=' + encodeURIComponent(code), { headers: { 'X-Login-Session': token } })
      .then(function (r) {
        if (r.status === 400) throw { kind: 'bad' };
        if (r.status === 401) throw { kind: 'auth' };
        if (r.status === 404) throw { kind: 'notfound' };
        if (!r.ok) throw { kind: 'http' };
        return r.json();
      })
      .then(function (d) {
        if (!d || typeof d.user_code !== 'string') throw { kind: 'http' };
        lastLookup = { user_code: d.user_code, display_name: (typeof d.display_name === 'string' ? d.display_name : null) };
        renderResult(lastLookup);
      })
      .catch(function (err) {
        var kind = err && err.kind;
        if (kind === 'bad') renderResultError(t('Code invalide — entrez 10 chiffres, de 1000000000 à 9999999999.', 'Invalid code — enter 10 digits, from 1000000000 to 9999999999.'));
        else if (kind === 'auth') renderResultError(t('Session expirée — reconnectez-vous pour rechercher.', 'Session expired — please sign in again to search.'));
        else if (kind === 'notfound') renderResultError(t('Aucun utilisateur XchanGe avec le code ', 'No XchanGe user with code ') + code + '.');
        else renderResultError(t('Serveur injoignable — réessayez plus tard.', 'Server unreachable — please try again later.'));
      });
  }

  /* --- Initialisation --- */
  function init() {
    codeLine = document.getElementById('my-account-code');
    codeVal = document.getElementById('my-account-code-val');
    copyBtn = document.getElementById('my-account-code-copy');
    codeStatus = document.getElementById('my-account-code-status');
    if (copyBtn) copyBtn.addEventListener('click', copyMyCode);
    var searchBtn = document.getElementById('xcode-search-btn');
    if (searchBtn) searchBtn.addEventListener('click', doLookup);
    var input = document.getElementById('xcode-search-input');
    if (input) input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doLookup(); } });
    // Changement de langue FR/EN : réafficher les textes générés.
    document.addEventListener('fame-lang-changed', function () {
      if (myCodeState === 'unavailable') showMyCodeUnavailable();
      else if (myCodeState === 'ok' && myCode) showMyCode(myCode);
      if (lastLookup) renderResult(lastLookup);
    });
    refreshMyCode();
    document.addEventListener('fame-pin:login', refreshMyCode);
    document.addEventListener('fame-pin:logout', function () { hideMyCode(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
