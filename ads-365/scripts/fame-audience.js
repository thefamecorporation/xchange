/**
 * fame-audience.js v1.0.0 — XchanGe ads-365 : algorithme "users en ligne"
 * -------------------------------------------------------------------------
 * But : ajuster la diffusion des pubs des 15 comptes XchanGe selon le nombre
 * d'utilisateurs en ligne, sans jamais dépasser les plafonds anti-spam.
 *
 * Source de vérité (par ordre) :
 *  1. Serveur : GET https://fame-server.thastevefame.workers.dev/api/visitors/summary
 *     (route à créer par Kit1 — voir docs/SPEC-serveur-multi-comptes.md ;
 *      au 9 déc. 2026 elle répond 404, c'est dit honnêtement, on passe au local).
 *  2. Local : window.FameVisitors / window.OmegaVisitors (fame-visitors.js,
 *     omega-visitors.js) — données de CE navigateur sur CE site, partielles
 *     par construction (localStorage par origine).
 *  3. Aucune donnée : mode BASE (cadence normale, jamais de supposition).
 *
 * Aucune donnée personnelle : uniques = navigateurs/jours distincts,
 * pages vues = chargements. Aucun secret, aucune clé.
 *
 * Estimation "users en ligne" (onlineNow) :
 *   - serveur : summary.onlineNow si présent, sinon viewsLastHour.
 *   - local   : pages vues aujourd'hui sur XchanGe, ramenées à l'heure
 *               (vues / heures écoulées depuis 07:00), plafonnées.
 *   - sinon   : null (inconnu).
 *
 * Paliers et rythme (fenêtre fixe 07:00-21:00 Toronto, 15 comptes) :
 *   UNKNOWN (aucune donnée) : BASE — 15 comptes/heure, décalage 2 min.
 *   LOW     (onlineNow < 150) : 15 comptes/heure, décalage 3 min
 *             (on étale : moins de monde = on ne presse pas).
 *   MEDIUM  (150-399) : BASE — 15 comptes/heure, décalage 2 min.
 *   HIGH    (400-999) : BASE + 1 créneau bonus à HH:45 pour le produit
 *             le plus vu de l'heure précédente (même compte, texte variante
 *             opposée). Max 16 pubs/heure réseau.
 *   PEAK    (>= 1000) : HIGH + bonus étendu aux 3 produits les plus vus
 *             (HH:45, HH:48, HH:51). Max 18 pubs/heure réseau.
 *
 * Plafonds anti-spam (jamais dépassés, quel que soit le palier) :
 *   - max 2 pubs / compte / heure ; max 18 pubs / heure sur tout XchanGe ;
 *   - min 90 s entre deux publications (même réseau) ;
 *   - 1 seule pub par compte et par langue et par variante dans la même heure ;
 *   - en cas de 403 / 429 / "trop de publications" : ARRÊT IMMÉDIAT,
 *     paused=true, aucune reprise automatique.
 * Usage navigateur : <script src="scripts/fame-audience.js"></script>
 *   FameAudience.decide({onlineNow: 320}).tier // "MEDIUM"
 * Usage Node : module.exports = FameAudience (fetch natif Node 18+).
 */
(function (global) {
  "use strict";
  var VERSION = "1.0.0";
  var SERVER = "https://fame-server.thastevefame.workers.dev";
  var SUMMARY_URL = SERVER + "/api/visitors/summary";

  var TIERS = {
    UNKNOWN: { label: "UNKNOWN", staggerMin: 2, bonusSlots: 0, maxPerHour: 15 },
    LOW:     { label: "LOW",     staggerMin: 3, bonusSlots: 0, maxPerHour: 15 },
    MEDIUM:  { label: "MEDIUM",  staggerMin: 2, bonusSlots: 0, maxPerHour: 15 },
    HIGH:    { label: "HIGH",    staggerMin: 2, bonusSlots: 1, maxPerHour: 16 },
    PEAK:    { label: "PEAK",    staggerMin: 2, bonusSlots: 3, maxPerHour: 18 }
  };
  var CAPS = {
    maxPerAccountPerHour: 2,
    maxPerHourNetwork: 18,
    minSecondsBetweenPosts: 90,
    windowStartHour: 7,
    windowEndHour: 21
  };

  function tierFor(onlineNow) {
    if (onlineNow === null || onlineNow === undefined || isNaN(onlineNow)) return TIERS.UNKNOWN;
    if (onlineNow < 150) return TIERS.LOW;
    if (onlineNow < 400) return TIERS.MEDIUM;
    if (onlineNow < 1000) return TIERS.HIGH;
    return TIERS.PEAK;
  }

  /* Estimation locale (repli) : vues du jour / heures écoulées depuis 07:00. */
  function localOnlineNow(now) {
    try {
      var data = null;
      if (global.FameVisitors && typeof global.FameVisitors.getAll === "function") data = global.FameVisitors.getAll();
      else if (global.OmegaVisitors && typeof global.OmegaVisitors.getData === "function") {
        var d = global.OmegaVisitors.getData(); data = d && d.data ? d.data : null;
      }
      if (!data || !data.today) return null;
      var hours = Math.max(1, (now.getHours() - 7) + now.getMinutes() / 60);
      return Math.round(data.today.views / hours);
    } catch (e) { return null; }
  }

  function fetchServerSummary() {
    if (typeof global.fetch !== "function") return Promise.resolve(null);
    return global.fetch(SUMMARY_URL, { headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) return null; return r.json(); })
      .then(function (json) {
        if (!json) return null;
        var online = (typeof json.onlineNow === "number") ? json.onlineNow
          : (typeof json.viewsLastHour === "number") ? json.viewsLastHour : null;
        return { onlineNow: online, source: "server", raw: json };
      })
      .catch(function () { return null; });
  }

  /* Décision complète pour une heure donnée. Entrée : {onlineNow, source, topProducts[]}. */
  function decide(input) {
    input = input || {};
    var onlineNow = (input.onlineNow === undefined) ? localOnlineNow(new Date()) : input.onlineNow;
    var tier = tierFor(onlineNow);
    var bonus = [];
    if (tier.bonusSlots > 0 && Array.isArray(input.topProducts)) {
      bonus = input.topProducts.slice(0, tier.bonusSlots).map(function (p, i) {
        return { account: p.account, product: p.product, minute: 45 + i * 3, reason: "top produit, palier " + tier.label };
      });
    }
    return {
      version: VERSION, onlineNow: onlineNow,
      source: input.source || (onlineNow === null ? "none" : "local"),
      tier: tier.label, staggerMin: tier.staggerMin,
      bonusSlots: bonus, maxPerHour: tier.maxPerHour, caps: CAPS
    };
  }

  var api = { version: VERSION, TIERS: TIERS, CAPS: CAPS, tierFor: tierFor,
    decide: decide, localOnlineNow: localOnlineNow, fetchServerSummary: fetchServerSummary };
  global.FameAudience = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
