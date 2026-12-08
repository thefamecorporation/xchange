/* xchange-access-gate.js — Accès XchanGe réservé aux comptes inscrits (Steve, 2026-12-07).
 * 7e application — gate IDENTIQUE aux 6 autres applications (Relay, OMEGA AI,
 * MarketPulse, Business Ultimum, Bunkers OS Zeta, WB1), seule la couleur change
 * (XchanGe : fond noir, rouge Fame #e10600). Même mise en page, mêmes options,
 * même taille, même texte, même comportement. Adapté du gate OMEGA AI v1.4.
 *
 * v1.5 — Boîte SIMPLE et COMPACTE, style Zeta Browser / Bunkers OS Zeta
 * Secure Login (Steve, 2026-12-07) : modale 340 px max, fond noir, bordure
 * fine rouge Fame #e10600, coins coupés en biseau (clip-path, 4 coins),
 * en-tête bouclier Fame Software + XCHANGE en capitales + « Connexion
 * requise » rouge, champs sombres avec icônes (courriel, mot de passe avec
 * œil), case « Rester connecté », gros bouton rouge pleine largeur,
 * inscription repliée sous un séparateur (« Créer un compte »), pied en
 * petits liens (mot de passe oublié, PIN oublié, se reconnecter) et ligne
 * de sécurité « Encrypted Session • Quantum TLS 1.4 • … ». Connexion
 * obligatoire inchangée (aucun skip, fermeture = « Connexion requise »),
 * comptes unifiés, déconnexion auto 1 h, une seule connexion par compte,
 * appareil de confiance intact. La vérification des 2 PIN reste en deux
 * temps (courriel + mot de passe, puis PIN 1 + PIN 2 côte à côte) comme
 * l'exige le contrat serveur ; fame-pin.js n'est pas modifié.
 * v1.5.1 (8 déc. 2026) : l'activité qui garde la session n'est plus
 * seulement le clic et la touche — la molette / le défilement, la saisie
 * et le collage comptent aussi. Un utilisateur qui lit et fait défiler
 * le fil, ou qui colle du texte, reste connecté : la session ne se ferme
 * qu'après 1 h VRAIMENT sans interaction. Règle de Steve : session
 * gardée tant que l'utilisateur interagit, déconnexion auto seulement
 * après 1 h sans interaction, jamais avant.
 * - La boîte de connexion flottante s'ouvre AUTOMATIQUEMENT à l'ouverture
 *   de la page quand l'utilisateur n'est pas connecté / compte non vérifié.
 * - Connexion OBLIGATOIRE, SANS CONTOURNEMENT : aucun bouton « Passer »,
 *   « Skip », « Continuer sans connexion » ou « Plus tard ». Fermer la boîte
 *   la rouvre avec « Connexion requise ».
 * - Options de la boîte : création de compte, connexion, double PIN quand elle
 *   existe, reconnexion manuelle, mot de passe / PIN oublié quand la route existe.
 *   Tout passe par FamePin (assets/fame-pin.js v1.1.1) : ce fichier ne fait que
 *   vérifier la session et verrouiller l'interface.
 * - DÉCONNEXION AUTOMATIQUE après 1 HEURE SANS UTILISATION (aucune activité :
 *   clic, touche, molette / défilement, saisie, collage, envoi). Tant qu'il y a
 *   utilisation, la session reste active sans limite côté client. Après 1 h
 *   sans utilisation : vraie déconnexion (FamePin.logout) + boîte de
 *   RECONNEXION MANUELLE. Aucune reconnexion automatique silencieuse n'est
 *   tentée. La déconnexion n'a lieu qu'après 1 h sans interaction — jamais
 *   pendant que l'utilisateur interagit, jamais avant l'heure.
 * - UNE SEULE CONNEXION par compte et par application : si le même compte
 *   essaie de se connecter une deuxième fois, la 2e connexion est REFUSÉE
 *   avec « Ce compte est déjà connecté sur cette application ». Garde-fou
 *   côté client UNIQUEMENT entre onglets du même navigateur (verrou
 *   localStorage + battement de coeur) : la vraie unicité doit être appliquée
 *   CÔTÉ SERVEUR (travail backend, Kit1).
 * - Accès bloqué tant qu'aucun compte actif n'est VÉRIFIÉ CÔTÉ SERVEUR
 *   (GET /api/pin/status avec X-Login-Session). Si le serveur ne peut pas
 *   vérifier, l'accès reste bloqué avec un message clair.
 * - Correctif B (v1.4) : sur session rejetée (401/404), le jeton local est
 *   effacé (pin.logout()) AVANT le verrouillage, pour que le formulaire de
 *   connexion réapparaisse — sinon FamePin cache le panneau tant qu'un jeton
 *   (même mort) est présent.
 * - Défense v1.3 : la section #fame-pin, déplacée dans la modale par le gate,
 *   reçoit un style en ligne !important au montage (une règle CSS de la page
 *   pouvait la masquer malgré la modale visible — bug vu sur OMEGA AI / Edge).
 * - Appareil de confiance de Steve (owner) : voir assets/fame-trusted-device.js
 *   v1.0.0 — pas de déconnexion après 1 h, pas de déconnexion à la fermeture
 *   de l'onglet (dans la limite de la session serveur), pas de bouton
 *   Déconnexion, sur le téléphone enregistré de Steve seulement.
 *
 * LIMITE HONNÊTE (serveur actuel, v1.3.44) : les jetons FamePin vivent en
 * sessionStorage et les sessions serveur durent 15 MIN FIXES
 * (expires_in_seconds:900, sans rafraîchissement). Conséquences : (1) fermer
 * l'onglet efface le jeton, donc la reconnexion complète reste nécessaire
 * après une fermeture d'onglet (le miroir de l'appareil de confiance ne
 * survit que DANS ces 15 min) ; (2) même un utilisateur ACTIF devra se
 * reconnecter au bout de 15 min maximum, tant que le serveur n'offre pas de
 * session glissante / d'1 h ni d'endpoint de rafraîchissement. (3) Sans
 * registre de sessions actives côté serveur, l'unicité « une seule connexion
 * par compte » n'est pas garantie entre appareils / navigateurs.
 * ORIGINE (switch du 7 déc. 2026) : XchanGe tourne désormais sur
 * thefamecorporation.github.io, la MÊME origine que les 6 autres applications
 * — la session et la fiche d'appareil de confiance sont partagées avec elles :
 * Steve se connecte et enregistre son téléphone une seule fois, et il est
 * reconnu sur les 7 applications. Le compte owner, lui, est le même côté serveur.
 */
