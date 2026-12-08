/* XchanGe — Âges du fil v1.0.0 (8 déc. 2026, Steve).
 *
 * Nouvelle section du menu : chaque utilisateur choisit les
 * catégories d'âge (18+, 16+, 13+, 8+, Tous âges) qu'il veut voir
 * dans son fil d'actualités. Le choix est enregistré localement
 * sous la clé « xchange-feed-age-filter-v1 » (ce navigateur
 * seulement — local tant que le serveur ne le synchronise pas) et
 * lu par l'algorithme du fil (viewer.ageRatings) et par fame.js /
 * xchange-stories.js. Sans choix enregistré : toutes les catégories,
 * sous réserve de l'âge du lecteur. Le choix ne fait que
 * RESTREINDRE : il ne peut jamais montrer un post au-dessus de
 * l'âge du lecteur (le garde-fou d'âge de l'algorithme reste
 * appliqué avant la préférence). Au moins une catégorie doit rester
 * cochée ; « Réinitialiser » efface la préférence (tout coché).
 *
 * Aucune donnée personnelle nouvelle : l'âge du lecteur est calculé
 * depuis sa date de naissance déjà au profil, pour afficher quelles
 * catégories son âge bloque. */
(function () {
  "use strict";

  var KEY = "xchange-feed-age-filter-v1";
  var ORDER = ["all", "8+", "13+", "16+", "18+"];
  var MIN_AGE = { "all": 0, "8+": 8, "13+": 13, "16+": 16, "18+": 18 };
  var DESCS = {
    "all": { fr: "Convient à tous, sans restriction d'âge.", en: "Suitable for everyone, no age restriction." },
    "8+": { fr: "Contenu adapté aux enfants de 8 ans et plus.", en: "Content suitable for children 8 and up." },
    "13+": { fr: "Contenu adapté aux adolescents de 13 ans et plus.", en: "Content suitable for teens 13 and up." },
    "16+": { fr: "Contenu adapté aux jeunes de 16 ans et plus.", en: "Content suitable for ages 16 and up." },
    "18+": { fr: "Contenu réservé aux adultes de 18 ans et plus.", en: "Content for adults 18 and up only." }
  };

  function langEn() {
    return (typeof document !== "undefined" && document.documentElement &&
      document.documentElement.lang === "en");
  }
  function t(fr, en) { return langEn() ? en : fr; }
  function esc(s) { return String(s == null ? "" : s); }
  function algo() {
    return (typeof window !== "undefined" && window.XchanGeFeedAlgorithm) || null;
  }
  function label(k) {
    var a = algo();
    if (a && typeof a.ageRatingLabel === "function") {
      try { return a.ageRatingLabel(k, langEn()); } catch (e) {}
    }
    if (String(k) === "all") return t("Tous âges", "All ages");
    return String(k);
  }
  function normalize(list) {
    var a = algo();
    if (a && typeof a.normalizeAgeRatings === "function") {
      try { return a.normalizeAgeRatings(list); } catch (e) {}
    }
    if (!list) return [];
    var arr = Array.isArray(list) ? list : String(list).split(",");
    var out = [];
    arr.forEach(function (raw) {
      var k = String(raw).trim();
      if (ORDER.indexOf(k) !== -1 && out.indexOf(k) === -1) out.push(k);
    });
    return out;
  }

  /* Préférence enregistrée, ou null si aucune (tout autorisé). */
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return null;
      return normalize(arr);
    } catch (e) { return null; }
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(normalize(list))); return true; }
    catch (e) { return false; }
  }
  function reset() {
    try { localStorage.removeItem(KEY); return true; } catch (e) { return false; }
  }
  /* Sélection courante : la préférence enregistrée, ou les 5
     catégories quand aucune préférence n'est enregistrée. */
  function current() {
    var stored = load();
    return stored === null ? ORDER.slice() : stored;
  }
  /* Âge du lecteur (années révolues) depuis SA propre date de
     naissance, ou null si inconnue. */
  function viewerAge(nowMs) {
    var bd = "";
    try {
      var raw = localStorage.getItem("xchange-my-profile-v1");
      if (raw) { var p = JSON.parse(raw); bd = (p && p.birthdate) ? String(p.birthdate) : ""; }
    } catch (e) { bd = ""; }
    if (!bd) return null;
    var a = algo();
    if (a && typeof a.viewerAge === "function") {
      try { return a.viewerAge({ birthdate: bd }, nowMs || Date.now()); } catch (e) {}
    }
    var ms = Date.parse(bd);
    if (!ms) return null;
    var now = new Date(nowMs || Date.now());
    var born = new Date(ms);
    var years = now.getUTCFullYear() - born.getUTCFullYear();
    if (now.getUTCMonth() < born.getUTCMonth() ||
        (now.getUTCMonth() === born.getUTCMonth() && now.getUTCDate() < born.getUTCDate())) years--;
    return (years >= 0 && years <= 150) ? years : null;
  }

  function checkedBoxes() {
    var list = document.getElementById("age-filter-list");
    if (!list) return [];
    var out = [];
    var inputs = list.querySelectorAll ? list.querySelectorAll("input") : [];
    for (var i = 0; i < inputs.length; i++) {
      if (inputs[i].checked) out.push(inputs[i].value);
    }
    return normalize(out);
  }
  function setStatus(msg) {
    var el = document.getElementById("age-filter-status");
    if (el) el.textContent = msg || "";
  }
  function updateSummary() {
    var sel = current();
    var el = document.getElementById("age-filter-summary");
    if (el) {
      if (sel.length === ORDER.length) {
        el.textContent = t("Votre fil affiche toutes les catégories d'âge.",
          "Your feed shows all age categories.");
      } else {
        el.textContent = t("Votre fil affiche : ", "Your feed shows: ") +
          sel.map(label).join(", ") + ".";
      }
    }
    /* Catégories bloquées par l'âge du lecteur, même si cochées. */
    var blockedEl = document.getElementById("age-filter-blocked");
    if (blockedEl) {
      var age = viewerAge();
      if (age === null) {
        blockedEl.hidden = true;
        blockedEl.textContent = "";
      } else {
        var blocked = ORDER.filter(function (k) { return MIN_AGE[k] > age; });
        if (!blocked.length) {
          blockedEl.hidden = true;
          blockedEl.textContent = "";
        } else {
          blockedEl.hidden = false;
          blockedEl.textContent = t("Avec votre âge (" + age + " ans), les catégories " +
            blocked.map(label).join(" et ") +
            " ne s'afficheront jamais dans votre fil, même cochées.",
            "At your age (" + age + "), the " + blocked.map(label).join(" and ") +
            " categories will never show in your feed, even if checked.");
        }
      }
    }
  }

  function render() {
    var list = document.getElementById("age-filter-list");
    if (!list) return;
    var sel = current();
    var en = langEn();
    list.innerHTML = "";
    ORDER.forEach(function (k) {
      var row = document.createElement("label");
      row.className = "age-filter-row";
      var input = document.createElement("input");
      input.type = "checkbox";
      input.value = k;
      input.checked = sel.indexOf(k) !== -1;
      input.setAttribute("aria-label", label(k));
      var wrap = document.createElement("span");
      var name = document.createElement("span");
      name.className = "age-filter-label";
      name.textContent = label(k);
      var desc = document.createElement("span");
      desc.className = "age-filter-desc";
      desc.textContent = DESCS[k][en ? "en" : "fr"];
      wrap.appendChild(name);
      wrap.appendChild(desc);
      row.appendChild(input);
      row.appendChild(wrap);
      input.addEventListener("change", function () {
        /* Au moins une catégorie cochée : on ne peut pas tout
           décocher — sinon le fil serait vide sans raison. */
        var now = checkedBoxes();
        if (!now.length) {
          input.checked = true;
          setStatus(t("Choisissez au moins une catégorie d'âge.",
            "Choose at least one age category."));
          return;
        }
        save(now);
        setStatus(t("Préférences enregistrées.", "Preferences saved."));
        updateSummary();
      });
      list.appendChild(row);
    });
    updateSummary();
  }

  function init() {
    if (typeof document === "undefined") return;
    if (!document.getElementById("age-filter-list")) return;
    render();
    var allBtn = document.getElementById("age-filter-all");
    if (allBtn) allBtn.addEventListener("click", function () {
      save(ORDER.slice());
      render();
      setStatus(t("Préférences enregistrées.", "Preferences saved."));
    });
    var resetBtn = document.getElementById("age-filter-reset");
    if (resetBtn) resetBtn.addEventListener("click", function () {
      reset();
      render();
      setStatus(t("Préférences réinitialisées : toutes les catégories s'affichent.",
        "Preferences reset: all categories are shown."));
    });
  }

  var api = {
    VERSION: "1.0.0",
    KEY: KEY,
    ORDER: ORDER,
    load: load,
    save: save,
    reset: reset,
    current: current,
    viewerAge: viewerAge,
    render: render,
    init: init
  };
  if (typeof window !== "undefined") window.XchanGeAgeFilter = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init);
    } else {
      init();
    }
  }
})();
