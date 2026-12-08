/* XchanGe — lecteurs embarqués YouTube + Spotify dans les posts v1.0.0
   (8 déc. 2026, Steve : les liens YouTube et Spotify doivent s'écouter
   directement dans les posts, sans quitter XchanGe).
   v1.1.0 (8 déc. 2026, Steve) : EXTRAITS SPOTIFY — l'utilisateur
   choisit une chanson Spotify et la met en extrait dans son post ou
   sa story (bouton « 🎵 Extrait Spotify » du compositeur, champ
   d'extrait du compositeur de story). L'extrait, c'est le lecteur
   Spotify de la piste : aperçu de 30 s pour un visiteur sans compte
   Spotify, piste entière pour un compte Spotify connecté — c'est la
   règle de Spotify, pas de XchanGe. AUCUNE LIMITE DE LONGUEUR
   imposée par XchanGe sur l'extrait choisi (ordre de Steve, 8 déc.
   2026) : n'importe quelle piste, de n'importe quelle durée.
   Un lien YouTube ou Spotify collé dans le texte d'un post devient un
   lecteur embarqué sous le texte ; les entrées média de type "youtube"
   ou "spotify" (posts serveur à venir) sont rendues pareil.
   Sécurité : seuls les identifiants valides sont acceptés (YouTube :
   11 caractères [A-Za-z0-9_-] ; Spotify : 22 caractères [A-Za-z0-9],
   type parmi track/album/playlist/episode/show/artist). Tout le reste
   est ignoré — aucune URL arbitraire ne peut devenir une iframe, aucun
   HTML du texte n'est jamais interprété (le texte est toujours échappé).
   Domaines des iframes : youtube-nocookie.com (YouTube, sans cookies
   de suivi) et open.spotify.com/embed (Spotify). Aucune autre origine.
   Lecture : pas de lecture automatique — l'utilisateur appuie sur
   Lecture dans le lecteur embarqué. Aucun appel réseau par ce module
   (les iframes chargent leur lecteur chez YouTube / Spotify).
   Local seulement comme le reste des posts : aucune donnée envoyée. */
