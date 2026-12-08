/* xchange-login-form.js — Formulaire de connexion XchanGe, injecté à la demande (v1.0.0, 8 déc. 2026).
 * Correctif Safe Browsing (signalement Google du 5 déc. 2026) : le formulaire de
 * connexion (courriel + mot de passe + double PIN) ne doit JAMAIS être présent
 * dans le HTML servi au visiteur anonyme — ni visible, ni masqué. Il est donc
 * injecté par JS uniquement quand l'utilisateur clique « Se connecter ».
 * Contenu identique, au caractère près, à l'ancienne section #fame-pin en ligne
 * (connexion d'abord, inscription dessous, double PIN, comptes unifiés — inchangé).
 * Usage : XchanGeLoginForm.inject() insère la section dans le DOM puis appelle
 * FamePin.init({app:"xchange"}). Appelé par xchange-access-gate.js v1.7.0
 * (ensureLoginForm) avant chaque ouverture de la boîte de connexion.
 */
(function () {
  "use strict";
  var TEMPLATE =
    `<section class="fame-pin" id="fame-pin" aria-label="Double vérification par PIN">
<p class="fame-pin-lede">Connectez-vous avec votre courriel et votre mot de passe, puis vérifiez vos deux PIN de 4 chiffres (différents l’un de l’autre) — ou votre empreinte digitale enregistrée. Sans compte, créez-en un ci-dessous : aucun PIN ne peut exister sans compte.</p>
<p class="fame-pin-product" data-fr="XchanGe, un produit de Fame Software." data-en="XchanGe, a Fame Software product.">XchanGe, un produit de Fame Software.</p>
<div class="fame-pin-server-note" id="fame-pin-server-note" hidden><span>La double vérification par PIN n’est pas encore activée sur le serveur. Vos comptes et votre connexion actuelle restent disponibles.</span> <button class="fame-pin-btn fame-pin-btn-small" type="button" id="fame-pin-server-retry">Réessayer</button></div>
<div id="fame-pin-account">
<!-- Ordre Steve 2026-12-07, identique sur les 7 applications : connexion d'abord, inscription dessous. -->
<div class="fame-pin-panel" id="fame-pin-login">
<h3 class="fame-pin-subtitle">Se connecter</h3>
<label class="fame-pin-label" for="fame-pin-email">Courriel</label>
<input class="fame-pin-input" id="fame-pin-email" type="email" autocomplete="email" placeholder="vous@exemple.ca">
<label class="fame-pin-label" for="fame-pin-password">Mot de passe</label>
<div class="fame-pin-field">
<input class="fame-pin-input" id="fame-pin-password" type="password" autocomplete="current-password" placeholder="Votre mot de passe">
<button class="fame-pin-eye" type="button" id="fame-pin-password-eye" aria-label="Afficher le mot de passe" aria-pressed="false"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg></button>
</div>
<label class="fame-pin-stay" title="Votre session reste active pendant l'utilisation et se ferme après 1 h sans utilisation."><input type="checkbox" id="fame-pin-stay-signed-in" checked> <span data-fr="Rester connecté" data-en="Stay signed in">Rester connecté</span></label>
<div class="fame-pin-actions"><button class="fame-pin-btn fame-pin-btn-primary" type="button" id="fame-pin-login-btn">Se connecter</button></div>
</div>
<div class="fame-login-sep" aria-hidden="true"></div>
<button class="fame-pin-btn fame-pin-btn-ghost" type="button" id="fame-pin-create-toggle" aria-expanded="false" aria-controls="fame-pin-create-account"><span data-fr="Créer un compte" data-en="Create an account">Créer un compte</span></button>
<div class="fame-pin-panel" id="fame-pin-create-account" hidden>
<h3 class="fame-pin-subtitle">Créer mon compte</h3>
<label class="fame-pin-label" for="fame-pin-email-new">Courriel</label>
<input class="fame-pin-input" id="fame-pin-email-new" type="email" autocomplete="email" placeholder="vous@exemple.ca">
<label class="fame-pin-label" for="fame-pin-password-new">Mot de passe (8 caractères minimum)</label>
<input class="fame-pin-input" id="fame-pin-password-new" type="password" autocomplete="new-password" placeholder="Au moins 8 caractères">
<label class="fame-pin-label" for="fame-pin-password-confirm">Confirmer le mot de passe</label>
<input class="fame-pin-input" id="fame-pin-password-confirm" type="password" autocomplete="new-password" placeholder="Retapez votre mot de passe">
<div class="fame-pin-actions"><button class="fame-pin-btn fame-pin-btn-primary" type="button" id="fame-pin-create-account-btn">Créer mon compte</button></div>
<p class="fame-pin-note">Compte client : inscription libre. Les comptes « owner » (Steve) et « VIP » sont créés par l’administrateur.</p>
</div>
</div>
<div id="fame-pin-forms" hidden>
<p id="fame-pin-logged-in" hidden><span>Connecté : </span><span id="fame-pin-current-email"></span> <button class="fame-pin-btn fame-pin-btn-small" type="button" id="fame-pin-logout-btn">Se déconnecter</button></p>
<div class="fame-pin-panel" id="fame-pin-create" data-fame-pin-panel="create" hidden>
<h3 class="fame-pin-subtitle">Créer mes deux PIN</h3>
<p class="fame-pin-note">Chaque PIN : exactement 4 chiffres. PIN 1 et PIN 2 doivent être différents. Saisissez chaque PIN deux fois (confirmation).</p>
<div id="fame-pin-current-pins" hidden>
<p class="fame-pin-group-label">Vos PIN actuels (pour modifier la paire)</p>
<p class="fame-pin-group-label">PIN 1 actuel</p>
<div class="fame-pin-group" role="group" aria-label="PIN 1 actuel" data-fame-pin-group="cur1"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 1 actuel, chiffre 1 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 1 actuel, chiffre 2 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 1 actuel, chiffre 3 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 1 actuel, chiffre 4 sur 4"></div>
<p class="fame-pin-group-label">PIN 2 actuel</p>
<div class="fame-pin-group" role="group" aria-label="PIN 2 actuel" data-fame-pin-group="cur2"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 2 actuel, chiffre 1 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 2 actuel, chiffre 2 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 2 actuel, chiffre 3 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 2 actuel, chiffre 4 sur 4"></div>
</div>
<p class="fame-pin-group-label">PIN 1 (nouveau)</p>
<div class="fame-pin-group" role="group" aria-label="PIN 1" data-fame-pin-group="new1"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 1, chiffre 1 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 1, chiffre 2 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 1, chiffre 3 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 1, chiffre 4 sur 4"></div>
<p class="fame-pin-group-label">Confirmer le PIN 1</p>
<div class="fame-pin-group" role="group" aria-label="Confirmer le PIN 1" data-fame-pin-group="new1c"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="Confirmer le PIN 1, chiffre 1 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="Confirmer le PIN 1, chiffre 2 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="Confirmer le PIN 1, chiffre 3 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="Confirmer le PIN 1, chiffre 4 sur 4"></div>
<p class="fame-pin-group-label">PIN 2 (nouveau, différent du PIN 1)</p>
<div class="fame-pin-group" role="group" aria-label="PIN 2" data-fame-pin-group="new2"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 2, chiffre 1 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 2, chiffre 2 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 2, chiffre 3 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 2, chiffre 4 sur 4"></div>
<p class="fame-pin-group-label">Confirmer le PIN 2</p>
<div class="fame-pin-group" role="group" aria-label="Confirmer le PIN 2" data-fame-pin-group="new2c"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="Confirmer le PIN 2, chiffre 1 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="Confirmer le PIN 2, chiffre 2 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="Confirmer le PIN 2, chiffre 3 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="Confirmer le PIN 2, chiffre 4 sur 4"></div>
<div class="fame-pin-keypad" id="fame-pin-keypad-create" aria-label="Clavier numérique"></div>
<div class="fame-pin-actions"><button class="fame-pin-btn fame-pin-btn-primary" type="button" id="fame-pin-set-btn">Définir mes deux PIN</button></div>
</div>
<div class="fame-pin-panel" id="fame-pin-verify" data-fame-pin-panel="verify" hidden>
<h3 class="fame-pin-subtitle">Vérifier mes deux PIN</h3>
<p class="fame-pin-note">Saisissez votre PIN 1 puis votre PIN 2 (4 chiffres chacun). Après 5 échecs, le compte est verrouillé 5 minutes.</p>
<p class="fame-pin-group-label">PIN 1</p>
<div class="fame-pin-group" role="group" aria-label="PIN 1" data-fame-pin-group="v1"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 1, chiffre 1 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 1, chiffre 2 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 1, chiffre 3 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 1, chiffre 4 sur 4"></div>
<p class="fame-pin-group-label">PIN 2</p>
<div class="fame-pin-group" role="group" aria-label="PIN 2" data-fame-pin-group="v2"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 2, chiffre 1 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 2, chiffre 2 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 2, chiffre 3 sur 4"><input class="fame-pin-box" type="password" inputmode="numeric" autocomplete="off" autocorrect="off" maxlength="1" pattern="[0-9]*" aria-label="PIN 2, chiffre 4 sur 4"></div>
<div class="fame-pin-keypad" id="fame-pin-keypad-verify" aria-label="Clavier numérique"></div>
<div class="fame-pin-actions"><button class="fame-pin-btn fame-pin-btn-primary" type="button" id="fame-pin-verify-btn">Vérifier mes PIN</button><button class="fame-pin-btn" type="button" id="fame-pin-verify-cancel" hidden>Annuler</button><button class="fame-pin-btn" type="button" id="fame-pin-forgot-btn">PIN oubliés ?</button></div>
</div>
<div class="fame-pin-panel" id="fame-pin-locked" hidden>
<h3 class="fame-pin-subtitle">Compte verrouillé</h3>
<p>Trop de tentatives échouées. Réessayez dans <span id="fame-pin-countdown">…</span>. Votre connexion (courriel + mot de passe) continue de fonctionner en lecture seule.</p>
</div>
<div class="fame-pin-panel" id="fame-pin-reset" hidden>
<h3 class="fame-pin-subtitle">PIN oubliés — réinitialisation</h3>
<p class="fame-pin-note" id="fame-pin-reset-hint">Seul l’administrateur (Steve) peut réinitialiser les PIN. Contactez-le par votre canal habituel : il réinitialisera vos PIN, puis vous pourrez en définir de nouveaux après connexion.</p>
<div id="fame-pin-reset-admin" hidden>
<label class="fame-pin-label" for="fame-pin-reset-email">Courriel du compte</label>
<input class="fame-pin-input" id="fame-pin-reset-email" type="email" autocomplete="email" placeholder="vous@exemple.ca">
<div class="fame-pin-actions"><button class="fame-pin-btn" type="button" id="fame-pin-reset-btn">Réinitialiser les PIN</button></div>
</div>
</div>
<div class="fame-pin-panel" id="fame-pin-elevate" hidden>
<h3 class="fame-pin-subtitle">Action sensible</h3>
<p class="fame-pin-note">Les actions sensibles (confirmer un dépôt, révoquer une clé, révéler un jeton) exigent une re-vérification de vos deux PIN.</p>
<div class="fame-pin-actions"><button class="fame-pin-btn" type="button" id="fame-pin-elevate-btn">Vérifier mes PIN pour une action sensible</button></div>
</div>
</div>
<p class="fame-pin-status" id="fame-pin-status" role="status" aria-live="polite"></p>
</section>`;;
  function inject() {
    if (document.getElementById("fame-pin")) return true;
    var holder = document.createElement("div");
    holder.innerHTML = TEMPLATE;
    var section = holder.firstChild;
    if (!section) return false;
    document.body.appendChild(section);
    if (window.FamePin && typeof window.FamePin.init === "function") {
      try { window.FamePin.init({ app: "xchange" }); } catch (e) {}
    }
    return !!document.getElementById("fame-pin");
  }
  window.XchanGeLoginForm = { version: "1.0.0", inject: inject };
})();
