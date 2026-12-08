/* --- XchanGe — Photos de profil officielles des 16 produits (v1.0.0, 8 déc. 2026) ---
   Ordre de Steve (7 déc. 2026) : chaque photo de profil des 16 produits de
   The Fame Corporation est son logo officiel ou sa photo de profil
   officielle. Aucune photo inventée : une entrée sans photo officielle
   resterait sans image (la case reste vide, jamais remplie par un faux
   logo). Ici les 16 ont une source officielle vérifiée.

   Sources :
   - Logos des 9 sites (The Fame Corporation, Fame Software, Relay, OMEGA AI,
     MarketPulse, Business Ultimum, Bunkers OS, WB1, R3R Production) : « Logo
     officiel » affichés sur https://thefamecorporation.github.io/thefamecorporation/
     et https://thefamecorporation.github.io/famesoftware/ — fichiers
     thefamecorporation/thefamecorporation, dossier assets/logos/.
   - XchanGe : logo officiel fourni par Steve (X en flèches croisées
     rouge/blanc sur noir) — fichier local assets/img/xchange-logo.webp.
   - Steve Fame : photo de profil déjà sur XchanGe
     (assets/img/stevefame-profile.jpg, selfie fourni par Steve le 7 déc. 2026).
   - Les 5 artistes : photos de profil officielles de leurs portails,
     déjà utilisées sur le portail R3R Production
     (r3rproduction.github.io/<artiste>/assets/<photo>.jpg).
   Les images distantes sont liées (hotlink) vers leurs sites officiels,
   comme le portail R3R Production le fait déjà : l'API GitHub refuse les
   binaires, et la source reste le site officiel du produit. */
