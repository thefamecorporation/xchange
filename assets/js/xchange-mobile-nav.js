/* ==========================================================================
   XchanGe — Navigation mobile v1.1.3 (8 déc. 2026)
   v1.1.3 : ordre de la barre — Fil, Profil, Stories, Menu — en texte
   seul, sans icônes (Steve). Le Fil est le premier onglet (l'appli
   ouvre sur le fil), Profil deuxième, Stories troisième, Menu dernier.
   v1.1.2 : l'onglet Tarifs est remplacé par un onglet Stories dans
   la barre du bas — Tarifs reste accessible via le bouton Menu ; plus
   de suivi de la section tarifs-badges (l'onglet n'existe plus).
   v1.1.1 : la page Accueil n'existe plus (l'appli ouvre sur le fil) —
   la petite maison est remplacée par une icône Profil (profils.html).
   Barre d'onglets en bas + feuille menu. Aucune dépendance, aucun
   appel réseau, aucune donnée envoyée. Fonctionne avec ou sans
   fame.js (la bascule FR/EN de fame.js traduit les libellés via
   data-fr / data-en, comme pour le reste du site).
   v1.1.0 : chaque section du menu est une page pleine — la feuille se
   ferme sur n'importe quel lien, et l'onglet actif vient de
   body[data-page] (la page courante), pas du défilement.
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
    // Un lien du menu ferme la feuille (pages pleines : la navigation
    // recharge la page, la feuille ne doit pas rester ouverte).
    sheet.querySelectorAll("a[href]").forEach(function (a) {
      a.addEventListener("click", close);
    });

    // Onglet actif : la page courante (body[data-page]), puis le clic.
    var tabs = document.querySelectorAll(".mobile-tabbar a[data-tab]");
    function setActive(key) {
      tabs.forEach(function (t) {
        t.classList.toggle("active", t.getAttribute("data-tab") === key);
      });
    }
    var pageKey = document.body ? document.body.getAttribute("data-page") : null;
    if (pageKey) setActive(pageKey);
    tabs.forEach(function (t) {
      t.addEventListener("click", function () { setActive(t.getAttribute("data-tab")); });
    });
    if ("IntersectionObserver" in window) {
      var sections = ["fil", "profils"]
        .map(function (id) { return document.getElementById(id); })
        .filter(function (el) { return !!el; });
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      }, { rootMargin: "-40% 0px -55% 0px" });
      sections.forEach(function (s) { observer.observe(s); });
    }
  });
})();
