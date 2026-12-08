/* XchanGe — Aperçus de liens dans les posts v1.0.0 (8 déc. 2026, Steve)
   « Je veux que tous les liens postés sur XchanGe puissent ouvrir
   les images et le contenu relié à leurs liens. »
   Chaque lien d'un post (hors YouTube / Spotify, qui ont déjà leur
   lecteur embarqué) affiche une carte d'aperçu sous le texte :
   image, titre, description et domaine du lien. Un clic sur la
   carte ou sur le lien ouvre le contenu DANS XchanGe quand c'est
   possible : une visionneuse intégrée (image en grand, ou page
   dans un cadre) ; les sites qui bloquent l'affichage intégrée
   (la plupart) proposent « Ouvrir dans un nouvel onglet ».
   Fonctionnement (aucun serveur, aucune clé) : les métadonnées
   (titre, description, image) viennent de l'API publique Microlink
   (api.microlink.io, gratuite, sans clé) ; si elle ne répond pas,
   la carte montre le domaine, l'adresse et son favicon (service
   public de favicons Google). Aucune donnée envoyée sauf l'adresse
   du lien, au service d'aperçu. Mise en cache 24 h (mémoire +
   sessionStorage) pour ne pas re-demander le même lien.
   Sécurité : le texte du post reste échappé ; seules des adresses
   http(s) valides deviennent des liens ; les métadonnées reçues
   sont échappées avant affichage ; l'image d'aperçu ne charge que
   depuis l'adresse renvoyée par le service ; le cadre de la
   visionneuse est isolé (sandbox) et ne lance rien tout seul. */