(function () {
  "use strict";

  var LOGOS_BASE = "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/";
  var R3R_BASE = "https://r3rproduction.github.io/";

  /* Les 16 produits, dans l'ordre de STEVE_PRODUCTS (badges.js). */
  var PRODUCT_PROFILES = [
    { handle: "thefamecorporation", name: "The Fame Corporation",
      photo: LOGOS_BASE + "the-fame-corporation.jpg",
      url: "https://thefamecorporation.github.io/thefamecorporation/",
      source: "Logo officiel The Fame Corporation (thefamecorporation.github.io/thefamecorporation/, assets/logos/the-fame-corporation.jpg)" },
    { handle: "famesoftware", name: "Fame Software",
      photo: LOGOS_BASE + "fame-software.png",
      url: "https://thefamecorporation.github.io/famesoftware/",
      source: "Logo officiel Fame Software (thefamecorporation.github.io/thefamecorporation/, assets/logos/fame-software.png)" },
    { handle: "relay", name: "Relay",
      photo: LOGOS_BASE + "relay-hd-1080.png",
      url: "https://thefamecorporation.github.io/relay/",
      source: "Logo officiel Relay (thefamecorporation.github.io/famesoftware/, assets/logos/relay-hd-1080.png)" },
    { handle: "omegaai", name: "OMEGA AI",
      photo: LOGOS_BASE + "omega-ai-hd-1080.png",
      url: "https://thefamecorporation.github.io/omega-ai/",
      source: "Logo officiel OMEGA AI (thefamecorporation.github.io/famesoftware/, assets/logos/omega-ai-hd-1080.png)" },
    { handle: "marketpulse", name: "MarketPulse",
      photo: LOGOS_BASE + "marketpulse-hd-1080.png",
      url: "https://thefamecorporation.github.io/marketpulse/",
      source: "Logo officiel MarketPulse (thefamecorporation.github.io/famesoftware/, assets/logos/marketpulse-hd-1080.png)" },
    { handle: "businessultimum", name: "Business Ultimum",
      photo: LOGOS_BASE + "business-ultimum-hd-1080.png",
      url: "https://thefamecorporation.github.io/business-ultimum/",
      source: "Logo officiel Business Ultimum (thefamecorporation.github.io/famesoftware/, assets/logos/business-ultimum-hd-1080.png)" },
    { handle: "bunkersoszeta", name: "Bunkers OS Zeta",
      photo: LOGOS_BASE + "bunkers-os.jpg",
      url: "https://thefamecorporation.github.io/bunkers-os-zeta/",
      source: "Logo officiel Bunkers OS (thefamecorporation.github.io/famesoftware/, assets/logos/bunkers-os.jpg)" },
    { handle: "wb1", name: "WB1",
      photo: LOGOS_BASE + "wb1.jpg",
      url: "https://thefamecorporation.github.io/wb1/",
      source: "Logo officiel WB1 (thefamecorporation.github.io/famesoftware/, assets/logos/wb1.jpg)" },
    { handle: "xchange", name: "XchanGe",
      photo: "assets/img/xchange-logo.webp",
      url: "https://thefamecorporation.github.io/xchange/",
      source: "Logo officiel XchanGe fourni par Steve (X en flèches croisées rouge/blanc sur noir, fichier local assets/img/xchange-logo.webp)" },
    { handle: "r3rproduction", name: "R3R Production",
      photo: LOGOS_BASE + "r3r-production.jpg",
      url: "https://thefamecorporation.github.io/r3rproduction/",
      source: "Logo officiel R3R Production (thefamecorporation.github.io/thefamecorporation/, assets/logos/r3r-production.jpg)" },
    { handle: "stevefame", name: "Steve Fame",
      photo: "assets/img/stevefame-profile.jpg",
      url: "https://r3rproduction.github.io/stevefame/",
      source: "Photo de profil officielle de Steve Fame sur XchanGe (selfie fourni par Steve le 7 déc. 2026, assets/img/stevefame-profile.jpg)" },
    { handle: "famestyle", name: "Fame Style",
      photo: R3R_BASE + "famestyle/assets/fame-style-photo.jpg",
      url: "https://r3rproduction.github.io/famestyle/",
      source: "Photo de profil officielle Fame Style (r3rproduction.github.io/famestyle/assets/fame-style-photo.jpg, aussi sur le portail R3R Production)" },
    { handle: "chikas", name: "Chikas",
      photo: R3R_BASE + "chikas/assets/chikas-photo.jpg",
      url: "https://r3rproduction.github.io/chikas/",
      source: "Photo de profil officielle Chikas (r3rproduction.github.io/chikas/assets/chikas-photo.jpg, aussi sur le portail R3R Production)" },
    { handle: "elpadredelacornus", name: "El-Padré de la Cornus",
      photo: R3R_BASE + "elpadredelacornus/assets/el-padre-photo.jpg",
      url: "https://r3rproduction.github.io/elpadredelacornus/",
      source: "Photo de profil officielle El-Padré de la Cornus (r3rproduction.github.io/elpadredelacornus/assets/el-padre-photo.jpg, aussi sur le portail R3R Production)" },
    { handle: "kingcognacbear", name: "King Cognac Bear",
      photo: R3R_BASE + "kingcognacbear/assets/king-cognac-bear-photo.jpg",
      url: "https://r3rproduction.github.io/kingcognacbear/",
      source: "Photo de profil officielle King Cognac Bear (r3rproduction.github.io/kingcognacbear/assets/king-cognac-bear-photo.jpg, aussi sur le portail R3R Production)" },
    { handle: "ftn", name: "F.T.N.",
      photo: R3R_BASE + "ftn/assets/ftn-photo.jpg",
      url: "https://r3rproduction.github.io/ftn/",
      source: "Photo de profil officielle F.T.N. (r3rproduction.github.io/ftn/assets/ftn-photo.jpg, aussi sur le portail R3R Production)" }
  ];

  function getProfile(handle) {
    if (!handle) return null;
    var norm = String(handle).replace(/^@/, "").toLowerCase();
    for (var i = 0; i < PRODUCT_PROFILES.length; i++) {
      if (PRODUCT_PROFILES[i].handle === norm) return PRODUCT_PROFILES[i];
    }
    return null;
  }

  function getPhoto(handle) {
    var p = getProfile(handle);
    return p ? p.photo : null;
  }

  /* Affiche les 16 cartes avec photo dans #profils-produits (index.html).
     Sans photo officielle : la carte s'affiche sans image, jamais avec un
     faux logo (règle de Steve : section vide, pas de remplissage). */
  function renderProductProfiles() {
    if (typeof document === "undefined") return;
    var wrap = document.querySelector("#profils-produits .product-profiles");
    if (!wrap || wrap.querySelector(".product-profile-card")) return;
    PRODUCT_PROFILES.forEach(function (p) {
      var card = document.createElement("article");
      card.className = "product-profile-card card";
      if (p.photo) {
        var img = document.createElement("img");
        img.className = "product-profile-photo";
        img.src = p.photo;
        img.alt = "Photo de profil de " + p.name + " (@" + p.handle + ")";
        img.width = 96;
        img.height = 96;
        img.loading = "lazy";
        /* Image absente ou bloquée : on la retire, la carte reste sans
           photo plutôt que d'afficher une image cassée ou inventée. */
        img.onerror = function () { if (img.parentNode) img.parentNode.removeChild(img); };
        card.appendChild(img);
      }
      var name = document.createElement("h4");
      var link = document.createElement("a");
      link.href = p.url;
      link.textContent = "@" + p.handle;
      name.appendChild(link);
      card.appendChild(name);
      var real = document.createElement("p");
      real.className = "product-profile-name";
      real.textContent = p.name + " ◆";
      card.appendChild(real);
      wrap.appendChild(card);
    });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", renderProductProfiles);
    } else {
      renderProductProfiles();
    }
  }

  var api = { PRODUCT_PROFILES: PRODUCT_PROFILES, getProfile: getProfile, getPhoto: getPhoto, renderProductProfiles: renderProductProfiles };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.XchanGeProfiles = api;
})();
