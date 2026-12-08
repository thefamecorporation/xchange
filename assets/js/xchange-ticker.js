/* XchanGe — Bandeau défilant : bienvenue, Québec, scores sports,
   cotes boursières (8 déc. 2026, Steve).
   Le bandeau (.exchange-strip) alterne 4 segments, 30 s chacun :
     1. « Welcome to everyone on XchanGe ...!!!! » (texte déjà dans la page)
     2. « Le Québec est un Pays dans XchanGe » (8 déc. 2026, Steve) —
        avec le drapeau du Québec (assets/img/flag-quebec.svg, drapeau
        personnalisé XchanGe — pas un emoji Unicode, il n'en existe pas
        pour le Québec). Segment toujours présent, sans donnée externe.
     3. Scores sports du jour — matchs en cours et terminés seulement
        (NFL, NBA, WNBA, NHL, MLB, CFL, Soccer, WHL)
     4. Cotes boursières mondiales (Dow, S&P 500, Nasdaq, TSX, FTSE 100,
        DAX, CAC 40, Nikkei 225)
   Scores : « Logo score vs Logo score » — logo de l'équipe, son score,
   « vs », logo de l'autre équipe, son score. Aucun nom d'équipe en texte.
   Sources gratuites, sans clé, sans compte :
     - Sports (sauf WHL) : ESPN, scoreboard public
       https://site.api.espn.com/apis/site/v2/sports/<ligue>/scoreboard
     - WHL : Sofascore, API publique
       https://api.sofascore.com/api/v1/sport/ice-hockey/scheduled-events/<date>
     - Bourse : Stooq, CSV public
       https://stooq.com/q/l/?s=...&f=sd2t2ohlcv&h&e=csv
   Aucune donnée inventée : si une source ne répond pas ou s'il n'y a
   aucun match en cours/terminé aujourd'hui, le segment est simplement
   sauté (le bandeau reste sur Bienvenue / Sports / Bourse selon ce qui
   est disponible). Les valeurs sont mises en cache 5 min (mémoire +
   localStorage) et rafraîchies en arrière-plan.
   Le module expose window.XchanGeTicker pour les tests (fonctions pures
   _parseEspn/_parseSofa/_parseStooq/_formatGame, next(), stop()). */
