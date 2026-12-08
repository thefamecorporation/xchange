/* ==========================================================================
   XchanGe — Navigation mobile v1.0.0 (8 déc. 2026)
   Barre d'onglets en bas + feuille menu. Aucune dépendance, aucun
   appel réseau, aucune donnée envoyée. Fonctionne avec ou sans
   fame.js (la bascule FR/EN de fame.js traduit les libellés via
   data-fr / data-en, comme pour le reste du site).
   ========================================================================== */
(function () {
  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    var sheet = document.querySelector("[data-mobile-sheet]");
    var backdrop = document.querySelector("[data-sheet-backdrop]");
    var menuBtn = document.querySelector("[data-tab-menu]");
    var closeBtn = document.querySelector("[data-sheet-close]");
    if (!sheet || !menuBtn) return;

    function open() {
      sheet.classList.add("open");
      if (backdrop) { backdrop.hidden = false; backdrop.classList.add("open"); }
      menuBtn.setAttribute("aria-expanded", "true");
      menuBtn.classList.add("active");
      document.body.style.overflow = "hidden";
    }
    function close() {
      sheet.classList.remove("open");
      if (backdrop) { backdrop.classList.remove("open"); backdrop.hidden = true; }
      menuBtn.setAttribute("aria-expanded", "false");
      menuBtn.classList.remove("active");
      document.body.style.overflow = "";
    }

    menuBtn.addEventListener("click", function () {
      if (sheet.classList.contains("open")) close(); else open();
    });
    if (closeBtn) closeBtn.addEventListener("click", close);
    if (backdrop) backdrop.addEventListener("click", close);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });
    // Un lien du menu ferme la feuille.
    sheet.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", close);
    });

    // Onglet actif : clic + section visible à l'écran.
    var tabs = document.querySelectorAll(".mobile-tabbar a[data-tab]");
    function setActive(key) {
      tabs.forEach(function (t) {
        t.classList.toggle("active", t.getAttribute("data-tab") === key);
      });
    }
    tabs.forEach(function (t) {
      t.addEventListener("click", function () { setActive(t.getAttribute("data-tab")); });
    });
    if ("IntersectionObserver" in window) {
      var sections = ["accueil", "fil", "profils", "tarifs-badges"]
        .map(function (id) { return document.getElementById(id); })
        .filter(function (el) { return !!el; });
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var id = entry.target.id;
            setActive(id === "tarifs-badges" ? "tarifs" : id);
          }
        });
      }, { rootMargin: "-40% 0px -55% 0px" });
      sections.forEach(function (s) { observer.observe(s); });
    }
  });
})();