(function () {
  "use strict";

  var YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
  var SPOTIFY_ID = /^[A-Za-z0-9]{22}$/;
  var SPOTIFY_KINDS = ["track", "album", "playlist", "episode", "show", "artist"];
  var MAX_EMBEDS_PER_POST = 4;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  /* Ponctuation finale collée par l'utilisateur (point, virgule,
     parenthèse) : elle ne fait pas partie du lien. */
  function trimUrl(raw) {
    var u = String(raw || "").replace(/[)\]}.,;:!?]+$/, "");
    return u;
  }
  function parseQuery(qs) {
    var out = {};
    if (!qs) return out;
    qs.split("&").forEach(function (pair) {
      var i = pair.indexOf("=");
      if (i === -1) return;
      try {
        out[decodeURIComponent(pair.slice(0, i))] =
          decodeURIComponent(pair.slice(i + 1).replace(/\+/g, " "));
      } catch (e) { /* paramètre illisible : on ignore */ }
    });
    return out;
  }
  /* "1m30s", "90s", "90" -> secondes (démarrage YouTube). */
  function parseStart(v) {
    if (v == null || v === "") return 0;
    var s = String(v).trim();
    var m = /^(\d+)h(\d+)m(\d+)s$/.exec(s) ||
      /^(\d+)m(\d+)s$/.exec(s) || /^(\d+)s$/.exec(s) || /^(\d+)$/.exec(s);
    if (!m) return 0;
    var parts = m.slice(1).map(function (x) { return parseInt(x, 10) || 0; });
    var total = 0;
    if (parts.length === 3) total = parts[0] * 3600 + parts[1] * 60 + parts[2];
    else if (parts.length === 2) total = parts[0] * 60 + parts[1];
    else total = parts[0];
    return total > 0 ? total : 0;
  }
  function splitUrl(raw) {
    var u = trimUrl(raw);
    var hash = u.indexOf("#");
    if (hash !== -1) u = u.slice(0, hash);
    var q = u.indexOf("?");
    return { base: q === -1 ? u : u.slice(0, q), query: q === -1 ? "" : u.slice(q + 1) };
  }

  /* --- YouTube --- */
  function parseYouTubeUrl(raw) {
    var u = trimUrl(raw);
    if (!/^https?:\/\//i.test(u)) return null;
    var parts = splitUrl(u);
    var q = parseQuery(parts.query);
    var host = "";
    var path = "";
    var m = /^https?:\/\/([^\/]+)(\/.*)?$/i.exec(parts.base);
    if (!m) return null;
    host = m[1].toLowerCase().replace(/^www\./, "");
    path = m[2] || "";
    var id = "";
    var start = parseStart(q.t || q.start || "");
    if (host === "youtu.be") {
      id = path.replace(/^\//, "").split("/")[0];
    } else if (host === "youtube.com" || host === "m.youtube.com" ||
               host === "music.youtube.com") {
      if (path === "/watch" || path.indexOf("/watch") === 0) {
        id = q.v || "";
      } else {
        var seg = path.split("/").filter(Boolean);
        if (seg.length >= 2 &&
            (seg[0] === "embed" || seg[0] === "shorts" ||
             seg[0] === "live" || seg[0] === "v")) {
          id = seg[1];
        }
      }
    } else {
      return null;
    }
    if (!YOUTUBE_ID.test(id)) return null;
    return { provider: "youtube", kind: "video", id: id, start: start };
  }
  function youtubeEmbedUrl(e) {
    var url = "https://www.youtube-nocookie.com/embed/" + e.id + "?rel=0";
    if (e.start) url += "&start=" + e.start;
    return url;
  }

  /* --- Spotify --- */
  function parseSpotifyUrl(raw) {
    var u = trimUrl(raw);
    var m = /^spotify:([a-z]+):([A-Za-z0-9]+)$/i.exec(u);
    if (m) {
      var kind = m[1].toLowerCase();
      if (SPOTIFY_KINDS.indexOf(kind) === -1) return null;
      if (!SPOTIFY_ID.test(m[2])) return null;
      return { provider: "spotify", kind: kind, id: m[2], start: 0 };
    }
    if (!/^https?:\/\//i.test(u)) return null;
    var parts = splitUrl(u);
    var hostm = /^https?:\/\/([^\/]+)(\/.*)?$/i.exec(parts.base);
    if (!hostm) return null;
    if (hostm[1].toLowerCase().replace(/^www\./, "") !== "open.spotify.com") return null;
    var seg = (hostm[2] || "").split("/").filter(Boolean);
    if (seg.length < 2) return null;
    if (seg[0] === "embed") seg = seg.slice(1);
    if (seg.length < 2) return null;
    var k = seg[0].toLowerCase();
    if (SPOTIFY_KINDS.indexOf(k) === -1) return null;
    if (!SPOTIFY_ID.test(seg[1])) return null;
    return { provider: "spotify", kind: k, id: seg[1], start: 0 };
  }
  function spotifyEmbedUrl(e) {
    return "https://open.spotify.com/embed/" + e.kind + "/" + e.id +
      "?utm_source=generator&theme=0";
  }
  /* Hauteur Spotify : piste / épisode compact (152), album / liste /
     émission / artiste complet (352). */

  /* --- Extraits Spotify (v1.1.0, 8 déc. 2026, Steve) ---
     Un extrait, c'est une CHANSON (piste) Spotify choisie par
     l'utilisateur : lien « Partager → Copier le lien de la chanson »,
     URI spotify:track:…, ou identifiant brut de 22 caractères.
     Seul le type "track" est accepté : un album ou une liste n'est
     pas un extrait de chanson. AUCUNE LIMITE DE LONGUEUR : la durée
     de la piste ne joue aucun rôle (ordre de Steve, 8 déc. 2026).
     Le lecteur embarqué joue l'aperçu de 30 s pour un visiteur sans
     compte Spotify, la piste entière pour un compte connecté. */
  function parseSpotifyExcerpt(raw) {
    var s = parseSpotifyUrl(String(raw == null ? "" : raw).trim());
    if (s && s.provider === "spotify" && s.kind === "track") {
      return { provider: "spotify", kind: "track", id: s.id, start: 0, excerpt: true };
    }
    /* Identifiant brut de piste (22 caractères), collé tel quel. */
    var bare = String(raw == null ? "" : raw).trim();
    if (SPOTIFY_ID.test(bare)) {
      return { provider: "spotify", kind: "track", id: bare, start: 0, excerpt: true };
    }
    return null;
  }
  /* Entrée média d'un extrait : { type: "spotify-excerpt",
     src: "<lien / URI / identifiant>" } — ou un média "spotify"
     de type track marqué excerpt: true. */
  function excerptFromMedia(m) {
    if (!m) return null;
    var type = String(m.type || "").toLowerCase();
    var src = String(m.src || m.url || m.id || "");
    if (!src) return null;
    if (type === "spotify-excerpt") return parseSpotifyExcerpt(src);
    if (type === "spotify" && m.excerpt === true) return parseSpotifyExcerpt(src);
    return null;
  }
  /* Lecteur d'extrait : le même lecteur Spotify compact (152 px),
     précédé d'une étiquette « Extrait Spotify · 30 s » (aperçu pour
     un visiteur sans compte ; piste entière si compte connecté). */
  function excerptHtml(e) {
    if (!e || e.provider !== "spotify" || e.kind !== "track") return "";
    return "<div class='post-embed post-embed-spotify spotify-excerpt'>" +
      "<p class='spotify-excerpt-label'>🎵 Extrait Spotify · Spotify excerpt — 30 s</p>" +
      "<iframe class='post-embed-frame' src='" + esc(spotifyEmbedUrl(e)) +
      "' title='Spotify' width='100%' height='152' frameborder='0' loading='lazy' " +
      "allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture' " +
      "allowfullscreen></iframe></div>";
  }
  /* Premier extrait Spotify d'un post (entrées média), ou null. */
  function excerptForPost(p) {
    var media = (p && Array.isArray(p.media)) ? p.media : [];
    for (var i = 0; i < media.length; i++) {
      var e = excerptFromMedia(media[i]);
      if (e) return e;
    }
    return null;
  }
  function spotifyHeight(e) {
    return (e.kind === "track" || e.kind === "episode") ? 152 : 352;
  }

  function parseEmbedUrl(raw) {
    return parseYouTubeUrl(raw) || parseSpotifyUrl(raw);
  }
  function embedKey(e) {
    return e.provider + ":" + e.kind + ":" + e.id;
  }
  /* Tous les liens embarquables d'un texte, dédupliqués, dans l'ordre,
     plafonnés à 4 par post. */
  function extractEmbeds(text) {
    var found = [];
    var seen = {};
    if (!text) return found;
    var re = /(https?:\/\/[^\s<>"']+|spotify:[a-z]+:[A-Za-z0-9]+)/gi;
    var m;
    while ((m = re.exec(String(text))) !== null) {
      var e = parseEmbedUrl(m[0]);
      if (!e) continue;
      var k = embedKey(e);
      if (seen[k]) continue;
      seen[k] = true;
      found.push(e);
      if (found.length >= MAX_EMBEDS_PER_POST) break;
    }
    return found;
  }
  function embedHtml(e) {
    if (e && e.excerpt) return excerptHtml(e);
    if (e.provider === "youtube") {
      return "<div class='post-embed post-embed-youtube'>" +
        "<iframe class='post-embed-frame' src='" + esc(youtubeEmbedUrl(e)) +
        "' title='YouTube' loading='lazy' referrerpolicy='strict-origin-when-cross-origin' " +
        "allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share' " +
        "allowfullscreen></iframe></div>";
    }
    if (e.provider === "spotify") {
      return "<div class='post-embed post-embed-spotify'>" +
        "<iframe class='post-embed-frame' src='" + esc(spotifyEmbedUrl(e)) +
        "' title='Spotify' width='100%' height='" + spotifyHeight(e) +
        "' frameborder='0' loading='lazy' " +
        "allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture' " +
        "allowfullscreen></iframe></div>";
    }
    return "";
  }
  /* Entrée média d'un post (type "youtube" / "spotify", src = lien ou
     identifiant) -> embed, ou null si invalide. */
  function embedFromMedia(m) {
    if (!m) return null;
    var type = String(m.type || "").toLowerCase();
    var src = String(m.src || m.url || m.videoId || m.id || "");
    if (!src) return null;
    if (type === "youtube") {
      var y = parseEmbedUrl(src);
      if (y && y.provider === "youtube") return y;
      if (YOUTUBE_ID.test(src)) return { provider: "youtube", kind: "video", id: src, start: 0 };
      return null;
    }
    if (type === "spotify") {
      var s = parseEmbedUrl(src);
      if (s && s.provider === "spotify") return s;
      return null;
    }
    if (type === "spotify-excerpt") return excerptFromMedia(m);
    return null;
  }
  /* Tous les embeds d'un post : entrées média + liens dans le texte,
     dédupliqués, plafonnés à 4. */
  function embedsForPost(p) {
    var out = [];
    var seen = {};
    function add(e) {
      if (!e) return;
      var k = embedKey(e);
      if (seen[k]) return;
      seen[k] = true;
      out.push(e);
    }
    var media = (p && Array.isArray(p.media)) ? p.media : [];
    media.forEach(function (m) { add(embedFromMedia(m)); });
    extractEmbeds(p && p.text ? p.text : "").forEach(add);
    return out.slice(0, MAX_EMBEDS_PER_POST);
  }
  function embedsHtmlForPost(p) {
    var list = embedsForPost(p);
    if (!list.length) return "";
    return "<div class='post-embeds'>" +
      list.map(embedHtml).join("") + "</div>";
  }
  /* Texte du post en HTML sûr (v1.2.0, 8 déc. 2026, Steve : TOUS
     les liens postés doivent s'ouvrir — pas seulement YouTube /
     Spotify) : le texte est échappé, et TOUS les liens http(s)
     valides deviennent des liens cliquables. Les liens YouTube /
     Spotify gardent leur lecteur embarqué ; les autres liens portent
     data-external-link (la visionneuse de xchange-link-previews.js
     les ouvre dans XchanGe quand c'est possible) et affichent une
     carte d'aperçu sous le post. Les URI spotify:… restent
     cliquables comme avant. */
  function renderPostText(text) {
    var raw = String(text == null ? "" : text);
    var re = /(https?:\/\/[^\s<>"']+|spotify:[a-z]+:[A-Za-z0-9]+)/gi;
    var html = "";
    var last = 0;
    var m;
    while ((m = re.exec(raw)) !== null) {
      var e = parseEmbedUrl(m[0]);
      var url = trimUrl(m[0]);
      if (!e && !/^https?:\/\//i.test(url)) continue;
      html += esc(raw.slice(last, m.index));
      var extra = e ? "" : " data-external-link";
      html += "<a class='post-link' href='" + esc(url) + "'" + extra +
        " target='_blank' rel='noopener noreferrer'>" + esc(url) + "</a>";
      last = m.index + m[0].length;
    }
    html += esc(raw.slice(last));
    return html;
  }

  var api = {
    version: "1.2.0",
    maxEmbedsPerPost: MAX_EMBEDS_PER_POST,
    parseYouTubeUrl: parseYouTubeUrl,
    parseSpotifyUrl: parseSpotifyUrl,
    parseEmbedUrl: parseEmbedUrl,
    parseSpotifyExcerpt: parseSpotifyExcerpt,
    excerptFromMedia: excerptFromMedia,
    excerptForPost: excerptForPost,
    excerptHtml: excerptHtml,
    extractEmbeds: extractEmbeds,
    embedFromMedia: embedFromMedia,
    embedsForPost: embedsForPost,
    embedsHtmlForPost: embedsHtmlForPost,
    embedHtml: embedHtml,
    renderPostText: renderPostText,
    youtubeEmbedUrl: youtubeEmbedUrl,
    spotifyEmbedUrl: spotifyEmbedUrl
  };
  if (typeof window !== "undefined") window.XchanGeEmbeds = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