(function () {
  "use strict";
  var SERVER = "https://fame-server.thastevefame.workers.dev";
  var APP = "xchange";
  /* Appareil de confiance de Steve (owner) — voir assets/fame-trusted-device.js. */
  function trusted() { return window.FameTrustedDevice || null; }
  var SESSION_KEEP_MS = 3600000; // 1 heure après la dernière utilisation
  var LS_LAST_ACTIVITY = "xchange-last-activity"; // horodatage (ms) — jamais un jeton
  var LS_HAD_SESSION = "xchange-had-session"; // "1" si une session a déjà été ouverte ici
  var ACTIVITY_THROTTLE_MS = 30000;
  var lastActivityWrite = 0;
  var locked = true, verifiedOnce = false, overlay = null, pinSection = null, pinPlaceholder = null, reconnectMode = false;
  var idleAutoLogout = false; // déconnexion auto 1 h sans utilisation en cours
  var conflictEmail = ""; // 2e connexion refusée : courriel en conflit

  /* ---- session unique : verrou même navigateur (garde-fou seulement) ---- */
  var LOCK_KEY = "xchange-session-lock-v1";
  var LOCK_STALE_MS = 180000; // verrou périmé après 3 min sans battement (onglet fermé / planté)
  var LOCK_HB_MS = 30000;
  var tabId = "tab-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  var lockOwner = false;
  function readLock() { try { var raw = window.localStorage.getItem(LOCK_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
  function lockFresh(l) { return !!(l && l.app === APP && l.hb && (Date.now() - l.hb) < LOCK_STALE_MS); }
  function claimLock(email) {
    try { window.localStorage.setItem(LOCK_KEY, JSON.stringify({ app: APP, email: email, tab: tabId, hb: Date.now() })); } catch (e) {}
    lockOwner = true;
  }
  function heartbeatLock() {
    if (!lockOwner) return;
    var l = readLock();
    if (l && l.tab === tabId) { l.hb = Date.now(); try { window.localStorage.setItem(LOCK_KEY, JSON.stringify(l)); } catch (e) {} }
  }
  function releaseLock() {
    if (!lockOwner) return;
    var l = readLock();
    if (l && l.tab === tabId) { try { window.localStorage.removeItem(LOCK_KEY); } catch (e) {} }
    lockOwner = false;
  }
  function otherTabHoldsLock(email) {
    if (!email) return false;
    var l = readLock();
    return !!(l && lockFresh(l) && l.tab !== tabId && l.email === email && l.app === APP);
  }

  var STR = {
    fr: {
      required: "Connexion requise",
      reconnectRequired: "Session expirée",
      notLoggedIn: "Vous n'êtes pas connecté. Connectez-vous ou créez un compte ci-dessous.",
      sessionInvalid: "Votre session n'est plus valable côté serveur. Reconnectez-vous.",
      serverDown: "Vérification impossible : le serveur ne répond pas. Accès bloqué — réessayez dans un instant, aucune connexion n'est accordée sans vérification.",
      closeBlocked: "Connexion requise : XchanGe est réservé aux comptes inscrits et actifs.",
      sessionExpired: "Votre session a expiré après 1 heure sans activité (ou n'est plus valable côté serveur). Cliquez sur « Se reconnecter ».",
      autoLoggedOut: "Vous avez été déconnecté après 1 heure sans utilisation. Reconnectez-vous pour reprendre.",
      alreadyConnectedTitle: "Compte déjà connecté",
      alreadyConnected: "Ce compte est déjà connecté sur cette application.",
      forgotPassword: "Mot de passe oublié : contactez l'administrateur (Steve) — seul lui peut réinitialiser votre mot de passe.",
      forgotPin: "PIN oubliés : seul l'administrateur (Steve) peut réinitialiser vos PIN. Contactez-le par votre canal habituel.",
      forgotPasswordLink: "Mot de passe oublié",
      forgotPinLink: "PIN oublié",
      reconnectLink: "Se reconnecter",
      showPassword: "Afficher le mot de passe",
      hidePassword: "Masquer le mot de passe"
    },
    en: {
      required: "Login required",
      reconnectRequired: "Session expired",
      notLoggedIn: "You are not signed in. Sign in or create an account below.",
      sessionInvalid: "Your session is no longer valid on the server. Please sign in again.",
      serverDown: "Verification impossible: the server is not answering. Access blocked — try again in a moment; no access is granted without verification.",
      closeBlocked: "Sign-in required: XchanGe is for registered, active accounts only.",
      sessionExpired: "Your session expired after 1 hour without activity (or is no longer valid on the server). Click “Reconnect”.",
      autoLoggedOut: "You were signed out after 1 hour without use. Reconnect to resume.",
      alreadyConnectedTitle: "Account already signed in",
      alreadyConnected: "This account is already signed in on this application.",
      forgotPassword: "Forgot your password? Contact the administrator (Steve) — only he can reset your password.",
      forgotPin: "Forgot your PINs? Only the administrator (Steve) can reset your PINs. Contact him through your usual channel.",
      forgotPasswordLink: "Forgot password",
      forgotPinLink: "Forgot PIN",
      reconnectLink: "Reconnect",
      showPassword: "Show password",
      hidePassword: "Hide password"
    }
  };
  function lang() { return (document.documentElement.lang || "fr").slice(0, 2) === "en" ? "en" : "fr"; }
  function t(k) { return STR[lang()][k] || STR.fr[k]; }
  function $(id) { return document.getElementById(id); }
  function pinApi() { return window.FamePin || null; }

  /* Session gardée 1 h : on ne stocke que des horodatages / un marqueur,
     jamais un jeton, un mot de passe ou un PIN. */
  function lsGet(k) { try { return window.localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) {} }
  function hadSession() { return lsGet(LS_HAD_SESSION) === "1"; }
  function markHadSession() { lsSet(LS_HAD_SESSION, "1"); }
  function clearSessionMarkers() { lsDel(LS_HAD_SESSION); lsDel(LS_LAST_ACTIVITY); }
  function readLastActivity() { var n = parseInt(lsGet(LS_LAST_ACTIVITY), 10); return isNaN(n) ? 0 : n; }
  function touchActivity(force) {
    if (locked) return;
    var now = Date.now();
    if (!force && now - lastActivityWrite < ACTIVITY_THROTTLE_MS) return;
    lastActivityWrite = now;
    lsSet(LS_LAST_ACTIVITY, String(now));
  }
  function sessionKeptExpired() {
    if (window.FameTrustedDevice && FameTrustedDevice.isOwnerTrusted()) return false; // appareil de confiance de Steve : pas de déconnexion après 1 h
    var last = readLastActivity();
    return last > 0 && (Date.now() - last) > SESSION_KEEP_MS;
  }

  function injectStyle() {
    if ($("xchange-access-gate-style")) return;
    var s = document.createElement("style");
    s.id = "xchange-access-gate-style";
    s.textContent =
      /* Boîte v1.5 (style Zeta) : 340 px max, fond noir, bordure fine rouge
         Fame, coins coupés en biseau (clip-path, 4 coins), pas d'arrondis. */
      "#fame-login-modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,.88);z-index:9995;display:flex;align-items:flex-start;justify-content:center;padding:24px 16px;box-sizing:border-box;overflow-y:auto}" +
      "#fame-login-modal-overlay[hidden]{display:none!important}" +
      "#fame-login-modal-overlay .fame-login-modal{background:#000000;color:#ffffff;border:1px solid #e10600;clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px);max-width:340px;width:100%;padding:16px 18px;box-sizing:border-box;font-family:system-ui,-apple-system,'Segoe UI',sans-serif}" +
      "#fame-login-modal-overlay .fame-login-brand{display:flex;align-items:center;justify-content:center;gap:10px;margin:2px 0 6px}" +
      "#fame-login-modal-overlay .fame-login-shield{display:block;flex-shrink:0}" +
      "#fame-login-modal-overlay .fame-login-brand-name{color:#e10600;font-weight:800;font-size:1.15rem;letter-spacing:.02em}" +
      "#fame-login-modal-overlay .fame-login-app{text-align:center;color:#ffffff;font-weight:800;font-size:1.3rem;letter-spacing:.14em;margin:0 0 2px}" +
      "#fame-login-modal-overlay .fame-login-required{text-align:center;color:#e10600;font-weight:700;font-size:.95rem;margin:0 0 10px}" +
      "#fame-login-modal-overlay .fame-login-status{color:#ffb000;font-size:.88rem;margin:0 0 10px;min-height:1.2em;text-align:center}" +
      "#fame-login-modal-overlay .fame-login-status.error{color:#ff8a80}" +
      "#fame-login-modal-overlay .fame-login-modal #fame-pin{display:block!important;position:static!important;margin:0!important;max-width:none!important;width:100%!important}" +
      "#fame-login-modal-overlay .fame-login-modal #fame-pin .fame-pin-title,#fame-login-modal-overlay .fame-login-modal #fame-pin .fame-pin-lede,#fame-login-modal-overlay .fame-login-modal #fame-pin-login .fame-pin-subtitle,#fame-login-modal-overlay .fame-login-modal #fame-pin-create-account .fame-pin-subtitle{display:none}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-subtitle{font-size:.95rem;margin:0 0 8px}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-label{display:block;color:#ffffff;font-size:.85rem;margin:8px 0 4px}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-input{display:block;width:100%;box-sizing:border-box;background:#0d0d0d;color:#ffffff;border:1px solid #e10600;border-radius:0;min-height:42px;font-size:15px;padding:9px 12px}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-input::placeholder{color:#888888}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-input:focus{outline:none;border-color:#ff3b30;box-shadow:0 0 0 1px #ff3b30}" +
      "#fame-login-modal-overlay #fame-pin-email,#fame-login-modal-overlay #fame-pin-email-new{background-image:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23e10600%22 stroke-width=%222%22 stroke-linecap=%22round%22%3E%3Ccircle cx=%2212%22 cy=%228%22 r=%224%22/%3E%3Cpath d=%22M4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5%22/%3E%3C/svg%3E');background-repeat:no-repeat;background-position:11px center;background-size:18px 18px;padding-left:36px}" +
      "#fame-login-modal-overlay #fame-pin-password,#fame-login-modal-overlay #fame-pin-password-new,#fame-login-modal-overlay #fame-pin-password-confirm{background-image:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23e10600%22 stroke-width=%222%22 stroke-linecap=%22round%22%3E%3Crect x=%225%22 y=%2211%22 width=%2214%22 height=%229%22/%3E%3Cpath d=%22M8 11V7a4 4 0 0 1 8 0v4%22/%3E%3C/svg%3E');background-repeat:no-repeat;background-position:11px center;background-size:18px 18px;padding-left:36px}" +
      "#fame-login-modal-overlay #fame-pin-password{padding-right:38px}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-field{position:relative}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-eye{position:absolute;right:6px;top:50%;transform:translateY(-50%);background:none;border:none;color:#999999;cursor:pointer;padding:6px;line-height:0}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-eye:hover{color:#ffffff}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-eye[aria-pressed=\"true\"]{color:#e10600}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-stay{display:flex;align-items:center;gap:8px;color:#d8d8d8;font-size:.88rem;margin:10px 0 0;cursor:pointer}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-stay input{accent-color:#e10600;width:16px;height:16px;margin:0;cursor:pointer}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-btn{display:inline-block;background:#000000;color:#ffffff;border:1px solid #e10600;border-radius:0;min-height:44px;padding:9px 16px;font-size:15px;font-family:inherit;cursor:pointer}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-btn-primary{background:#e10600;color:#ffffff;font-weight:700;border-color:#e10600;clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}" +
      "#fame-login-modal-overlay #fame-pin #fame-pin-login-btn{width:100%}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-btn-small{min-height:32px;padding:5px 10px;font-size:.82rem}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-btn-ghost{width:100%;background:transparent;color:#ffffff}" +
      "#fame-login-modal-overlay #fame-pin .fame-login-sep{border-top:1px solid #2a2a2a;margin:14px 0 12px}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-note{color:#999999;font-size:.85rem}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-status{color:#d8d8d8;font-size:.88rem;min-height:1.2em}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-status.error{color:#ff8a80}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-group{display:flex;gap:6px}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-group-label{color:#ffffff;font-size:.85rem;margin:8px 0 4px}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-box{background:#0d0d0d;color:#ffffff;border:1px solid #e10600;border-radius:0;width:28px;height:40px;text-align:center;font-size:16px;box-sizing:border-box;padding:0}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-keypad{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-key{background:#0d0d0d;color:#ffffff;border:1px solid #2a2a2a;border-radius:0;min-height:34px;font-size:14px;font-family:inherit;cursor:pointer}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-key:hover{border-color:#e10600}" +
      /* Double PIN côte à côte (panneau de vérification) : :not([hidden])
         sinon la règle display:grid annulerait l'attribut hidden. */
      "#fame-login-modal-overlay #fame-pin #fame-pin-verify:not([hidden]){display:grid;grid-template-columns:1fr 1fr;column-gap:12px}" +
      "#fame-login-modal-overlay #fame-pin #fame-pin-verify>:nth-child(1),#fame-login-modal-overlay #fame-pin #fame-pin-verify>:nth-child(2),#fame-login-modal-overlay #fame-pin #fame-pin-verify>:nth-child(7),#fame-login-modal-overlay #fame-pin #fame-pin-verify>:nth-child(8){grid-column:1/-1}" +
      "#fame-login-modal-overlay #fame-pin #fame-pin-verify>:nth-child(3){grid-column:1;grid-row:3}" +
      "#fame-login-modal-overlay #fame-pin #fame-pin-verify>:nth-child(4){grid-column:1;grid-row:4}" +
      "#fame-login-modal-overlay #fame-pin #fame-pin-verify>:nth-child(5){grid-column:2;grid-row:3}" +
      "#fame-login-modal-overlay #fame-pin #fame-pin-verify>:nth-child(6){grid-column:2;grid-row:4}" +
      "#fame-login-modal-overlay .fame-login-links{display:flex;justify-content:center;gap:16px;flex-wrap:wrap;margin:14px 0 8px}" +
      "#fame-login-modal-overlay .fame-login-link{background:none;border:none;color:#d8d8d8;font-size:.82rem;font-family:inherit;cursor:pointer;padding:2px 0;text-decoration:underline;text-underline-offset:2px}" +
      "#fame-login-modal-overlay .fame-login-link:hover{color:#ffffff}" +
      "#fame-login-modal-overlay .fame-login-secure{text-align:center;color:#777777;font-size:.72rem;margin:0;line-height:1.4}" +
      "body.xchange-locked header.site-header,body.xchange-locked main,body.xchange-locked footer.site-footer{pointer-events:none;opacity:.55}" +
      "body.xchange-locked #fame-login-modal-overlay{pointer-events:auto;opacity:1}" +
      /* Boîte flottante de vérification des 2 PIN (fame-pin.js) : même style
         Zeta, PIN 1 + PIN 2 côte à côte. Corrige aussi la taille des cases,
         sans règle de largeur jusque-là (cases pleine largeur par défaut). */
      "body.xchange .fame-pin-modal{max-width:340px!important;clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px);display:grid;grid-template-columns:1fr 1fr;column-gap:12px}" +
      "body.xchange .fame-pin-modal>:nth-child(1),body.xchange .fame-pin-modal>:nth-child(2),body.xchange .fame-pin-modal>:nth-child(7),body.xchange .fame-pin-modal>:nth-child(8){grid-column:1/-1}" +
      "body.xchange .fame-pin-modal>:nth-child(3){grid-column:1;grid-row:3}" +
      "body.xchange .fame-pin-modal>:nth-child(4){grid-column:1;grid-row:4}" +
      "body.xchange .fame-pin-modal>:nth-child(5){grid-column:2;grid-row:3}" +
      "body.xchange .fame-pin-modal>:nth-child(6){grid-column:2;grid-row:4}" +
      "body.xchange .fame-pin-modal .fame-pin-note{color:#d8d8d8}" +
      "body.xchange .fame-pin-modal .fame-pin-group{display:flex;gap:6px}" +
      "body.xchange .fame-pin-modal .fame-pin-group-label{color:#ffffff}" +
      "body.xchange .fame-pin-modal .fame-pin-box{background:#0d0d0d!important;color:#ffffff!important;border:1px solid #e10600!important;border-radius:0;width:28px;height:40px;text-align:center;font-size:16px;box-sizing:border-box;padding:0}" +
      "body.xchange .fame-pin-modal .fame-pin-status.error{color:#ff8a80}";
    document.head.appendChild(s);
  }

  function buildOverlay() {
    if (overlay) return overlay;
    injectStyle();
    overlay = document.createElement("div");
    overlay.id = "fame-login-modal-overlay";
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="fame-login-modal" role="dialog" aria-modal="true" aria-labelledby="xchange-gate-app">' +
      '<div class="fame-login-brand"><svg class="fame-login-shield" viewBox="0 0 48 56" width="32" height="38" aria-hidden="true" focusable="false"><path d="M24 2 44 9v15c0 13.5-8.5 23.5-20 30C12.5 47.5 4 37.5 4 24V9z" fill="rgba(225,6,0,.12)" stroke="#e10600" stroke-width="2.5" stroke-linejoin="round"/><path d="M19 17h12M19 17v19M19 25.5h8" fill="none" stroke="#e10600" stroke-width="3" stroke-linecap="square"/></svg><span class="fame-login-brand-name">Fame Software</span></div>' +
      '<div class="fame-login-app" id="xchange-gate-app">XCHANGE</div>' +
      '<div class="fame-login-required" id="xchange-gate-required"></div>' +
      '<p class="fame-login-status" id="xchange-gate-status" role="status" aria-live="polite"></p>' +
      '<div id="xchange-gate-pin-slot"></div>' +
      '<div class="fame-login-links">' +
      '<button type="button" class="fame-login-link" id="xchange-gate-forgot-password"></button>' +
      '<button type="button" class="fame-login-link" id="xchange-gate-forgot-pin"></button>' +
      '<button type="button" class="fame-login-link" id="xchange-gate-reconnect"></button>' +
      "</div>" +
      '<p class="fame-login-secure">Encrypted Session • Quantum TLS 1.4 • Do not share your access credentials</p>' +
      "</div>";
    document.body.appendChild(overlay);
    /* Pas de bouton Fermer / Passer : la boîte ne se ferme pas tant que
       l'accès est verrouillé ; un clic hors de la boîte rappelle seulement
       « Connexion requise ». La reconnexion manuelle passe par le lien
       « Se reconnecter » (même action que l'ancien bouton). */
    overlay.querySelector("#xchange-gate-reconnect").addEventListener("click", function () { verify(true); });
    overlay.querySelector("#xchange-gate-forgot-password").addEventListener("click", function () { setStatus(t("forgotPassword"), true); });
    overlay.querySelector("#xchange-gate-forgot-pin").addEventListener("click", function () {
      var forgot = $("fame-pin-forgot-btn");
      var verifyPanel = $("fame-pin-verify");
      if (forgot && verifyPanel && !verifyPanel.hidden) { forgot.click(); return; }
      setStatus(t("forgotPin"), true);
    });
    overlay.addEventListener("click", function (ev) { if (ev.target === overlay && locked) setStatus(t("closeBlocked"), true); });
    return overlay;
  }

  function setStatus(msg, isError) {
    var el = $("xchange-gate-status");
    if (el) { el.textContent = msg || ""; el.className = "fame-login-status" + (isError ? " error" : ""); }
  }
  function applyLabels(mode) {
    var o = buildOverlay();
    reconnectMode = (mode === "reconnect");
    var req = o.querySelector("#xchange-gate-required");
    if (reconnectMode) req.textContent = t("reconnectRequired");
    else if (mode === "already-connected") req.textContent = t("alreadyConnectedTitle");
    else req.textContent = t("required");
    o.querySelector("#xchange-gate-forgot-password").textContent = t("forgotPasswordLink");
    o.querySelector("#xchange-gate-forgot-pin").textContent = t("forgotPinLink");
    o.querySelector("#xchange-gate-reconnect").textContent = t("reconnectLink");
  }

  function mountPinSection() {
    pinSection = $("fame-pin");
    if (!pinSection) return;
    if (!pinPlaceholder) {
      pinPlaceholder = document.createComment("xchange-gate: fame-pin placeholder");
      pinSection.parentNode.insertBefore(pinPlaceholder, pinSection);
    }
    var slot = $("xchange-gate-pin-slot");
    if (slot && pinSection.parentNode !== slot) slot.appendChild(pinSection);
    /* Défense v1.3 (bug OMEGA AI / Edge) : style en ligne !important, pour
       qu'aucune règle de la page ne puisse masquer le formulaire dans la modale. */
    try {
      pinSection.style.setProperty("display", "block", "important");
      pinSection.style.setProperty("position", "static", "important");
      pinSection.style.setProperty("margin", "0", "important");
      pinSection.style.setProperty("max-width", "none", "important");
      pinSection.style.setProperty("width", "100%", "important");
    } catch (e) {}
  }
  function unmountPinSection() {
    if (pinSection) {
      try {
        pinSection.style.removeProperty("display");
        pinSection.style.removeProperty("position");
        pinSection.style.removeProperty("margin");
        pinSection.style.removeProperty("max-width");
        pinSection.style.removeProperty("width");
      } catch (e) {}
    }
    if (pinSection && pinPlaceholder && pinPlaceholder.parentNode) pinPlaceholder.parentNode.insertBefore(pinSection, pinPlaceholder);
  }

  function openLogin() {
    buildOverlay(); applyLabels(); mountPinSection();
    overlay.hidden = false;
    /* Ordre Steve 2026-12-07 (connexion d'abord, inscription dessous) :
       le focus va au champ courriel de la connexion, pas à celui de
       l'inscription. */
    var email = $("fame-pin-email") || $("fame-pin-email-new");
    if (email) setTimeout(function () { try { email.focus(); } catch (e) {} }, 100);
  }
  function hideOverlay() { if (overlay) overlay.hidden = true; }

  /* Tant que l'accès est verrouillé, tous les contrôles de la page sont
     désactivés — sauf ceux de la boîte de connexion, dans la modale.
     La section #fame-pin est exclue elle aussi : au moment du verrouillage,
     elle n'est pas encore déplacée dans la modale, et ses champs doivent
     rester actifs (sinon le formulaire serait visible mais inutilisable). */
  function setControlsDisabled(disabled) {
    document.querySelectorAll("input,textarea,select,button").forEach(function (el) {
      if (overlay && overlay.contains(el)) return;
      if (pinSection && pinSection.contains(el)) return;
      if (el.closest && el.closest("#fame-pin")) return;
      if (disabled) { if (!el.disabled) { el.dataset.xchangeGateDisabled = "1"; el.disabled = true; } }
      else if (el.dataset.xchangeGateDisabled === "1") { delete el.dataset.xchangeGateDisabled; el.disabled = false; }
    });
  }

  function lock(reason) {
    locked = true;
    releaseLock(); // onglet verrouillé : il libère la session unique pour un autre onglet
    document.body.classList.add("xchange-locked");
    buildOverlay();
    if (reason === "session-expired" || reason === "auto-logout") {
      applyLabels("reconnect"); mountPinSection();
      setStatus(t(reason === "auto-logout" ? "autoLoggedOut" : "sessionExpired"), true);
    } else if (reason === "already-connected") {
      applyLabels("already-connected"); mountPinSection();
      setStatus(t("alreadyConnected"), true);
    } else {
      applyLabels(); mountPinSection();
      setStatus(t(reason === "session-invalid" ? "sessionInvalid" : reason === "server-down" ? "serverDown" : "notLoggedIn"), true);
    }
    /* La section #fame-pin est montée dans la modale AVANT de désactiver
       les contrôles : ses champs restent actifs dans la boîte. */
    setControlsDisabled(true);
    overlay.hidden = false;
  }
  function unlock() {
    locked = false;
    document.body.classList.remove("xchange-locked");
    setControlsDisabled(false);
    hideOverlay();
    unmountPinSection();
    markHadSession();
    touchActivity(true);
  }

  /* Déconnexion AUTOMATIQUE après 1 h sans utilisation : vraie déconnexion
     (jetons effacés, événement fame-pin:logout), puis boîte de reconnexion
     manuelle. Le marqueur xchange-had-session est CONSERVÉ pour que la
     prochaine ouverture affiche la boîte « Se reconnecter ». */
  function autoLogoutIdle() {
    idleAutoLogout = true;
    var pin = pinApi();
    if (pin && pin.logout) { try { pin.logout(); } catch (e) {} }
    lock("auto-logout");
  }

  /* 2e connexion REFUSÉE : le compte est déjà connecté ailleurs (autre
     onglet de ce navigateur — garde-fou client — ou autre appareil dès
     que le serveur appliquera la règle). On déconnecte localement CET
     onglet (la 2e tentative) et on bloque avec le message clair. La 1re
     session n'est jamais déconnectée. */
  function refuseSecondLogin(email) {
    conflictEmail = email || "";
    var pin = pinApi();
    if (pin && pin.logout) { try { pin.logout(); } catch (e) {} }
    lock("already-connected");
  }

  function verify(openIfLocked) {
    var pin = pinApi();
    if (!pin || !pin.isLoggedIn) return Promise.resolve("pending");
    if (!pin.isLoggedIn()) { lock("not-logged-in"); return Promise.resolve("need-login"); }
    var email = (pin.getEmail && pin.getEmail()) || "";
    var headers = (pin.authHeaders && pin.authHeaders()) || {};
    return fetch(SERVER + "/api/pin/status?email=" + encodeURIComponent(email), { headers: headers })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { ok: r.ok, status: r.status, data: d }; }); })
      .then(function (res) {
        verifiedOnce = true;
        if (res.ok && res.data && typeof res.data.role === "string") {
          if (otherTabHoldsLock(email)) { refuseSecondLogin(email); return "already-connected"; }
          var td = trusted(); if (td) td.noteVerified(email, res.data.role);
          claimLock(email); // session unique : cet onglet devient titulaire
          unlock(); return "open";
        }
        if (res.status === 401 || res.status === 404) {
          /* Correctif B (v1.4) : effacer le jeton local rejeté AVANT de
             verrouiller, sinon FamePin cache le panneau compte et la boîte
             n'affiche plus aucun formulaire. */
          var td2 = trusted(); if (td2) { td2.clearMirror(); td2.noteLocked(); }
          var pin2 = pinApi(); if (pin2 && pin2.logout) { try { pin2.logout(); } catch (e) {} }
          lock(hadSession() ? "session-expired" : "session-invalid"); return "session-invalid";
        }
        lock("server-down"); return "server-down";
      })
      .catch(function () { verifiedOnce = true; lock("server-down"); return "server-down"; });
  }

  /* Ouverture : reprise sans boîte si la session est encore valable et
     qu'il y a eu une utilisation il y a moins d'1 h ; boîte de
     reconnexion MANUELLE sinon (session connue mais plus active / délai
     d'1 h dépassé — avec vraie déconnexion) ; boîte de connexion
     automatique pour un visiteur jamais connecté. En mode reconnexion,
     AUCUNE vérification automatique n'est tentée : seul le clic sur
     « Se reconnecter » relance la vérification. */
  function resumeOrReconnect() {
    var pin = pinApi();
    if (!pin || !pin.isLoggedIn) return;
    if (pin.isLoggedIn()) {
      if (sessionKeptExpired()) { autoLogoutIdle(); return; }
      verify(true);
    } else if (hadSession()) {
      lock("session-expired");
    } else {
      verify(true);
    }
  }

  function onActivity() {
    if (!locked && sessionKeptExpired()) { autoLogoutIdle(); return; }
    touchActivity(false);
  }

  /* Contrôles propres à la boîte compacte v1.5 (la logique d'authentification
     reste entièrement dans fame-pin.js) : œil mot de passe, repli de
     l'inscription. La case « Rester connecté » est déclarative : cochée par
     défaut, elle reflète le comportement existant (session active pendant
     l'utilisation, déconnexion auto après 1 h sans utilisation) et ne le
     contourne jamais. */
  var boxWired = false;
  function wireBoxControls() {
    if (boxWired) return; boxWired = true;
    var eye = $("fame-pin-password-eye");
    var pwd = $("fame-pin-password");
    if (eye && pwd) eye.addEventListener("click", function () {
      var show = pwd.type === "password";
      pwd.type = show ? "text" : "password";
      eye.setAttribute("aria-pressed", show ? "true" : "false");
      eye.setAttribute("aria-label", show ? t("hidePassword") : t("showPassword"));
      try { pwd.focus(); } catch (e) {}
    });
    var toggle = $("fame-pin-create-toggle");
    var panel = $("fame-pin-create-account");
    if (toggle && panel) toggle.addEventListener("click", function () {
      var open = panel.hidden;
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) { var em = $("fame-pin-email-new"); if (em) em.focus(); }
    });
  }
  function resetPasswordEye() {
    var eye = $("fame-pin-password-eye");
    var pwd = $("fame-pin-password");
    if (pwd) pwd.type = "password";
    if (eye) { eye.setAttribute("aria-pressed", "false"); eye.setAttribute("aria-label", t("showPassword")); }
  }

  function start() {
    var td = trusted(); if (td) td.init({ app: APP }); // appareil de confiance : enregistrement + restauration du miroir de session
    buildOverlay(); applyLabels(); wireBoxControls();
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      if (pinApi() && pinApi().isLoggedIn) {
        clearInterval(timer);
        resumeOrReconnect();
      } else if (tries > 40) { clearInterval(timer); lock("server-down"); }
    }, 500);
    document.addEventListener("fame-pin:login", function () { resetPasswordEye(); setTimeout(function () { verify(true); }, 300); });
    document.addEventListener("fame-pin:logout", function () {
      var td = trusted();
      if (td && td.handleLogoutEvent()) { setTimeout(function () { verify(true); }, 400); return; } // appareil de confiance : la déconnexion est annulée, on revérifie
      if (conflictEmail) { conflictEmail = ""; setTimeout(function () { lock("already-connected"); }, 400); return; }
      if (idleAutoLogout) { idleAutoLogout = false; setTimeout(function () { lock("auto-logout"); }, 400); return; }
      clearSessionMarkers(); setTimeout(function () { verify(true); }, 400);
    });
    /* Refus serveur d'une 2e connexion (quand le backend l'appliquera) :
       FamePin n'émet pas encore cet événement — voir SPEC SERVEUR. */
    document.addEventListener("fame-pin:login-failed", function (ev) {
      var code = ev && ev.detail && ev.detail.code;
      if (code === "already_connected") lock("already-connected");
    });
    /* Un autre onglet vient de prendre la session unique de ce compte. */
    window.addEventListener("storage", function (ev) {
      if (ev.key !== LOCK_KEY || locked) return;
      var pin = pinApi();
      var email = (pin && pin.getEmail && pin.getEmail()) || "";
      if (email && otherTabHoldsLock(email)) lock("already-connected");
    });
    window.addEventListener("pagehide", function () { releaseLock(); });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden || !verifiedOnce) return;
      if (locked && reconnectMode) return; // boîte manuelle : on attend le clic « Se reconnecter »
      if (!locked && sessionKeptExpired()) { autoLogoutIdle(); return; }
      verify(false);
    });
    setInterval(function () {
      if (!verifiedOnce) return;
      if (locked && reconnectMode) return; // boîte manuelle : on attend le clic « Se reconnecter »
      if (!locked && sessionKeptExpired()) { autoLogoutIdle(); return; }
      if (!locked) heartbeatLock(); // session unique : battement de coeur
      if (window.FameTrustedDevice) FameTrustedDevice.maybeRefresh(); // appareil de confiance : rafraîchissement anticipé (404 tant que le backend ne l'offre pas)
      verify(false);
    }, 60000);
    /* Activité qui garde la session (v1.5.1) : clic, touche, molette /
       défilement, saisie et collage. Un utilisateur qui lit et fait
       défiler le fil reste connecté : seule 1 h VRAIMENT sans interaction
       déclenche la déconnexion automatique. */
    document.addEventListener("pointerdown", onActivity);
    document.addEventListener("keydown", onActivity);
    document.addEventListener("wheel", onActivity, { passive: true });
    document.addEventListener("input", onActivity);
    document.addEventListener("paste", onActivity);
    ["composer", "handle-form"].forEach(function (id) {
      var form = $(id);
      if (form) form.addEventListener("submit", function (ev) { if (locked) { ev.preventDefault(); ev.stopPropagation(); openLogin(); } else touchActivity(true); }, true);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
