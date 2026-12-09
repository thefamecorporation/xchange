/* xchange-access-gate.js — Accès XchanGe réservé aux comptes inscrits (Steve, 2026-12-07).
 * 7e application — gate IDENTIQUE aux 6 autres applications (Relay, OMEGA AI,
 * MarketPulse, Business Ultimum, Bunkers OS Zeta, WB1), seule la couleur change
 * (XchanGe : fond noir, rouge Fame #e10600). Même mise en page, mêmes options,
 * même taille, même texte, même comportement. Adapté du gate OMEGA AI v1.4.
 *
 * v1.5 — Boîte SIMPLE et COMPACTE, style Zeta Browser / Bunkers OS Zeta
 * Secure Login (Steve, 2026-12-07) : modale 340 px max, fond noir, bordure
 * fine rouge Fame #e10600, coins coupés en biseau (clip-path, 4 coins),
 * en-tête : les 3 logos officiels (Steve, 8 déc. 2026) — XchanGe au
 * centre, Fame Software et The Fame Corporation de chaque côté — +
 * « Connexion requise » rouge, champs sombres avec icônes (courriel,
 * mot de passe avec
 * œil), case « Rester connecté », gros bouton rouge pleine largeur,
 * inscription repliée sous un séparateur (« Créer un compte »), pied en
 * petits liens (mot de passe oublié, PIN oublié, se reconnecter) et ligne
 * de sécurité « Encrypted Session • Quantum TLS 1.4 • … ». Connexion
 * obligatoire inchangée (aucun skip, fermeture = « Connexion requise »),
 * comptes unifiés, déconnexion auto 1 h, compte déjà connecté = entrée directe,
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
 * v1.5.2 (8 déc. 2026) : la boîte de connexion ne bloque JAMAIS une
 * session active. Règle de Steve (capture 02:34) : si le compte est déjà
 * connecté, on entre directement, sans blocage. Le refus « Compte déjà
 * connecté » est supprimé : un autre onglet qui détient le verrou ne
 * bloque plus cet onglet — cet onglet reprend la session et entre. Un
 * autre onglet qui prend le verrou ne verrouille plus l'onglet actif.
 * Un refus serveur 409 already_connected n'ajoute plus de blocage côté
 * boîte (le formulaire reste utilisable, le message du serveur
 * s'affiche) ; la cause racine — session serveur encore valable 15 min
 * après une déconnexion locale — est réglée par fame-pin.js v1.1.2
 * (POST /api/accounts/logout à la déconnexion). La règle « une seule
 * connexion par compte » ne bloque plus personne côté client : le
 * verrou localStorage ne sert plus qu'à marquer l'onglet courant
 * (dernier onglet gagnant).
 * v1.5.3 (8 déc. 2026) : bouton « Se déconnecter » dans la boîte de
 * connexion (Steve). Si le compte est déjà connecté, l'utilisateur se
 * déconnecte proprement depuis la boîte — FamePin.logout() révoque la
 * session serveur (fame-pin.js v1.1.2) puis efface le jeton local — et
 * la boîte revient au formulaire de connexion : reconnexion immédiate,
 * plus de blocage « déjà connecté ». Le bouton est visible dès que la
 * boîte est ouverte.
 * v1.5.4 (8 déc. 2026) : les 3 logos officiels dans la boîte de
 * connexion (Steve) — XchanGe au centre (110 px, assets/img/
 * xchange-logo.webp, déjà en ligne, identique au fichier envoyé par
 * Steve), Fame Software à gauche et The Fame Corporation à droite
 * (56 px chacun, liés depuis le dépôt thefamecorporation/
 * thefamecorporation, assets/logos/ — même motif que les logos des
 * produits sur le site Fame Software ; l'API GitHub refuse les
 * binaires, on ne copie pas les fichiers). Le bouclier SVG dessiné et
 * le texte « XCHANGE » en capitales sont retirés : le nom s'écrit
 * partout « XchanGe » (même casse, partout dans l'application). Si
 * un logo ne se charge pas, il se masque au lieu d'afficher une image
 * cassée (onerror) — la boîte reste utilisable.
 * v1.6.0 (8 déc. 2026) : boîte ULTRA COMPACTE, style Zeta (Steve,
 * capture 6605_39_1hfw.jpg) — les 3 logos sont ENLEVÉS, il ne reste
 * que XchanGe : un seul logo (72 px, assets/img/xchange-logo.webp),
 * le nom « XchanGe » en gros et le slogan « XchanGe is the 🔑 » en
 * haut de la boîte. Modale 300 px (au lieu de 340), marges réduites.
 * Les autres options sont en petits caractères en bas du bouton
 * Connexion : mot de passe oublié, PIN oublié, se reconnecter et
 * se déconnecter (ce dernier n'est plus un gros bouton, mais un
 * petit lien comme les autres — il appelle toujours pin.logout()).
 * Connexion obligatoire, comptes unifiés, déconnexion auto 1 h,
 * jamais de blocage « déjà connecté » : inchangés.
 * v1.6.1 (8 déc. 2026) : NOUVEAUX UTILISATEURS, PREMIER MOIS GRATUIT
 * (Steve) — à la création du compte (événement fame-pin:pins-set avec
 * created=true, fin de l'inscription), la date d'inscription est
 * enregistrée en local (« xchange-account-registered-at-v1 ») : c'est
 * elle qui déclenche la visibilité maximale du premier mois dans
 * l'algorithme du fil (xchange-feed-algorithm.js v1.1.0). Enregistrée
 * une seule fois — jamais écrasée ensuite. Le serveur reste la source
 * de vérité (accounts.created_at) quand le backend livrera les routes.
 * v1.7.0 (8 déc. 2026) : ACCUEIL NEUTRE — CORRECTIF SAFE BROWSING.
 *   Google Safe Browsing signale thefamecorporation.github.io depuis le
 *   5 déc. 2026 : la boîte de connexion s'ouvrait à l'arrivée pour les
 *   visiteurs anonymes, avec le formulaire (courriel + mot de passe +
 *   double PIN) présent dans le HTML servi — signature d'hameçonnage.
 *   Désormais : (1) le formulaire #fame-pin n'est PLUS dans le HTML des
 *   pages — il est injecté par xchange-login-form.js au clic seulement ;
 *   (2) la boîte n'apparaît QU'APRÈS le clic sur « Se connecter » ;
 *   (3) à l'arrivée, le visiteur anonyme voit l'accueil neutre (hero
 *   [data-xchange-landing] sur index/fil, écran neutre injecté ici sur
 *   les autres pages) ; (4) session active = entrée directe, sans boîte ;
 *   compte déjà connu (had-session) ou session expirée = boîte de
 *   reconnexion comme avant ; déconnexion auto 1 h, une seule session
 *   par compte (dernier onglet gagnant), reconnexion 1 s : inchangés.
 *   FamePin.init est appelé par le formulaire au moment de l'injection.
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
 * - COMPTE DÉJÀ CONNECTÉ = ENTRÉE DIRECTE (v1.5.2, Steve 8 déc. 2026) :
 *   si le même compte est déjà connecté (autre onglet, autre appareil),
 *   la boîte ne bloque JAMAIS : on entre directement, sans message de
 *   refus. Le verrou localStorage ne sert plus qu'à marquer l'onglet
 *   courant (dernier onglet gagnant, battement de coeur) : il ne refuse
 *   plus rien. Un refus serveur 409 already_connected n'ajoute plus de
 *   blocage côté boîte. La vraie unicité par compte, si Steve la veut
 *   un jour, doit être appliquée CÔTÉ SERVEUR (travail backend, Kit1).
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
  var loginFormInjected = false, genericLanding = null; // v1.7.0 : formulaire injecté au clic, écran neutre générique
  var idleAutoLogout = false; // déconnexion auto 1 h sans utilisation en cours

  /* ---- session : marqueur d'onglet courant (v1.5.2) ----
     Le verrou localStorage ne REFUSE plus rien : il marque seulement
     quel onglet détient la session en ce moment (dernier onglet
     gagnant). Un compte déjà connecté entre directement, sans blocage. */
  var LOCK_KEY = "xchange-session-lock-v1";
  var tabId = "tab-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  var lockOwner = false;
  function readLock() { try { var raw = window.localStorage.getItem(LOCK_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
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
      forgotPassword: "Mot de passe oublié : contactez l'administrateur (Steve) — seul lui peut réinitialiser votre mot de passe.",
      forgotPin: "PIN oubliés : seul l'administrateur (Steve) peut réinitialiser vos PIN. Contactez-le par votre canal habituel.",
      forgotPasswordLink: "Mot de passe oublié",
      forgotPinLink: "PIN oublié",
      reconnectLink: "Se reconnecter",
      logout: "Se déconnecter",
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
      forgotPassword: "Forgot your password? Contact the administrator (Steve) — only he can reset your password.",
      forgotPin: "Forgot your PINs? Only the administrator (Steve) can reset your PINs. Contact him through your usual channel.",
      forgotPasswordLink: "Forgot password",
      forgotPinLink: "Forgot PIN",
      reconnectLink: "Reconnect",
      logout: "Log out",
      showPassword: "Show password",
      hidePassword: "Hide password"
    }
  };
  function lang() { return (document.documentElement.lang || "fr").slice(0, 2) === "en" ? "en" : "fr"; }
  function t(k) { return STR[lang()][k] || STR.fr[k]; }
  /* Textes de l'écran neutre générique (pages sans hero en page, v1.7.0). */
  var LANDING_STR = {
    fr: {
      login: "Se connecter",
      slogan: "L'échange est la clé",
      lede: "Publications courtes, reposts, réponses et tendances — avec profils, pages, groupes, événements, photos, vidéos, réactions et messagerie.",
      required: "Connexion requise pour utiliser XchanGe.",
      operator: "XchanGe est un réseau social, un produit de Fame Software, opéré par The Fame Corporation — Trois-Rivières, Canada."
    },
    en: {
      login: "Sign in",
      slogan: "Exchange is the key",
      lede: "Short posts, reposts, replies and trends — with profiles, pages, groups, events, photos, videos, reactions and messaging.",
      required: "Sign-in required to use XchanGe.",
      operator: "XchanGe is a social network, a Fame Software product, operated by The Fame Corporation — Trois-Rivières, Canada."
    }
  };
  function lt(k) { return LANDING_STR[lang()][k] || LANDING_STR.fr[k]; }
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
      /* Boîte v1.6.0 (style Zeta, ultra compacte) : 300 px max, fond
         noir, bordure fine rouge Fame, coins coupés en biseau
         (clip-path, 4 coins), pas d'arrondis. Un seul logo XchanGe. */
      "#fame-login-modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,.88);z-index:9995;display:flex;align-items:flex-start;justify-content:center;padding:24px 16px;box-sizing:border-box;overflow-y:auto}" +
      "#fame-login-modal-overlay[hidden]{display:none!important}" +
      "#fame-login-modal-overlay .fame-login-modal{background:#000000;color:#ffffff;border:1px solid #e10600;clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px);max-width:300px;width:100%;padding:12px 16px;box-sizing:border-box;font-family:system-ui,-apple-system,'Segoe UI',sans-serif}" +
      "#fame-login-modal-overlay .fame-login-logos{display:flex;align-items:center;justify-content:center;margin:0}" +
      "#fame-login-modal-overlay .fame-login-logo{display:block;flex-shrink:0}" +
      "#fame-login-modal-overlay .fame-login-logo-xchange{width:72px;height:72px}" +
      "#fame-login-modal-overlay .fame-login-name{text-align:center;color:#ffffff;font-weight:700;font-size:1.35rem;line-height:1.2;margin:2px 0 0}" +
      "#fame-login-modal-overlay .fame-login-slogan{text-align:center;color:#e10600;font-weight:700;font-size:.85rem;margin:2px 0 8px}" +
      "#fame-login-modal-overlay .fame-login-required{text-align:center;color:#e10600;font-weight:700;font-size:.85rem;margin:0 0 8px}" +
      "#fame-login-modal-overlay .fame-login-status{color:#ffb000;font-size:.88rem;margin:0 0 10px;min-height:1.2em;text-align:center}" +
      "#fame-login-modal-overlay .fame-login-status.error{color:#ff8a80}" +
      "#fame-login-modal-overlay .fame-login-modal #fame-pin{display:block!important;position:static!important;margin:0!important;max-width:none!important;width:100%!important}" +
      "#fame-login-modal-overlay .fame-login-modal #fame-pin .fame-pin-title,#fame-login-modal-overlay .fame-login-modal #fame-pin .fame-pin-lede,#fame-login-modal-overlay .fame-login-modal #fame-pin-login .fame-pin-subtitle,#fame-login-modal-overlay .fame-login-modal #fame-pin-create-account .fame-pin-subtitle{display:none}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-subtitle{font-size:.95rem;margin:0 0 8px}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-label{display:block;color:#ffffff;font-size:.85rem;margin:6px 0 4px}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-input{display:block;width:100%;box-sizing:border-box;background:#0d0d0d;color:#ffffff;border:1px solid #e10600;border-radius:0;min-height:40px;font-size:15px;padding:8px 12px}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-input::placeholder{color:#888888}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-input:focus{outline:none;border-color:#ff3b30;box-shadow:0 0 0 1px #ff3b30}" +
      "#fame-login-modal-overlay #fame-pin-email,#fame-login-modal-overlay #fame-pin-email-new{background-image:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23e10600%22 stroke-width=%222%22 stroke-linecap=%22round%22%3E%3Ccircle cx=%2212%22 cy=%228%22 r=%224%22/%3E%3Cpath d=%22M4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5%22/%3E%3C/svg%3E');background-repeat:no-repeat;background-position:11px center;background-size:18px 18px;padding-left:36px}" +
      "#fame-login-modal-overlay #fame-pin-password,#fame-login-modal-overlay #fame-pin-password-new,#fame-login-modal-overlay #fame-pin-password-confirm{background-image:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23e10600%22 stroke-width=%222%22 stroke-linecap=%22round%22%3E%3Crect x=%225%22 y=%2211%22 width=%2214%22 height=%229%22/%3E%3Cpath d=%22M8 11V7a4 4 0 0 1 8 0v4%22/%3E%3C/svg%3E');background-repeat:no-repeat;background-position:11px center;background-size:18px 18px;padding-left:36px}" +
      "#fame-login-modal-overlay #fame-pin-password{padding-right:38px}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-field{position:relative}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-eye{position:absolute;right:6px;top:50%;transform:translateY(-50%);background:none;border:none;color:#999999;cursor:pointer;padding:6px;line-height:0}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-eye:hover{color:#ffffff}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-eye[aria-pressed=\"true\"]{color:#e10600}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-stay{display:flex;align-items:center;gap:8px;color:#d8d8d8;font-size:.78rem;margin:8px 0 0;cursor:pointer}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-stay input{accent-color:#e10600;width:16px;height:16px;margin:0;cursor:pointer}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-btn{display:inline-block;background:#000000;color:#ffffff;border:1px solid #e10600;border-radius:0;min-height:44px;padding:9px 16px;font-size:15px;font-family:inherit;cursor:pointer}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-btn-primary{background:#e10600;color:#ffffff;font-weight:700;border-color:#e10600;clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}" +
      "#fame-login-modal-overlay #fame-pin #fame-pin-login-btn{width:100%}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-btn-small{min-height:32px;padding:5px 10px;font-size:.82rem}" +
      "#fame-login-modal-overlay #fame-pin .fame-pin-btn-ghost{width:100%;background:transparent;color:#d8d8d8;min-height:30px;padding:4px 10px;font-size:.78rem;border-color:transparent;text-decoration:underline;text-underline-offset:2px}" +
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
      "#fame-login-modal-overlay .fame-login-links{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin:10px 0 6px}" +
      "#fame-login-modal-overlay .fame-gate-logout{display:block;width:100%;min-height:28px;margin:0;background:transparent;color:#d8d8d8;border:none;font-size:.72rem;font-family:inherit;cursor:pointer;text-decoration:underline;text-underline-offset:2px}" +
      "#fame-login-modal-overlay .fame-gate-logout:active,#fame-login-modal-overlay .fame-gate-logout:focus{color:#ffffff;outline:none}" +
      "#fame-login-modal-overlay .fame-login-link{background:none;border:none;color:#d8d8d8;font-size:.72rem;font-family:inherit;cursor:pointer;padding:2px 0;text-decoration:underline;text-underline-offset:2px}" +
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
      "body.xchange .fame-pin-modal .fame-pin-status.error{color:#ff8a80}" +
      /* Accueil neutre v1.7.0 : le hero reste visible et cliquable quand la
         page est verrouillée ; le fil est masqué derrière l'accueil. */
      "body.xchange-locked [data-xchange-landing]{opacity:1!important;pointer-events:auto}" +
      "body.xchange-locked [data-lang-toggle]{opacity:1!important;pointer-events:auto}" +
      "body.xchange-landing main .xchange-layout{display:none}" +
      "#xchange-landing-overlay{position:fixed;inset:0;background:#000;color:#fff;z-index:9994;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:32px 20px;box-sizing:border-box;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;overflow-y:auto}" +
      "#xchange-landing-overlay[hidden]{display:none!important}" +
      "#xchange-landing-overlay .xchange-landing-name{font-size:36px;margin:10px 0 0}" +
      "#xchange-landing-overlay .xchange-landing-slogan{color:#e10600;font-weight:700;font-size:18px;margin:6px 0 0}" +
      "#xchange-landing-overlay .xchange-landing-lede{max-width:560px;color:#e8e8e8;font-size:16px;line-height:1.6;margin:18px 0 0}" +
      "#xchange-landing-overlay .xchange-landing-cta{margin-top:22px;background:#e10600;color:#fff;font-weight:700;font-size:18px;border:1px solid #e10600;padding:13px 40px;min-height:50px;cursor:pointer;font-family:inherit}" +
      "#xchange-landing-overlay .xchange-landing-required{color:#bbb;font-size:14px;margin:12px 0 0}" +
      "#xchange-landing-overlay .xchange-landing-operator{color:#999;font-size:14px;line-height:1.6;margin:20px 0 0;max-width:560px}";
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
      '<div class="fame-login-logos" id="xchange-gate-app" role="img" aria-label="XchanGe">' +
      '<img class="fame-login-logo fame-login-logo-xchange" src="assets/img/xchange-logo.webp" alt="XchanGe" width="72" height="72" onerror="this.style.display=\'none\'">' +
      '</div>' +
      '<div class="fame-login-name">XchanGe</div>' +
      '<div class="fame-login-slogan">XchanGe is the 🔑</div>' +
      '<div class="fame-login-required" id="xchange-gate-required"></div>' +
      '<p class="fame-login-status" id="xchange-gate-status" role="status" aria-live="polite"></p>' +
      '<div id="xchange-gate-pin-slot"></div>' +
      '<div class="fame-login-links">' +
      '<button type="button" class="fame-login-link" id="xchange-gate-forgot-password"></button>' +
      '<button type="button" class="fame-login-link" id="xchange-gate-forgot-pin"></button>' +
      '<button type="button" class="fame-login-link" id="xchange-gate-reconnect"></button>' +
      "</div>" +
      '<button type="button" class="fame-gate-logout" id="xchange-gate-logout"></button>' +
      '<p class="fame-login-secure">Encrypted Session • Quantum TLS 1.4 • Do not share your access credentials</p>' +
      "</div>";
    document.body.appendChild(overlay);
    /* Pas de bouton Fermer / Passer : la boîte ne se ferme pas tant que
       l'accès est verrouillé ; un clic hors de la boîte rappelle seulement
       « Connexion requise ». La reconnexion manuelle passe par le lien
       « Se reconnecter » (même action que l'ancien bouton). */
    overlay.querySelector("#xchange-gate-reconnect").addEventListener("click", function () { verify(true); });
    /* Bouton Déconnexion v1.5.3 (Steve) : déconnexion propre depuis la
       boîte — révocation serveur + jeton local effacé (fame-pin.js
       v1.1.2) — puis la boîte revient au formulaire de connexion, prête
       pour une reconnexion immédiate. Aucun blocage « déjà connecté ». */
    overlay.querySelector("#xchange-gate-logout").addEventListener("click", function () {
      var pin = pinApi();
      if (pin && typeof pin.logout === "function") { try { pin.logout(); } catch (e) {} }
    });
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
    else req.textContent = t("required");
    o.querySelector("#xchange-gate-forgot-password").textContent = t("forgotPasswordLink");
    o.querySelector("#xchange-gate-forgot-pin").textContent = t("forgotPinLink");
    o.querySelector("#xchange-gate-reconnect").textContent = t("reconnectLink");
    o.querySelector("#xchange-gate-logout").textContent = t("logout");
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
    ensureLoginForm();
    lock("not-logged-in");
    /* Ordre Steve 2026-12-07 (connexion d'abord, inscription dessous) :
       le focus va au champ courriel de la connexion, pas à celui de
       l'inscription. */
    var email = $("fame-pin-email") || $("fame-pin-email-new");
    if (email) setTimeout(function () { try { email.focus(); } catch (e) {} }, 100);
  }
  function hideOverlay() { if (overlay) overlay.hidden = true; }

  /* Formulaire injecté à la demande (v1.7.0) : le HTML servi ne contient
     plus #fame-pin. L'injection appelle FamePin.init ; les contrôles de
     la boîte (œil mot de passe, repli inscription) sont branchés ensuite. */
  function ensureLoginForm() {
    if (loginFormInjected) return !!$("fame-pin");
    loginFormInjected = true;
    if (window.XchanGeLoginForm && typeof window.XchanGeLoginForm.inject === "function") {
      try { window.XchanGeLoginForm.inject(); } catch (e) {}
    }
    wireBoxControls();
    return !!$("fame-pin");
  }

  /* Boutons « Se connecter » de l'accueil (hero en page ou écran neutre
     injecté) : la boîte n'apparaît qu'après ce clic, jamais à l'arrivée. */
  function wireLandingButtons() {
    document.querySelectorAll("[data-xchange-login]").forEach(function (btn) {
      if (btn.dataset.xchangeLoginWired) return;
      btn.dataset.xchangeLoginWired = "1";
      btn.addEventListener("click", function () { openLogin(); });
    });
  }

  /* Écran neutre générique (pages sans hero en page : profils, tarifs…) :
     même accueil, aucun champ d'identifiant, un seul bouton. */
  function buildGenericLanding() {
    if (genericLanding) return genericLanding;
    injectStyle();
    genericLanding = document.createElement("div");
    genericLanding.id = "xchange-landing-overlay";
    genericLanding.setAttribute("data-xchange-landing", "");
    genericLanding.hidden = true;
    genericLanding.innerHTML =
      '<img src="assets/img/xchange-logo.webp" alt="XchanGe" width="72" height="72" onerror="this.style.display=\'none\'">' +
      '<div class="xchange-landing-name">XchanGe</div>' +
      '<div class="xchange-landing-slogan"></div>' +
      '<p class="xchange-landing-lede"></p>' +
      '<button type="button" class="xchange-landing-cta" data-xchange-login></button>' +
      '<p class="xchange-landing-required"></p>' +
      '<p class="xchange-landing-operator"></p>';
    document.body.appendChild(genericLanding);
    wireLandingButtons();
    return genericLanding;
  }

  /* Arrivée anonyme : accueil neutre, application verrouillée derrière,
     aucune boîte, aucun formulaire. Une session active n'arrive jamais ici. */
  function showLanding() {
    locked = true;
    document.body.classList.add("xchange-locked");
    document.body.classList.add("xchange-landing");
    var hero = document.querySelector("[data-xchange-landing]");
    if (hero) {
      hero.hidden = false;
    } else {
      var g = buildGenericLanding();
      g.querySelector(".xchange-landing-slogan").textContent = lt("slogan");
      g.querySelector(".xchange-landing-lede").textContent = lt("lede");
      g.querySelector("[data-xchange-login]").textContent = lt("login");
      g.querySelector(".xchange-landing-required").textContent = lt("required");
      g.querySelector(".xchange-landing-operator").textContent = lt("operator");
      g.hidden = false;
    }
    setControlsDisabled(true);
  }
  function hideLanding() {
    document.body.classList.remove("xchange-landing");
    var hero = document.querySelector("[data-xchange-landing]");
    if (hero && hero.id === "xchange-landing") hero.hidden = true;
    if (genericLanding) genericLanding.hidden = true;
  }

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
      if (el.closest && el.closest("[data-xchange-landing]")) return; // v1.7.0 : bouton « Se connecter » toujours actif
      if (genericLanding && genericLanding.contains(el)) return; // v1.7.0 : écran neutre générique
      if (el.hasAttribute && el.hasAttribute("data-lang-toggle")) return; // v1.7.0 : bascule FR/EN avant connexion
      if (disabled) { if (!el.disabled) { el.dataset.xchangeGateDisabled = "1"; el.disabled = true; } }
      else if (el.dataset.xchangeGateDisabled === "1") { delete el.dataset.xchangeGateDisabled; el.disabled = false; }
    });
  }

  function lock(reason) {
    ensureLoginForm(); // v1.7.0 : le formulaire est injecté avant d'être monté dans la boîte
    locked = true;
    releaseLock(); // onglet verrouillé : il libère la session unique pour un autre onglet
    document.body.classList.add("xchange-locked");
    buildOverlay();
    if (reason === "session-expired" || reason === "auto-logout") {
      applyLabels("reconnect"); mountPinSection();
      setStatus(t(reason === "auto-logout" ? "autoLoggedOut" : "sessionExpired"), true);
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
    hideLanding(); // v1.7.0 : l'accueil neutre disparaît une fois connecté
    setControlsDisabled(false);
    hideOverlay();
    unmountPinSection();
    markHadSession();
    touchActivity(true);
    /* Accueil seul (index.html) : après connexion, on entre dans le fil. */
    var after = document.body.getAttribute("data-xchange-after-login");
    if (after) window.location.replace(after);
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

  function verify(openIfLocked) {
    var pin = pinApi();
    if (!pin || !pin.isLoggedIn) return Promise.resolve("pending");
    if (!pin.isLoggedIn()) { lock("not-logged-in"); return Promise.resolve("need-login"); }
    var email = (pin.getEmail && pin.getEmail()) || "";
    var headers = (pin.authHeaders && pin.authHeaders()) || {};
    /* Cache client v1.0.0 (fame-cache.js, 8 déc. 2026) : le statut PIN est
       mis en cache 10 min et les appels simultanés sont dédupliqués — le
       gate et FamePin partagent la même vérification au lieu d'en faire
       deux. Les vérifications manuelles (openIfLocked) forcent une
       lecture fraîche ; les vérifications périodiques utilisent le cache.
       Sans fame-cache.js, repli sur l'appel direct (comportement d'avant). */
    var pinStatusPromise = (window.FameCache && FameCache.getPinStatus)
      ? FameCache.getPinStatus(email, headers, openIfLocked)
      : fetch(SERVER + "/api/pin/status?email=" + encodeURIComponent(email), { headers: headers })
          .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { ok: r.ok, status: r.status, data: d }; }); });
    return pinStatusPromise
      .then(function (res) {
        verifiedOnce = true;
        if (res.ok && res.data && typeof res.data.role === "string") {
          /* v1.5.2 : compte déjà connecté = entrée directe. Même si un
             autre onglet détient le verrou, cet onglet reprend la session
             et entre — la boîte ne bloque jamais une session active. */
          var td = trusted(); if (td) td.noteVerified(email, res.data.role);
          claimLock(email); // cet onglet devient titulaire (dernier gagnant)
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
      showLanding(); // v1.7.0 : visiteur anonyme = accueil neutre, aucune boîte à l'arrivée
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
    buildOverlay(); applyLabels(); wireLandingButtons(); // v1.7.0 : la boîte ne s'ouvre plus qu'au clic (wireBoxControls suit l'injection)
    /* Session locale encore valable : on masque l'accueil tout de suite
       (la vérification serveur confirme ensuite) — pas de flash. */
    if (pinApi() && pinApi().isLoggedIn && pinApi().isLoggedIn()) hideLanding();
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      if (pinApi() && pinApi().isLoggedIn) {
        clearInterval(timer);
        resumeOrReconnect();
      } else if (tries > 40) { clearInterval(timer); lock("server-down"); }
    }, 500);
    document.addEventListener("fame-pin:login", function () { resetPasswordEye(); setTimeout(function () { verify(true); }, 300); });
    /* v1.6.1 — NOUVEAUX UTILISATEURS, PREMIER MOIS GRATUIT (Steve,
       8 déc. 2026) : à la création du compte (PIN définis pour la
       première fois, fin de l'inscription), on enregistre la date
       d'inscription en local — une seule fois, jamais écrasée. C'est
       cette date qui donne la visibilité maximale du premier mois dans
       l'algorithme du fil. Sans elle, pas de boost (on n'invente rien).
       Le serveur (accounts.created_at) deviendra la source de vérité. */
    document.addEventListener("fame-pin:pins-set", function (ev) {
      try {
        if (!ev || !ev.detail || ev.detail.created !== true) return;
        if (typeof window === "undefined" || !window.localStorage) return;
        var key = "xchange-account-registered-at-v1";
        if (!window.localStorage.getItem(key)) {
          window.localStorage.setItem(key, String(Date.now()));
        }
      } catch (e) { /* stockage indisponible : pas de date locale */ }
    });
    document.addEventListener("fame-pin:logout", function () {
      var td = trusted();
      if (td && td.handleLogoutEvent()) { setTimeout(function () { verify(true); }, 400); return; } // appareil de confiance : la déconnexion est annulée, on revérifie
      if (idleAutoLogout) { idleAutoLogout = false; setTimeout(function () { lock("auto-logout"); }, 400); return; }
      clearSessionMarkers(); setTimeout(function () { verify(true); }, 400);
    });
    /* Refus serveur 409 already_connected (v1.5.2) : la boîte n'ajoute
       AUCUN blocage. Le formulaire reste utilisable et affiche le message
       du serveur ; l'utilisateur peut réessayer. La cause racine (session
       serveur encore valable après une déconnexion locale) est réglée par
       fame-pin.js v1.1.2 (POST /api/accounts/logout à la déconnexion). */
    /* v1.5.2 : un autre onglet qui prend le verrou ne verrouille plus
       cet onglet — une session active n'est jamais bloquée par la boîte. */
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
  window.XchanGeGate = { version: "1.7.0", openLogin: openLogin, showLanding: showLanding };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
