/* xchange-server.js — Lien entre XchanGe et le serveur de la corporation (Steve, 2026-12-07).
 *
 * Ce que ce module fait : il prouve, en direct et en visible, que XchanGe est
 * branché au serveur de la corporation https://fame-server.thastevefame.workers.dev
 * (Cloudflare Worker). Il interroge deux routes PUBLIQUES, en lecture seule,
 * sans aucun jeton, mot de passe ni PIN :
 *   - GET /api/health        -> serveur en ligne, version, pin_enabled
 *   - GET /api/apps/status   -> liste des applications connues du serveur
 * et il affiche le résultat dans le pied de page, en FR/EN, vérifié une
 * seule fois au chargement puis à chaque (re)connexion (phase 0.2,
 * 2026-12-08 : le sondage toutes les 60 s est supprimé). Exposé via
 * window.XchanGeServer { SERVER, state, check }.
 *
 * Ce que ce module NE fait PAS : il ne remplace ni FamePin ni le gate
 * (assets/fame-pin.js + assets/xchange-access-gate.js), qui eux appellent
 * déjà le vrai serveur pour la connexion, les comptes unifiés, le double PIN
 * et la vérification de session (POST /api/accounts/login|create,
 * POST /api/pin/set|verify, GET /api/pin/status + X-Login-Session).
 * Il n'envoie aucune publication, aucun profil, aucun badge au serveur :
 * il n'existe AUCUNE route serveur pour le réseau social lui-même
 * (/api/xchange/*, /api/posts, /api/profiles, /api/badges,
 * /api/verification/* -> 404 « Route inconnue », vérifié en direct le
 * 2026-12-07). Les publications, profils, badges et vérifications restent
 * donc locaux (localStorage) tant que le backend (Kit1) ne crée pas ces
 * routes — voir la SPEC SERVEUR en bas de ce fichier.
 *
 * ÉTAT HONNÊTE au 2026-12-07 (serveur v1.3.41) : XchanGe n'apparaît PAS
 * dans /api/apps/status — le serveur ne connaît que les 6 autres
 * applications (OMEGA AI, Relay, MarketPulse, Business Ultimum,
 * Bunkers OS Zeta, WB1). Ce module l'affiche tel quel (« pas encore
 * enregistré ») au lieu de prétendre le contraire. L'enregistrement
 * côté serveur est un travail backend (Kit1).
 *
 * SPEC SERVEUR (Kit1) — pour que XchanGe soit un vrai réseau social :
 *   1. Enregistrer XchanGe dans /api/apps/status (slug « xchange »).
 *   2. Routes publications : POST/GET /api/xchange/posts, likes, reposts,
 *      réponses — avec session X-Login-Session obligatoire, jamais sans.
 *   3. Routes profils : GET/POST /api/xchange/profiles (identifiant unique,
 *      blocage des 942 identifiants réservés côté serveur, pas seulement
 *      côté navigateur).
 *   4. Routes badges : GET /api/xchange/badges, attribution or/argent/bleu
 *      réservée au compte créateur, produits de Steve gratuits.
 *   5. Routes vérification : POST /api/xchange/verification/requests,
 *      approbation/refus par le compte créateur seulement, journalisé.
 *   6. Sessions : POST /api/accounts/refresh (404 aujourd'hui), registre
 *      d'appareils POST /api/devices/register (404), registre de sessions
 *      actives + refus 409 already_connected pour la session unique,
 *      refus serveur des appels /api/* sans session (le gate est
 *      client-only aujourd'hui).
 */