(function () {
  "use strict";

  var MAX_LINKS_PER_POST = 4;
  var FETCH_TIMEOUT_MS = 8000;
  var CACHE_TTL_MS = 24 * 60 * 60 * 1000;
  var CACHE_KEY = "xchange-link-previews-v1";
  var EMBED_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com",
    "music.youtube.com", "youtu.be", "open.spotify.com", "www.open.spotify.com"];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function trimUrl(raw) {
    return String(raw || "").replace(/[)\]}.,;:!?]+$/, "");
  }
  function hostOf(url) {
    var m = /^https?:\/\/([^\/:?#]+)/i.exec(String(url || ""));
    return m ? m[1].toLowerCase().replace(/^www\./, "") : "";
  }
  /* Domaine affiché d'un lien (sans www). */
  function linkDomain(url) {
    return hostOf(url);
  }
  /* YouTube / Spotify : déjà un lecteur embarqué, pas d'aperçu. */
  function isEmbedUrl(url) {
    var h = hostOf(url);
    if (!h) return false;
    if (EMBED_HOSTS.indexOf(h) !== -1) return true;
    return /^https?:\/\/(www\.)?youtu\.be\//i.test(String(url || ""));
  }
  /* Le lien pointe-t-il directement vers une image ? */
  function isImageUrl(url) {
    var u = String(url || "").split("?")[0].split("#")[0];
    return /\.(jpe?g|png|gif|webp|avif|bmp|svg)$/i.test(u);
  }
  /* Tous les liens d'un texte, hors YouTube / Spotify, dédupliqués,
     dans l'ordre, plafonnés à 4 par post. */
  function extractLinks(text) {
    var found = [];
    var seen = {};
    if (!text) return found;
    var re = /https?:\/\/[^\s<>"']+/gi;
    var m;
    while ((m = re.exec(String(text))) !== null) {
      var u = trimUrl(m[0]);
      if (!u || isEmbedUrl(u)) continue;
      if (seen[u]) continue;
      seen[u] = true;
      found.push(u);
      if (found.length >= MAX_LINKS_PER_POST) break;
    }
    return found;
  }
  /* Adresse de l'API publique d'aperçu (Microlink, gratuite, sans clé). */
  function microlinkApiUrl(url) {
    return "https://api.microlink.io/?url=" + encodeURIComponent(url);
  }
  function faviconUrl(domain) {
    return "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(domain) + "&sz=64";
  }
  function cleanText(v, max) {
    var s = String(v == null ? "" : v).replace(/\s+/g, " ").trim();
    return s.length > max ? s.slice(0, max - 1) + "…" : s;
  }
  /* Réponse Microlink -> aperçu { url, domain, title, description, image }. */
  function parseMicrolink(json, url) {
    var d = (json && json.data) || {};
    var image = "";
    if (d.image && typeof d.image === "object" && d.image.url) image = String(d.image.url);
    else if (typeof d.image === "string") image = d.image;
    var title = cleanText(d.title || "", 120);
    return {
      url: String((d.url && /^https?:\/\//i.test(d.url)) ? d.url : url),
      domain: linkDomain(url),
      title: title || linkDomain(url),
      description: cleanText(d.description || "", 200),
      image: /^https?:\/\//i.test(image) ? image : ""
    };
  }
  /* Aperçu de repli, sans métadonnées : domaine + adresse + favicon. */
  function fallbackPreview(url) {
    return { url: url, domain: linkDomain(url), title: linkDomain(url),
      description: "", image: "", favicon: faviconUrl(linkDomain(url)) };
  }
  function cacheKey(url) { return "u:" + url; }

  var memCache = {};
  function cacheGet(url) {
    var k = cacheKey(url);
    var now = Date.now();
    if (memCache[k] && now - memCache[k].at < CACHE_TTL_MS) return memCache[k].preview;
    try {
      var raw = sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        var all = JSON.parse(raw);
        if (all[k] && now - all[k].at < CACHE_TTL_MS) { memCache[k] = all[k]; return all[k].preview; }
      }
    } catch (e) {}
    return null;
  }
  function cachePut(url, preview) {
    var k = cacheKey(url);
    var entry = { at: Date.now(), preview: preview };
    memCache[k] = entry;
    try {
      var all = {};
      try { all = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "{}") || {}; } catch (e) {}
      all[k] = entry;
      sessionStorage.setItem(CACHE_KEY, JSON.stringify(all));
    } catch (e) {}
  }
  /* Va chercher l'aperçu d'un lien (cache d'abord, Microlink ensuite,
     repli sinon). fetchFn injectable pour les tests. */
  function fetchPreview(url, fetchFn) {
    var cached = cacheGet(url);
    if (cached) return Promise.resolve(cached);
    var fetchImpl = fetchFn || (typeof fetch !== "undefined" ? fetch : null);
    if (!fetchImpl) return Promise.resolve(fallbackPreview(url));
    var done = false;
    function finish(p) { if (!done) { done = true; cachePut(url, p); return p; } return p; }
    var timeout = new Promise(function (resolve) {
      setTimeout(function () { resolve(fallbackPreview(url)); }, FETCH_TIMEOUT_MS);
    });
    var req = Promise.resolve()
      .then(function () { return fetchImpl(microlinkApiUrl(url)); })
      .then(function (r) { return r.json(); })
      .then(function (j) { return parseMicrolink(j, url); })
      .catch(function () { return fallbackPreview(url); });
    return Promise.race([req, timeout]).then(finish);
  }
  /* Carte d'aperçu (HTML sûr : tout est échappé). */
  function previewCardHtml(p) {
    if (!p || !p.url) return "";
    var img = "";
    if (p.image) {
      img = "<span class='link-preview-thumb'><img src='" + esc(p.image) + "' alt='' loading='lazy' referrerpolicy='no-referrer'></span>";
    } else if (p.favicon) {
      img = "<span class='link-preview-thumb link-preview-thumb-icon'><img src='" + esc(p.favicon) + "' alt='' loading='lazy' referrerpolicy='no-referrer'></span>";
    }
    var desc = p.description
      ? "<p class='link-preview-desc'>" + esc(p.description) + "</p>" : "";
    return "<article class='link-preview' data-preview-url='" + esc(p.url) + "' tabindex='0' role='button' aria-label='" + esc(p.title) + "'>" +
      img +
      "<span class='link-preview-body'>" +
      "<span class='link-preview-domain'>" + esc(p.domain || linkDomain(p.url)) + "</span>" +
      "<span class='link-preview-title'>" + esc(p.title || p.url) + "</span>" +
      desc +
      "<span class='link-preview-open'>Ouvrir ↗</span>" +
      "</span></article>";
  }
  /* Squelette en attendant les métadonnées : domaine + adresse. */
  function previewSkeletonHtml(url) {
    var fb = fallbackPreview(url);
    return "<article class='link-preview link-preview-loading' data-preview-url='" + esc(url) + "' tabindex='0' role='button' aria-label='" + esc(url) + "'>" +
      "<span class='link-preview-body'>" +
      "<span class='link-preview-domain'>" + esc(fb.domain) + "</span>" +
      "<span class='link-preview-title'>" + esc(url) + "</span>" +
      "<span class='link-preview-open'>Chargement de l'aperçu…</span>" +
      "</span></article>";
  }
  /* Conteneur d'aperçus d'un post (squelettes, remplis ensuite). */
  function previewsHtmlForPost(p) {
    var links = extractLinks(p && p.text ? p.text : "");
    if (!links.length) return "";
    var dataLinks = links.map(function (u) { return esc(u); }).join(" ");
    return "<div class='link-previews' data-link-previews data-links='" + dataLinks + "'>" +
      links.map(previewSkeletonHtml).join("") + "</div>";
  }
  function enhanceContainer(el) {
    if (!el || el.__xchangePreviewsDone) return;
    el.__xchangePreviewsDone = true;
    var links = String(el.getAttribute("data-links") || "").split(" ").filter(Boolean);
    if (!links.length) return;
    links.forEach(function (url) {
      fetchPreview(url).then(function (p) {
        var card = el.querySelector("[data-preview-url='" + url.replace(/'/g, "\\'") + "']");
        if (!card) return;
        var tmp = document.createElement("div");
        tmp.innerHTML = previewCardHtml(p);
        var fresh = tmp.firstChild;
        if (fresh) card.replaceWith(fresh);
      });
    });
  }
  function enhanceAll(root) {
    var base = root || document;
    if (!base || typeof base.querySelectorAll !== "function") return;
    base.querySelectorAll("[data-link-previews]").forEach(enhanceContainer);
  }

  /* --- Visionneuse intégrée : ouvrir le lien sans quitter XchanGe --- */
  var viewerEl = null;
  function t(fr, en) {
    return (typeof document !== "undefined" && document.documentElement.lang === "en") ? en : fr;
  }
  function closeViewer() {
    if (viewerEl) { viewerEl.remove(); viewerEl = null; }
    if (typeof document !== "undefined" && document.body) document.body.style.overflow = "";
  }
  function openLinkViewer(url) {
    if (typeof document === "undefined") return false;
    var u = trimUrl(url);
    if (!/^https?:\/\//i.test(u)) return false;
    closeViewer();
    viewerEl = document.createElement("div");
    viewerEl.className = "link-viewer";
    viewerEl.setAttribute("role", "dialog");
    viewerEl.setAttribute("aria-modal", "true");
    viewerEl.setAttribute("aria-label", t("Lien", "Link"));
    var body = "";
    if (isImageUrl(u)) {
      body = "<img class='link-viewer-img' src='" + esc(u) + "' alt=''>";
    } else {
      body = "<iframe class='link-viewer-frame' src='" + esc(u) + "' title='" + esc(linkDomain(u)) + "' sandbox='allow-scripts allow-same-origin allow-forms' referrerpolicy='no-referrer'></iframe>" +
        "<p class='link-viewer-note'>" + esc(t("Si la page reste vide, ce site bloque l'affichage dans XchanGe — ouvrez-le dans un nouvel onglet.", "If the page stays blank, this site blocks display inside XchanGe — open it in a new tab.")) + "</p>";
    }
    viewerEl.innerHTML =
      "<div class='link-viewer-head'>" +
      "<span class='link-viewer-domain'>" + esc(linkDomain(u)) + "</span>" +
      "<a class='link-viewer-open' href='" + esc(u) + "' target='_blank' rel='noopener noreferrer'>" + esc(t("Ouvrir dans un nouvel onglet ↗", "Open in a new tab ↗")) + "</a>" +
      "<button type='button' class='link-viewer-close' aria-label='" + esc(t("Fermer", "Close")) + "'>×</button>" +
      "</div>" + body;
    viewerEl.querySelector(".link-viewer-close").addEventListener("click", closeViewer);
    viewerEl.addEventListener("click", function (e) { if (e.target === viewerEl) closeViewer(); });
    document.addEventListener("keydown", function onKey(e) {
      if (e.key === "Escape") { closeViewer(); document.removeEventListener("keydown", onKey); }
    });
    document.body.appendChild(viewerEl);
    if (document.body) document.body.style.overflow = "hidden";
    return true;
  }
  function installClickHandler() {
    if (typeof document === "undefined" || document.__xchangeLinkViewer) return;
    document.__xchangeLinkViewer = true;
    document.addEventListener("click", function (e) {
      var el = e.target && e.target.closest ? e.target.closest(".link-preview, a.post-link[data-external-link]") : null;
      if (!el) return;
      var url = el.getAttribute("data-preview-url") || el.getAttribute("href") || "";
      if (!url) return;
      if (openLinkViewer(url)) e.preventDefault();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      var el = e.target && e.target.closest ? e.target.closest(".link-preview") : null;
      if (el) openLinkViewer(el.getAttribute("data-preview-url") || "");
    });
  }

  var api = {
    version: "1.0.0",
    maxLinksPerPost: MAX_LINKS_PER_POST,
    extractLinks: extractLinks,
    linkDomain: linkDomain,
    isImageUrl: isImageUrl,
    isEmbedUrl: isEmbedUrl,
    microlinkApiUrl: microlinkApiUrl,
    faviconUrl: faviconUrl,
    parseMicrolink: parseMicrolink,
    fallbackPreview: fallbackPreview,
    fetchPreview: fetchPreview,
    previewCardHtml: previewCardHtml,
    previewSkeletonHtml: previewSkeletonHtml,
    previewsHtmlForPost: previewsHtmlForPost,
    enhanceContainer: enhanceContainer,
    enhanceAll: enhanceAll,
    openLinkViewer: openLinkViewer,
    closeViewer: closeViewer,
    installClickHandler: installClickHandler
  };
  if (typeof window !== "undefined") {
    window.XchanGeLinkPreviews = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installClickHandler);
      else installClickHandler();
    }
  }
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
