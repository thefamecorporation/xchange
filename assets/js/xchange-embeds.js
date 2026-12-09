/* ==========================================================================
   XchanGe — Lecteurs vidéo YouTube intégrés dans les posts (v1.0.0,
   9 déc. 2026, Steve).
   Quand un post contient un lien YouTube, la vidéo s'affiche DIRECTEMENT
   dans le post (lecteur intégré) et le lien URL brut ne doit PLUS
   apparaître dans le texte du post.
   Branchement : `fame.js` (fil) et `xchange-profile-edit.js` (profils)
   appellent déjà `window.XchanGeEmbeds.renderPostText(texte)` et
   `window.XchanGeEmbeds.embedsHtmlForPost(post)` quand le module est
   présent ; sans lui, les liens restent des liens cliquables (repli
   existant, rien n'est perdu). Ce fichier est le module manquant.
   Sources d'un lecteur, par ordre :
     1. Serveur : `post.videoId` + `post.provider === "youtube"`.
     2. Média du post : entrée `{ type: "youtube", videoId }` ou
        `{ type: "youtube", src: "<url youtube>" }`.
     3. Texte du post : URL YouTube brute (repli côté client, posts
        existants inclus) — l'URL est alors retirée du texte affiché.
   Formats supportés : youtube.com/watch?v=ID, youtu.be/ID,
   youtube.com/shorts/ID, youtube.com/embed/ID (et youtube-nocookie.com),
   avec paramètres (t=, start=, list=).
   Sécurité : seuls les domaines officiels sont acceptés (youtube.com,
   www.youtube.com, youtu.be, youtube-nocookie.com,
   www.youtube-nocookie.com) ; le videoId doit faire exactement 11
   caractères ([A-Za-z0-9_-]{11}) ; tout le reste du texte est échappé
   (jamais de innerHTML avec du contenu non fiable — l'iframe n'est
   construite qu'à partir d'un ID validé). Aucun autoplay : la vidéo ne
   démarre que si l'utilisateur appuie sur lecture. Intégration via
   youtube-nocookie.com (confidentialité).
   Exposé via `window.XchanGeEmbeds` (+ `module.exports` pour les tests).
   ========================================================================== */