(function () {
  "use strict";
  var SERVER = "https://fame-server.thastevefame.workers.dev";
  var state = {
    connected: false, version: "", pinEnabled: false,
    registered: false, appsTotal: 0, checkedAt: "", error: ""
  };

  function lang() {
    try { return (document.documentElement && document.documentElement.lang === "en") ? "en" : "fr"; }
    catch (e) { return "fr"; }
  }
  function el() { try { return document.getElementById("xchange-server-status"); } catch (e) { return null; } }

  function render() {
    var node = el();
    if (!node) return;
    var fr, en;
    if (!state.checkedAt) {
      fr = "Serveur de la corporation : vérification…";
      en = "Corporation server: checking…";
    } else if (!state.connected) {
      fr = "Serveur de la corporation : injoignable — accès bloqué tant que le serveur ne répond pas.";
      en = "Corporation server: unreachable — access blocked while the server does not answer.";
    } else if (!state.registered) {
      fr = "Serveur de la corporation : connecté — v" + state.version + " · double PIN " + (state.pinEnabled ? "activé" : "non activé") + " · XchanGe pas encore enregistré dans la liste des applications du serveur (côté serveur à venir).";
      en = "Corporation server: connected — v" + state.version + " · two-PIN " + (state.pinEnabled ? "enabled" : "not enabled") + " · XchanGe not yet registered in the server's application list (server-side work coming).";
    } else {
      fr = "Serveur de la corporation : connecté — v" + state.version + " · double PIN " + (state.pinEnabled ? "activé" : "non activé") + " · XchanGe enregistré (" + state.appsTotal + " applications).";
      en = "Corporation server: connected — v" + state.version + " · two-PIN " + (state.pinEnabled ? "enabled" : "not enabled") + " · XchanGe registered (" + state.appsTotal + " applications).";
    }
    try {
      node.setAttribute("data-fr", fr);
      node.setAttribute("data-en", en);
      node.textContent = (lang() === "en") ? en : fr;
      if (node.classList) {
        node.classList.toggle("server-connected", state.connected);
        node.classList.toggle("server-down", !!state.checkedAt && !state.connected);
      }
    } catch (e) { /* affichage indisponible : on ignore */ }
  }

  function fetchJSON(path) {
    return fetch(SERVER + path, { cache: "no-store" })
      .then(function (r) { return r.json().catch(function () { return null; }); })
      .catch(function () { return null; });
  }

  /* Vérification en direct : santé du serveur + enregistrement de XchanGe.
     Ne transmet aucun identifiant, mot de passe, PIN ni jeton. */
  function check() {
    /* Cache client v1.0.0 (fame-cache.js) : santé + liste des applications
       regroupées et mises en cache 10 min, partagées avec les autres
       modules (panneaux, sonde FamePin) ; sans fame-cache.js, comportement
       d'avant. */
    return (window.FameCache && FameCache.getServerStatus
      ? FameCache.getServerStatus(fetchJSON, ["/api/health", "/api/apps/status"])
      : Promise.all([fetchJSON("/api/health"), fetchJSON("/api/apps/status")]))
      .then(function (res) {
        var h = res[0], a = res[1];
        state.checkedAt = new Date().toISOString();
        if (h && h.status === "ok") {
          state.connected = true;
          state.version = h.version || "";
          state.pinEnabled = h.pin_enabled === true;
          state.error = "";
        } else {
          state.connected = false;
          state.version = "";
          state.pinEnabled = false;
          state.error = "health";
        }
        if (a && a.apps && a.apps.length !== undefined) {
          state.appsTotal = a.apps.length;
          state.registered = a.apps.some(function (x) {
            return (x && (x.slug === "xchange" || x.app === "XchanGe"));
          });
        } else {
          state.appsTotal = 0;
          state.registered = false;
        }
        render();
        return state;
      })
      .catch(function () {
        state.checkedAt = new Date().toISOString();
        state.connected = false;
        state.registered = false;
        render();
        return state;
      });
  }

  window.XchanGeServer = { SERVER: SERVER, state: state, check: check };

  function start() {
    render();
    check();
    try {
      document.addEventListener("fame-pin:login", function () { setTimeout(check, 500); });
      document.addEventListener("fame-pin:logout", function () { setTimeout(check, 500); });
    } catch (e) { /* écoute indisponible : on ignore */ }
  }
  if (typeof document !== "undefined" && document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
