/* XchanGe — Traduction automatique FR / EN (v1.0.0)
   Règle de Steve : tout est traduit automatiquement en français et en anglais,
   mais les posts originaux sont TOUJOURS affichés. La traduction s'affiche en
   option, sous l'original, sans jamais le remplacer.
   - Interface et descriptions : traductions FR/EN fournies dans le code
     (attributs data-fr / data-en) — aucune donnée inventée.
   - Posts des utilisateurs : bouton « Traduire » par post. La traduction est
     demandée à un service LibreTranslate public (gratuit, sans clé) ; si le
     service est indisponible, un message l'indique et l'original reste affiché.
   - Aucun post n'est envoyé à un serveur de The Fame Corporation.
   - Traductions mises en cache (mémoire + localStorage) pour ne pas
     re-traduire le même texte. */
(function () {
  "use strict";

  var ENDPOINTS = [
    "https://libretranslate.de/translate",
    "https://translate.terraprint.co/translate",
    "https://lt.vern.cc/translate"
  ];
  var CACHE_KEY = "xchange-translations-v1";
  var CACHE_LIMIT = 200;
  var memoryCache = {};

  function loadCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (raw) memoryCache = JSON.parse(raw) || {};
    } catch (e) { memoryCache = {}; }
  }
  function saveCache() {
    try {
      var keys = Object.keys(memoryCache);
      if (keys.length > CACHE_LIMIT) {
        keys.slice(0, keys.length - CACHE_LIMIT).forEach(function (k) { delete memoryCache[k]; });
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(memoryCache));
    } catch (e) { /* stockage indisponible : on ignore */ }
  }
  loadCache();

  function cacheKey(text, target) { return target + "|" + text; }

  /* Traduit un texte vers la langue cible ("fr" ou "en").
     Détection automatique de la langue source. Retourne une promesse qui
     résout avec le texte traduit, ou rejette si aucun service ne répond. */
  function translate(text, target) {
    if (!text || !text.trim()) return Promise.resolve(text);
    target = target === "fr" ? "fr" : "en";
    var key = cacheKey(text, target);
    if (memoryCache[key]) return Promise.resolve(memoryCache[key]);
    if (typeof fetch === "undefined") return Promise.reject(new Error("fetch indisponible"));
    var tried = 0;
    function tryNext() {
      if (tried >= ENDPOINTS.length) return Promise.reject(new Error("aucun service de traduction joignable"));
      var url = ENDPOINTS[tried++];
      var controller = null;
      var timer = null;
      var signal = undefined;
      if (typeof AbortController !== "undefined") {
        controller = new AbortController();
        signal = controller.signal;
        timer = setTimeout(function () { controller.abort(); }, 10000);
      }
      return fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: text, source: "auto", target: target, format: "text" }),
        signal: signal
      }).then(function (resp) {
        if (timer) clearTimeout(timer);
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        return resp.json();
      }).then(function (data) {
        if (!data || typeof data.translatedText !== "string" || !data.translatedText) {
          throw new Error("réponse de traduction vide");
        }
        memoryCache[key] = data.translatedText;
        saveCache();
        return data.translatedText;
      }).catch(function (err) {
        if (timer) clearTimeout(timer);
        return tryNext();
      });
    }
    return tryNext();
  }

  /* Langue cible de traduction d'un post : l'autre langue que celle de
     l'interface actuelle. */
  function targetLang() {
    return (typeof document !== "undefined" && document.documentElement.lang === "en") ? "fr" : "en";
  }

  var api = {
    version: "1.0.0",
    endpoints: ENDPOINTS.slice(),
    translate: translate,
    targetLang: targetLang,
    /* Vrai si une traduction de ce texte vers cette langue est déjà en cache. */
    cached: function (text, target) { return !!memoryCache[cacheKey(text, target === "fr" ? "fr" : "en")]; }
  };
  if (typeof window !== "undefined") window.XchanGeAutoTranslate = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