(function () {
  "use strict";

  var VERSION = "1.0.0";
  var VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
  var PLAYLIST_ID_RE = /^[A-Za-z0-9_-]{6,}$/;
  var ALLOWED_HOSTS = {
    "youtube.com": true,
    "www.youtube.com": true,
    "youtu.be": true,
    "youtube-nocookie.com": true,
    "www.youtube-nocookie.com": true
  };
  var URL_CANDIDATE_RE = /https?:\/\/[^\s<>"']+/g;
  var TRAILING_PUNCT_RE = /[.,;:!?)\]}'"]+$/;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function isValidVideoId(id) {
    return typeof id === "string" && VIDEO_ID_RE.test(id);
  }
  function isValidPlaylistId(id) {
    return typeof id === "string" && PLAYLIST_ID_RE.test(id);
  }

  /* "90" / "90s" / "1m30s" / "1h2m3s" -> secondes (entier >= 0), sinon null. */
  function parseTimeParam(v) {
    var s = String(v == null ? "" : v).trim();
    if (!s) return null;
    var m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(s);
    if (!m || (m[1] === undefined && m[2] === undefined && m[3] === undefined)) return null;
    var total = (m[1] ? parseInt(m[1], 10) * 3600 : 0) +
      (m[2] ? parseInt(m[2], 10) * 60 : 0) +
      (m[3] ? parseInt(m[3], 10) : 0);
    return total >= 0 ? total : null;
  }
  function parseStartParam(v) {
    if (v == null || v === "") return null;
    var n = parseInt(String(v), 10);
    if (!isNaN(n) && String(n) === String(v).trim()) return n >= 0 ? n : null;
    return parseTimeParam(v);
  }

  /* Découpe une URL candidate : enlève la ponctuation finale qui fait
     partie de la phrase, pas du lien ("...youtu.be/ID." / "(...ID)"). */
  function cleanCandidate(raw) {
    return String(raw || "").replace(TRAILING_PUNCT_RE, "");
  }

  /* Analyse une URL YouTube. Retourne { id, start, list } ou null.
     `start` : secondes (t= / start=) ; `list` : id de playlist (list=). */
  function parseYouTubeUrl(raw) {
    var cleaned = cleanCandidate(raw);
    if (!cleaned) return null;
    var u = null;
    try {
      if (typeof URL !== "undefined") u = new URL(cleaned);
    } catch (e) { u = null; }
    if (!u) {
      /* Repli sans URL (très vieux navigateur) : analyse par regex. */
      var m = /^https?:\/\/([^\/?#]+)(\/[^?#]*)?(?:\?([^#]*))?/.exec(cleaned);
      if (!m) return null;
      u = {
        hostname: m[1] || "",
        pathname: m[2] || "/",
        searchParams: { get: function (k) {
          var q = m[3] || "";
          var mm = new RegExp("(?:^|&)" + k + "=([^&]*)").exec(q);
          return mm ? decodeURIComponent(mm[1].replace(/\+/g, " ")) : null;
        } }
      };
    }
    var host = String(u.hostname || "").toLowerCase();
    if (!ALLOWED_HOSTS[host]) return null;
    var path = String(u.pathname || "");
    var seg = path.split("/").filter(function (s) { return s !== ""; });
    var id = null;
    var start = parseStartParam(u.searchParams.get("t") || u.searchParams.get("start"));
    var list = u.searchParams.get("list");
    if (host === "youtu.be") {
      id = seg[0] || null;
    } else if (seg[0] === "watch") {
      id = u.searchParams.get("v");
    } else if (seg[0] === "shorts" || seg[0] === "embed" || seg[0] === "live") {
      id = seg[1] || null;
    } else {
      return null;
    }
    if (!isValidVideoId(id)) return null;
    if (start !== null && (isNaN(start) || start < 0)) start = null;
    if (!isValidPlaylistId(list)) list = null;
    return { id: id, start: start, list: list };
  }

  /* Toutes les vidéos YouTube trouvées dans un texte, dans l'ordre
     d'apparition : [{ id, start, list, url }]. */
  function extractYouTubeLinks(text) {
    var out = [];
    var seen = {};
    String(text == null ? "" : text).replace(URL_CANDIDATE_RE, function (raw) {
      var parsed = parseYouTubeUrl(raw);
      if (parsed && !seen[parsed.id]) {
        seen[parsed.id] = true;
        out.push({ id: parsed.id, start: parsed.start, list: parsed.list, url: cleanCandidate(raw) });
      }
      return raw;
    });
    return out;
  }
  function extractYouTubeId(text) {
    var links = extractYouTubeLinks(text);
    return links.length ? links[0].id : null;
  }

  /* URL d'intégration (youtube-nocookie, sans autoplay). */
  function embedUrl(id, opts) {
    var q = [];
    if (opts && opts.start !== null && opts.start !== undefined && opts.start > 0) q.push("start=" + opts.start);
    if (opts && opts.list) q.push("list=" + encodeURIComponent(opts.list));
    return "https://www.youtube-nocookie.com/embed/" + id + (q.length ? "?" + q.join("&") : "");
  }
  function embedHtml(id, opts) {
    if (!isValidVideoId(id)) return "";
    var src = embedUrl(id, opts || {});
    return '<div class="post-youtube-embed" style="position:relative;width:100%;max-width:640px;aspect-ratio:16/9;margin:8px 0">' +
      '<iframe class="post-youtube-frame" src="' + esc(src) + '" title="Vidéo YouTube" loading="lazy" ' +
      'style="position:absolute;inset:0;width:100%;height:100%;border:0" ' +
      'allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
      'allowfullscreen></iframe></div>';
  }

  /* Texte du post, prêt à afficher : le texte est échappé, chaque URL
     YouTube est RETIRÉE du texte et remplacée par son lecteur intégré
     (placé après le texte). Sans lien YouTube : texte échappé seul. */
  function renderPostText(text) {
    var raw = String(text == null ? "" : text);
    var links = extractYouTubeLinks(raw);
    if (!links.length) return esc(raw);
    var display = raw;
    links.forEach(function (l) {
      /* Retire TOUTES les occurrences de l'URL (même vidéo collée 2 fois). */
      display = display.split(l.url).join("");
    });
    /* Nettoie les espaces / ponctuation laissés par le retrait
       ("Regarde ." -> "Regarde."). */
    display = display.replace(/[ \t]{2,}/g, " ").replace(/\s+([.,;:!?])/g, "$1").replace(/\n{3,}/g, "\n\n").trim();
    var embeds = links.map(function (l) { return embedHtml(l.id, l); }).join("");
    return esc(display) + embeds;
  }

  /* Lecteurs pour un post complet : videoId serveur (provider youtube)
     + entrées média de type youtube (videoId ou src). Les vidéos déjà
     présentes dans le texte du post sont ignorées ici (rendues par
     renderPostText) pour ne jamais afficher deux fois la même vidéo. */
  function embedsHtmlForPost(post) {
    var p = post || {};
    var ids = [];
    var seen = {};
    function add(id, start, list) {
      if (isValidVideoId(id) && !seen[id]) {
        seen[id] = true;
        ids.push({ id: id, start: start || null, list: list || null });
      }
    }
    var inText = {};
    extractYouTubeLinks(p.text).forEach(function (l) { inText[l.id] = true; });
    if (String(p.provider || "").toLowerCase() === "youtube") add(p.videoId);
    var media = Array.isArray(p.media) ? p.media : [];
    media.forEach(function (m) {
      if (!m) return;
      var ty = String(m.type || "").toLowerCase();
      if (ty === "youtube") {
        if (m.videoId) add(m.videoId);
        else if (m.src) { var parsed = parseYouTubeUrl(m.src); if (parsed) add(parsed.id, parsed.start, parsed.list); }
      } else if (m.src) {
        /* Média sans type youtube mais dont la source EST une URL
           YouTube (donnée existante) : même traitement. */
        var parsed2 = parseYouTubeUrl(m.src);
        if (parsed2) add(parsed2.id, parsed2.start, parsed2.list);
      }
    });
    return ids.filter(function (e) { return !inText[e.id]; })
      .map(function (e) { return embedHtml(e.id, e); }).join("");
  }

  var api = {
    VERSION: VERSION,
    isValidVideoId: isValidVideoId,
    parseTimeParam: parseTimeParam,
    parseYouTubeUrl: parseYouTubeUrl,
    extractYouTubeId: extractYouTubeId,
    extractYouTubeLinks: extractYouTubeLinks,
    embedUrl: embedUrl,
    embedHtml: embedHtml,
    renderPostText: renderPostText,
    embedsHtmlForPost: embedsHtmlForPost
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.XchanGeEmbeds = api;
})();