(function () {
  "use strict";

  var WELCOME = "Welcome to everyone on XchanGe ...!!!!";
  /* Québec (8 déc. 2026, Steve) : « Le Québec est un Pays dans XchanGe »
     avec le drapeau du Québec. Le drapeau est le SVG personnalisé
     XchanGe (assets/img/flag-quebec.svg) — pas un emoji Unicode, il
     n'en existe pas pour le Québec (pas de code pays ISO 3166-1). */
  var QUEBEC_TEXT = "Le Québec est un Pays dans XchanGe";
  var QUEBEC_FLAG_URL = "assets/img/flag-quebec.svg";
  var SEGMENT_MS = 30000; /* 30 s par segment */
  var REFRESH_MS = 60 * 1000; /* auto-mise à jour en temps réel : 60 s,
    sans recharger la page (8 déc. 2026, Steve) — les données sont
    rechargées toutes les 60 s et le segment affiché est mis à jour
    aussitôt ; les cotes Stooq restent différées ~15 min côté source. */
  var FETCH_TIMEOUT_MS = 10000;
  var CACHE_KEY = "xchange-ticker-cache-v1";
  var CACHE_TTL_MS = 15 * 60 * 1000;

  var ESPN_BASE = "https://site.api.espn.com/apis/site/v2/sports/";
  /* Ligues ESPN vérifiées en direct le 8 déc. 2026 (HTTP 200). */
  var ESPN_LEAGUES = [
    { id: "NFL", label: "NFL", path: "football/nfl" },
    { id: "NBA", label: "NBA", path: "basketball/nba" },
    { id: "WNBA", label: "WNBA", path: "basketball/wnba" },
    { id: "NHL", label: "NHL", path: "hockey/nhl" },
    { id: "MLB", label: "MLB", path: "baseball/mlb" },
    { id: "CFL", label: "CFL", path: "football/cfl" },
    { id: "SOCCER", label: "SOCCER", path: "soccer/eng.1" },
    { id: "SOCCER", label: "SOCCER", path: "soccer/esp.1" },
    { id: "SOCCER", label: "SOCCER", path: "soccer/ger.1" },
    { id: "SOCCER", label: "SOCCER", path: "soccer/ita.1" },
    { id: "SOCCER", label: "SOCCER", path: "soccer/fra.1" },
    { id: "SOCCER", label: "SOCCER", path: "soccer/usa.1" },
    { id: "SOCCER", label: "SOCCER", path: "soccer/uefa.champions" }
  ];
  var SOFA_URL = "https://api.sofascore.com/api/v1/sport/ice-hockey/scheduled-events/";
  var STOOQ_URL = "https://stooq.com/q/l/?s=%5Edji,%5Espx,%5Eixic,%5Egsptse,%5Eftse,%5Egdaxi,%5Efchi,%5En225&f=sd2t2ohlcv&h&e=csv";
  var INDICES = {
    "^dji": "DOW JONES", "^spx": "S&P 500", "^ixic": "NASDAQ",
    "^gsptse": "TSX", "^ftse": "FTSE 100", "^gdaxi": "DAX",
    "^fchi": "CAC 40", "^n225": "NIKKEI 225"
  };

  function todayKey() {
    /* Date du jour à Trois-Rivières (America/Toronto), format AAAAMMJJ. */
    try {
      var parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(new Date());
      var y = "", m = "", d = "";
      parts.forEach(function (p) {
        if (p.type === "year") y = p.value;
        if (p.type === "month") m = p.value;
        if (p.type === "day") d = p.value;
      });
      return y + m + d;
    } catch (e) {
      var now = new Date();
      return String(now.getFullYear()) +
        ("0" + (now.getMonth() + 1)).slice(-2) +
        ("0" + now.getDate()).slice(-2);
    }
  }

  function fetchText(url) {
    var ctrl = null;
    var signal = undefined;
    try {
      if (typeof AbortController !== "undefined") {
        ctrl = new AbortController();
        signal = ctrl.signal;
        setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, FETCH_TIMEOUT_MS);
      }
    } catch (e) {}
    return fetch(url, signal ? { signal: signal } : {}).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    });
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* --- Parsers (fonctions pures, testables) --- */

  /* ESPN : ne garde que les matchs en cours (in) et terminés (post) du jour.
     Renvoie [{ league, home: { logo, score }, away: { logo, score }, status }].
     Aucun nom d'équipe n'est conservé — logos seulement. */
  function parseEspn(json, leagueLabel) {
    var out = [];
    var events = (json && json.events) || [];
    events.forEach(function (ev) {
      var comp = ev && ev.competitions && ev.competitions[0];
      if (!comp) return;
      var state = comp.status && comp.status.type && comp.status.type.state;
      if (state !== "in" && state !== "post") return; /* pas les matchs à venir */
      var cs = comp.competitors || [];
      if (cs.length < 2) return;
      var home = null, away = null;
      cs.forEach(function (c) {
        var team = { logo: (c.team && c.team.logo) || "", score: c.score == null ? "" : String(c.score) };
        if (c.homeAway === "home") home = team;
        else if (c.homeAway === "away") away = team;
      });
      if (!home || !away || !home.logo || !away.logo) return;
      var status = "";
      if (state === "post") status = "FINAL";
      else if (comp.status && comp.status.displayClock) status = String(comp.status.displayClock);
      else if (comp.status && comp.status.type && comp.status.type.shortDetail) status = String(comp.status.type.shortDetail);
      out.push({ league: leagueLabel, home: home, away: away, status: status });
    });
    return out;
  }

  /* Sofascore (WHL) : même forme que parseEspn. */
  function parseSofa(json) {
    var out = [];
    var events = (json && json.events) || [];
    events.forEach(function (ev) {
      var tourney = ev && ev.tournament && ev.tournament.name;
      if (tourney !== "WHL") return;
      var type = ev.status && ev.status.type;
      if (type !== "inprogress" && type !== "finished") return;
      var hs = ev.homeScore && ev.homeScore.current;
      var as = ev.awayScore && ev.awayScore.current;
      if (hs == null || as == null) return;
      var hid = ev.homeTeam && ev.homeTeam.id;
      var aid = ev.awayTeam && ev.awayTeam.id;
      if (!hid || !aid) return;
      var status = type === "finished" ? "FINAL"
        : (ev.status && ev.status.description ? String(ev.status.description) : "EN COURS");
      out.push({
        league: "WHL",
        home: { logo: "https://api.sofascore.com/api/v1/team/" + hid + "/image", score: String(hs) },
        away: { logo: "https://api.sofascore.com/api/v1/team/" + aid + "/image", score: String(as) },
        status: status
      });
    });
    return out;
  }

  /* Stooq CSV : Symbol,Date,Time,Open,High,Low,Close,Volume.
     Renvoie [{ label, value, change }] — change = variation du jour
     (clôture vs ouverture), en %. */
  function parseStooq(csv) {
    var out = [];
    var lines = String(csv || "").split(/\r?\n/);
    lines.forEach(function (line, i) {
      if (i === 0 || !line.trim()) return;
      var cols = line.split(",");
      var sym = (cols[0] || "").trim().toLowerCase();
      var label = INDICES[sym];
      if (!label) return;
      var open = parseFloat(cols[3]);
      var close = parseFloat(cols[6]);
      if (isNaN(open) || isNaN(close) || open === 0) return;
      out.push({ label: label, value: close, change: (close - open) / open * 100 });
    });
    return out;
  }

  /* « Logo score vs Logo score » + statut court (FINAL / horloge). */
  function formatGame(g) {
    var status = g.status ? " " + esc(g.status) : "";
    return "<img class=\"ticker-logo\" src=\"" + esc(g.home.logo) + "\" alt=\"\" loading=\"lazy\"> " +
      esc(g.home.score) + " vs " +
      "<img class=\"ticker-logo\" src=\"" + esc(g.away.logo) + "\" alt=\"\" loading=\"lazy\"> " +
      esc(g.away.score) + status;
  }

  function formatQuote(q) {
    var sign = q.change >= 0 ? "+" : "";
    return esc(q.label) + " " +
      q.value.toLocaleString("fr-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
      " " + sign + q.change.toFixed(1).replace(".", ",") + " %";
  }

  /* Répète le contenu jusqu'à remplir le bandeau (évite les trous quand
     il n'y a que 1 ou 2 matchs). */
  function padSegment(html) {
    var s = html;
    var guard = 0;
    while (s.length < 1800 && guard < 6) { s += " • " + html; guard++; }
    return s;
  }

  function buildSportsHtml(games) {
    var parts = [];
    var byLeague = {};
    var order = [];
    games.forEach(function (g) {
      if (!byLeague[g.league]) { byLeague[g.league] = []; order.push(g.league); }
      byLeague[g.league].push(g);
    });
    order.forEach(function (league) {
      parts.push("<b>" + esc(league) + "</b> ");
      parts.push(byLeague[league].map(formatGame).join(" • "));
    });
    return padSegment(parts.join(" • "));
  }

  function buildQuotesHtml(quotes) {
    return padSegment(quotes.map(formatQuote).join(" • "));
  }

  function buildWelcomeHtml() {
    return padSegment(WELCOME);
  }

  function buildQuebecHtml() {
    return padSegment("<img class=\"ticker-flag-quebec\" src=\"" +
      esc(QUEBEC_FLAG_URL) + "\" alt=\"Drapeau du Québec\" loading=\"lazy\"> " +
      esc(QUEBEC_TEXT));
  }

  /* --- Chargement des données --- */

  var cache = { sports: [], quotes: [], ts: 0 };

  function loadCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (data && Date.now() - data.ts < CACHE_TTL_MS) {
        cache.sports = data.sports || [];
        cache.quotes = data.quotes || [];
        cache.ts = data.ts;
      }
    } catch (e) {}
  }

  function saveCache() {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        sports: cache.sports, quotes: cache.quotes, ts: Date.now()
      }));
    } catch (e) {}
  }

  function refresh() {
    var date = todayKey();
    var jobs = ESPN_LEAGUES.map(function (lg) {
      return fetchText(ESPN_BASE + lg.path + "/scoreboard?dates=" + date)
        .then(function (t) { return parseEspn(JSON.parse(t), lg.label); })
        .catch(function () { return []; });
    });
    jobs.push(fetchText(SOFA_URL + date)
      .then(function (t) { return parseSofa(JSON.parse(t)); })
      .catch(function () { return []; }));
    jobs.push(fetchText(STOOQ_URL)
      .then(function (t) { return parseStooq(t); })
      .catch(function () { return null; }));
    return Promise.all(jobs).then(function (results) {
      var sports = [];
      results.slice(0, ESPN_LEAGUES.length + 1).forEach(function (list) {
        sports = sports.concat(list || []);
      });
      var quotes = results[results.length - 1];
      if (sports.length) cache.sports = sports;
      if (quotes && quotes.length) cache.quotes = quotes;
      cache.ts = Date.now();
      saveCache();
      /* Temps réel : si le segment affiché est Sports ou Bourse, il est
         mis à jour aussitôt avec les nouvelles données, sans attendre
         la prochaine rotation et sans recharger la page. */
      var list = segments();
      var current = list[segmentIndex] || list[0];
      if (current && (current.id === "sports" || current.id === "quotes")) {
        renderSegment(current);
      }
      return cache;
    });
  }

  /* --- Rotation des segments --- */

  var strips = [];
  var welcomeHtml = "";
  var segmentIndex = 0;
  var rotationTimer = null;
  var refreshTimer = null;

  function segments() {
    var list = [{ id: "welcome", html: welcomeHtml || buildWelcomeHtml() }];
    /* Québec : toujours présent, sans donnée externe — il apparaît à
       chaque rotation, même si Sports et Bourse sont sautés (panne). */
    list.push({ id: "quebec", html: buildQuebecHtml() });
    if (cache.sports.length) list.push({ id: "sports", html: buildSportsHtml(cache.sports) });
    if (cache.quotes.length) list.push({ id: "quotes", html: buildQuotesHtml(cache.quotes) });
    return list;
  }

  function renderSegment(seg) {
    strips.forEach(function (span) {
      /* Redémarre le défilement au début du nouveau segment. */
      try { span.style.animation = "none"; } catch (e) {}
      span.innerHTML = seg.html;
      try { void span.offsetWidth; span.style.animation = ""; } catch (e) {}
    });
  }

  function next() {
    var list = segments();
    if (!list.length) return;
    segmentIndex = (segmentIndex + 1) % list.length;
    renderSegment(list[segmentIndex]);
  }

  function start() {
    var nodes = document.querySelectorAll(".exchange-strip span");
    if (!nodes || !nodes.length) return;
    strips = [];
    for (var i = 0; i < nodes.length; i++) strips.push(nodes[i]);
    welcomeHtml = strips[0].innerHTML;
    loadCache();
    refresh();
    rotationTimer = setInterval(next, SEGMENT_MS);
    refreshTimer = setInterval(refresh, REFRESH_MS);
    /* Temps réel : quand l'onglet redevient visible (les minuteurs sont
       ralentis en arrière-plan), on recharge aussitôt les données. */
    if (typeof document !== "undefined" && document.addEventListener) {
      document.addEventListener("visibilitychange", function () {
        if (!document.hidden) refresh();
      });
    }
  }

  function stop() {
    if (rotationTimer) clearInterval(rotationTimer);
    if (refreshTimer) clearInterval(refreshTimer);
    rotationTimer = null;
    refreshTimer = null;
  }

  if (typeof document !== "undefined" && document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else if (typeof document !== "undefined") {
    start();
  }

  if (typeof window !== "undefined") {
    window.XchanGeTicker = {
      start: start, stop: stop, next: next, refresh: refresh,
      segments: segments, renderSegment: renderSegment,
      _parseEspn: parseEspn, _parseSofa: parseSofa, _parseStooq: parseStooq,
      _formatGame: formatGame, _formatQuote: formatQuote,
      _buildSportsHtml: buildSportsHtml, _buildQuotesHtml: buildQuotesHtml,
      _buildQuebecHtml: buildQuebecHtml,
      _todayKey: todayKey, _cache: cache, WELCOME: WELCOME,
      QUEBEC_TEXT: QUEBEC_TEXT, QUEBEC_FLAG_URL: QUEBEC_FLAG_URL
    };
  }
})();
