/* XchanGe — Système de badges.
   - Steve, compte créateur @SteveFame = badge DIAMANT (◆).
   - Les compagnies / entreprises vérifiées (hors produits de The Fame Corporation) = badge OR (★).
   - Tous les comptes reliés aux produits de The Fame Corporation = badge DIAMANT (◆),
     gratuitement (ordre de Steve, 7 déc. 2026) : leurs posts sont vus par tous.
   - Les célébrités vérifiées = badge OR (★) — même couleur, même niveau
     que les compagnies (switch du 7 déc. 2026, à la demande de Steve).
   - Les gouvernements = badge BLEU (⬢).
   - Les organisations mondiales (Nations Unies, Croix-Rouge, OMS,
     UNESCO, UNICEF, Banque mondiale, FMI, OTAN, Union européenne, ...)
     = badge BLEU (⬢) après vérification préalable approuvée par
     XchanGe / Steve, point final. Leurs identifiants sont bloqués
     (handles-reserves.js, WORLD_ORGANIZATION_NAMES) tant qu'ils ne
     sont pas vérifiés et remis.
   - Les utilisateurs vérifiés = badge ARGENT (✦) — switch du 7 déc. 2026.
   - Les personnes historiques DÉCÉDÉES = badge VERT (❖), GRATUIT —
     ordre de Steve, 7 déc. 2026. Le badge vert est réservé aux personnes
     historiques décédées uniquement : aucune personne vivante ne peut
     porter le badge vert, ni être ajoutée comme compte historique
     (la liste HISTORICAL_PERSON_NAMES de handles-reserves.js ne
     contient que des personnes décédées, et addHistoricalAccount
     refuse tout identifiant qui n'y figure pas). Comptes créés :
     @AlbertEinstein, @NicolasTesla, @NapoleonBonaparte — comptes
     commémoratifs / éducatifs, à partir des informations publiques
     vérifiées (Wikipedia, Britannica, NobelPrize.org), sources
     citées dans chaque compte.
   Le badge ROUGE n'est plus utilisé : il est retiré du système, sans
   autre usage (le rouge reste la couleur de la marque XchanGe / Fame
   dans l'interface, mais il n'est plus un badge).
   - Tous les autres comptes standards / ordinaires = badge BLANC (○).
   Le badge s'affiche sur le profil du compte et à côté de son nom
   partout où il apparaît sur XchanGe : un CERCLE à la couleur du badge
   avec « XG » dedans, suivi du libellé (bilingue FR/EN). Le cercle est
   un <span class="badge-xg">, le libellé un <span class="badge-label"> :
   la bascule FR/EN ne touche que le libellé, jamais le cercle.
   Note : les identifiants de célébrités sont bloqués pour les autres,
   donc le badge or ne s'applique qu'aux célébrités vérifiées
   par XchanGe / Steve. Un identifiant bloqué ou réservé ne reçoit
   aucun badge blanc : le badge blanc ne s'applique qu'aux comptes
   standards dont l'identifiant est disponible.
   Comptes LOCAUX (démo) : les profils sont affichés, mais il n'existe
   pas encore de vrais comptes serveur. Aucun mot de passe, aucun
   secret, aucune information sensible dans ce fichier.
   PRODUITS DE STEVE — BADGE DIAMANT GRATUIT (7 déc. 2026, ordre de
   Steve) : tous les comptes reliés aux produits de The Fame Corporation
   / Fame Software / R3R Production / XchanGe portent le badge DIAMANT,
   gratuitement. Voir STEVE_PRODUCTS, isSteveProduct() et priceForHandle() :
   le prix public (BADGE_PRICES) s'applique aux autres comptes seulement. Voir STEVE_PRODUCTS, isSteveProduct() et priceForHandle() :
   le prix public (BADGE_PRICES) s'applique aux autres comptes seulement.
   Ce module NE déverrouille RIEN et NE contourne PAS la boîte de
   connexion obligatoire. Fond noir seulement (styles dans fame.css). */
(function () {
  "use strict";

  var BADGES = {
    diamond: {
      key: "diamond",
      symbol: "◆",
      labelFr: "Diamant",
      labelEn: "Diamond",
      titleFr: "Badge diamant — vos posts sont vus par tous",
      titleEn: "Diamond badge — your posts are seen by everyone",
      cssClass: "badge-diamond"
    },
    gold: {
      key: "gold",
      symbol: "★",
      labelFr: "Vérifié — Or",
      labelEn: "Verified — Gold",
      titleFr: "Compagnie ou célébrité vérifiée — Badge or",
      titleEn: "Verified company or celebrity — Gold badge",
      cssClass: "badge-gold"
    },
    silver: {
      key: "silver",
      symbol: "✦",
      labelFr: "Vérifié — Argent",
      labelEn: "Verified — Silver",
      titleFr: "Utilisateur vérifié — Badge argent",
      titleEn: "Verified user — Silver badge",
      cssClass: "badge-silver"
    },
    blue: {
      key: "blue",
      symbol: "⬢",
      labelFr: "Gouvernement / Organisation mondiale — Bleu",
      labelEn: "Government / World organization — Blue",
      titleFr: "Gouvernement ou organisation mondiale — Badge bleu",
      titleEn: "Government or world organization — Blue badge",
      cssClass: "badge-blue"
    },
    green: {
      key: "green",
      symbol: "❖",
      labelFr: "Personne historique — Vert",
      labelEn: "Historical person — Green",
      titleFr: "Personne historique décédée — Badge vert gratuit",
      titleEn: "Deceased historical person — Free green badge",
      cssClass: "badge-green"
    },
    white: {
      key: "white",
      symbol: "○",
      labelFr: "Standard",
      labelEn: "Standard",
      titleFr: "Compte standard — Badge blanc",
      titleEn: "Standard account — White badge",
      cssClass: "badge-white"
    }
  };

  // --- Grille de prix des badges — PROPOSÉE, À VALIDER PAR STEVE (7 déc. 2026) ---
  // Prix en dollars canadiens (CAD), par mois ou par année (annuel = 10 mois
  // payés, 2 mois offerts). Aucun paiement n'est branché (PayPal non branché),
  // aucun achat possible : ces prix sont affichés seulement, à valider par
  // Steve avant toute vente. Ne pas présenter ces prix comme définitifs.
  // Ancrages dans l'écosystème Fame, prix déjà affichés ailleurs :
  // - Argent 9,99 $/mois = Relay Pro 9,99 $/mois.
  // - Or 19,99 $/mois = WB1 Entreprise 19,99 $/mois.
  // - Bleu 24,99 $/mois = WB1 Premium 24,99 $/mois.
  // - Diamant disponible pour tous — prix public fixé par Steve le 7 déc. 2026 :
  //   49,99 $ CA / mois (499,90 $ CA / an, 10 mois payés, 2 mois offerts).
  //   Gratuit pour les produits de Steve (@SteveFame et les 15 autres
  //   produits de The Fame Corporation). Avantage : vos posts sont vus
  //   par tous, partout sur XchanGe (portée maximale, algorithme diamant).
  // - Blanc gratuit, inclus avec tout compte standard.
  // - PRODUITS DE STEVE GRATUITS : les prix ci-dessus s'appliquent aux
  //   autres comptes seulement. Pour un produit de Steve (voir
  //   STEVE_PRODUCTS / priceForHandle), le badge est gratuit, quel que
  //   soit son niveau (diamant, or, argent, bleu, blanc).
  var BADGE_PRICES = {
    diamond: { key: "diamond", monthlyCad: 49.99, annualCad: 499.90, forSale: true,
      noteFr: "Disponible pour tous — 49,99 $ CA / mois. Gratuit pour les produits de The Fame Corporation. Avantage : vos posts sont vus par tous.",
      noteEn: "Available to everyone — $49.99 CAD / month. Free for The Fame Corporation products. Benefit: your posts are seen by everyone." },
    gold: { key: "gold", monthlyCad: 19.99, annualCad: 199.90, forSale: true,
      noteFr: "Compagnie ou célébrité vérifiée — vérification par Steve.",
      noteEn: "Verified company or celebrity — verification by Steve." },
    silver: { key: "silver", monthlyCad: 9.99, annualCad: 99.90, forSale: true,
      noteFr: "Utilisateur vérifié.",
      noteEn: "Verified user." },
    blue: { key: "blue", monthlyCad: 24.99, annualCad: 249.90, forSale: true,
      noteFr: "Gouvernement ou organisation mondiale — compte officiel vérifié par XchanGe / Steve.",
      noteEn: "Government or world organization — official account verified by XchanGe / Steve." },
    green: { key: "green", monthlyCad: 0, annualCad: 0, forSale: false,
      noteFr: "Gratuit — personne historique décédée vérifiée par XchanGe / Steve. Réservé aux personnes décédées uniquement.",
      noteEn: "Free — deceased historical person verified by XchanGe / Steve. Reserved for deceased persons only." },
    white: { key: "white", monthlyCad: 0, annualCad: 0, forSale: false,
      noteFr: "Gratuit — inclus avec tout compte standard.",
      noteEn: "Free — included with any standard account." }
  };

  function formatCad(amount) {
    if (amount === null || amount === undefined) return lang() === "en" ? "To be confirmed" : "À confirmer";
    return amount === 0 ? "0 $" : amount.toFixed(2).replace(".", ",") + " $";
  }

  function getBadgePrice(badgeKey) {
    return BADGE_PRICES[badgeKey] || null;
  }

  // Libellé de prix bilingue, ex. « 9,99 $ CA / mois » / « $9.99 CAD / month ».
  function priceLabel(badgeKey, period) {
    var p = BADGE_PRICES[badgeKey];
    if (!p) return "";
    var isEn = lang() === "en";
    if (p.monthlyCad === null || p.monthlyCad === undefined) return isEn ? "To be confirmed" : "À confirmer";
    if (p.monthlyCad === 0) return isEn ? "Free" : "Gratuit";
    var amount = period === "annual" ? p.annualCad : p.monthlyCad;
    var per = period === "annual"
      ? (isEn ? " / year" : " / an")
      : (isEn ? " / month" : " / mois");
    return isEn
      ? "$" + amount.toFixed(2) + " CAD" + per
      : amount.toFixed(2).replace(".", ",") + " $ CA" + per;
  }

  // --- Produits de Steve — badges GRATUITS (7 déc. 2026) ---
  // Tous les produits de The Fame Corporation / Fame Software /
  // R3R Production / XchanGe : le groupe, la division logiciel, les
  // 7 applications (Relay, OMEGA AI, MarketPulse, Business Ultimum,
  // Bunkers OS Zeta, WB1, XchanGe), le label et ses 6 artistes
  // (Steve Fame, Fame Style, Chikas, El-Padré de la Cornus,
  // King Cognac Bear, F.T.N.). Tous portent le badge DIAMANT,
  // gratuitement (ordre de Steve, 7 déc. 2026) — leurs posts sont
  // vus par tous, partout sur XchanGe (algorithme diamant).
  // Identifiants affichés en majuscules et minuscules d'origine :
  // « handle » sert aux comparaisons (tout en minuscules, sans accent),
  // « display » est l'identifiant tel qu'il doit s'afficher partout
  // (@SteveFame, @XchanGe, @TheFameCorporation, @KendallJenner...).
  var STEVE_PRODUCTS = [
    { handle: "thefamecorporation", display: "@TheFameCorporation", name: "The Fame Corporation", badge: "diamond", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/the-fame-corporation.jpg" },
    { handle: "famesoftware", display: "@FameSoftware", name: "Fame Software", badge: "diamond", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/fame-software.png" },
    { handle: "relay", display: "@Relay", name: "Relay", badge: "diamond", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/relay-hd-1080.png" },
    { handle: "omegaai", display: "@OmegaAI", name: "OMEGA AI", badge: "diamond", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/omega-ai-hd-1080.png" },
    { handle: "marketpulse", display: "@MarketPulse", name: "MarketPulse", badge: "diamond", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/marketpulse-hd-1080.png" },
    { handle: "businessultimum", display: "@BusinessUltimum", name: "Business Ultimum", badge: "diamond", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/business-ultimum-hd-1080.png" },
    { handle: "bunkersoszeta", display: "@BunkersOSZeta", name: "Bunkers OS Zeta", badge: "diamond", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/bunkers-os.jpg" },
    { handle: "wb1", display: "@WB1", name: "WB1", badge: "diamond", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/wb1.jpg" },
    { handle: "xchange", display: "@XchanGe", name: "XchanGe", badge: "diamond", photo: "assets/img/xchange-logo.webp" },
    { handle: "r3rproduction", display: "@R3RProduction", name: "R3R Production", badge: "diamond", photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/r3r-production.jpg" },
    { handle: "stevefame", display: "@SteveFame", name: "Steve Fame", badge: "diamond", photo: "assets/img/stevefame-profile.jpg" },
    { handle: "famestyle", display: "@FameStyle", name: "Fame Style", badge: "diamond", photo: "https://r3rproduction.github.io/famestyle/assets/fame-style-photo.jpg" },
    { handle: "chikas", display: "@Chikas", name: "Chikas", badge: "diamond", photo: "https://r3rproduction.github.io/chikas/assets/chikas-photo.jpg" },
    { handle: "elpadredelacornus", display: "@ElPadreDeLaCornus", name: "El-Padré de la Cornus", badge: "diamond", photo: "https://r3rproduction.github.io/elpadredelacornus/assets/el-padre-photo.jpg" },
    { handle: "kingcognacbear", display: "@KingCognacBear", name: "King Cognac Bear", badge: "diamond", photo: "https://r3rproduction.github.io/kingcognacbear/assets/king-cognac-bear-photo.jpg" },
    { handle: "ftn", display: "@FTN", name: "F.T.N.", badge: "diamond", photo: "https://r3rproduction.github.io/ftn/assets/ftn-photo.jpg" }
  ];

  function getSteveProduct(handleOrName) {
    var norm = normalize(handleOrName);
    if (!norm) return null;
    for (var i = 0; i < STEVE_PRODUCTS.length; i++) {
      if (STEVE_PRODUCTS[i].handle === norm ||
          normalize(STEVE_PRODUCTS[i].name) === norm) return STEVE_PRODUCTS[i];
    }
    return null;
  }

  function isSteveProduct(handleOrName) { return !!getSteveProduct(handleOrName); }

  // Prix d'un badge pour un identifiant donné : 0 $ / Gratuit pour un
  // produit de Steve, prix public (BADGE_PRICES) pour les autres comptes.
  function priceForHandle(handle, badgeKey, period) {
    if (isSteveProduct(handle)) {
      return { key: badgeKey, monthlyCad: 0, annualCad: 0, forSale: false, freeForSteveProduct: true,
        noteFr: "Gratuit — produit de Steve (The Fame Corporation / Fame Software / R3R Production / XchanGe), badge diamant.",
        noteEn: "Free — Steve's product (The Fame Corporation / Fame Software / R3R Production / XchanGe), diamond badge." };
    }
    return getBadgePrice(badgeKey);
  }

  function priceLabelForHandle(handle, badgeKey, period) {
    if (isSteveProduct(handle)) return lang() === "en" ? "Free" : "Gratuit";
    return priceLabel(badgeKey, period);
  }

  // Comptes de compagnies / entreprises vérifiées — badge diamant
  // (produits de The Fame Corporation, ordre de Steve, 7 déc. 2026).
  // Ce sont les compagnies de l'écosystème Fame / R3R. Leurs
  // identifiants sont réservés : aucun autre compte ne peut les prendre.
  var COMPANY_ACCOUNTS = [
    {
      name: "The Fame Corporation",
      handle: "@TheFameCorporation",
      normalizedHandle: "thefamecorporation",
      type: "company",
      typeFr: "Compagnie",
      typeEn: "Company",
      badge: "diamond",
      photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/the-fame-corporation.jpg",
      badgeFree: true, // produit de Steve : badge gratuit.
      verified: true,
      url: "https://thefamecorporation.github.io/thefamecorporation/",
      bioFr: "Groupe fondé en août 2017 à Trois-Rivières.",
      bioEn: "Group founded in August 2017 in Trois-Rivières."
    },
    {
      name: "Fame Software",
      handle: "@FameSoftware",
      normalizedHandle: "famesoftware",
      type: "company",
      typeFr: "Compagnie",
      typeEn: "Company",
      badge: "diamond",
      photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/fame-software.png",
      badgeFree: true, // produit de Steve : badge gratuit.
      verified: true,
      url: "https://thefamecorporation.github.io/famesoftware/",
      bioFr: "Division logiciel de The Fame Corporation.",
      bioEn: "Software division of The Fame Corporation."
    },
    {
      name: "R3R Production",
      handle: "@R3RProduction",
      normalizedHandle: "r3rproduction",
      type: "company",
      typeFr: "Compagnie",
      typeEn: "Company",
      badge: "diamond",
      photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/r3r-production.jpg",
      badgeFree: true, // produit de Steve : badge gratuit.
      verified: true,
      url: "https://thefamecorporation.github.io/r3rproduction/",
      bioFr: "Label de The Fame Corporation.",
      bioEn: "Record label of The Fame Corporation."
    },
    {
      name: "XchanGe",
      handle: "@XchanGe",
      normalizedHandle: "xchange",
      type: "company",
      typeFr: "Compagnie",
      typeEn: "Company",
      badge: "diamond",
      photo: "assets/img/xchange-logo.webp",
      badgeFree: true, // produit de Steve : badge gratuit.
      verified: true,
      url: "https://thefamecorporation.github.io/xchange/",
      bioFr: "Le réseau social de The Fame Corporation / R3R Production.",
      bioEn: "The social network of The Fame Corporation / R3R Production."
    }
  ];

  // Utilisateurs vérifiés — badge argent.
  // Aucun utilisateur réel pour l'instant : la liste est vide, et c'est
  // affiché tel quel sur le site (aucun faux utilisateur inventé).
  // La vérification d'un utilisateur devra être faite côté serveur
  // (par Steve / le créateur) avant toute mise en ligne réelle ; ici,
  // la liste locale sert de démonstration du système de badges.
  var VERIFIED_USERS_KEY = "xchange-verified-users-v1";
  var VERIFIED_USERS = [];

  function loadVerifiedUsers() {
    try {
      var raw = localStorage.getItem(VERIFIED_USERS_KEY);
      if (raw) VERIFIED_USERS = JSON.parse(raw) || [];
    } catch (e) { VERIFIED_USERS = []; }
  }

  function saveVerifiedUsers() {
    try { localStorage.setItem(VERIFIED_USERS_KEY, JSON.stringify(VERIFIED_USERS)); } catch (e) {}
  }

  function isVerifiedUser(handle) {
    var norm = normalize(handle);
    if (!norm) return false;
    for (var i = 0; i < VERIFIED_USERS.length; i++) {
      if (normalize(VERIFIED_USERS[i].handle) === norm) return true;
    }
    return false;
  }

  // Démo locale seulement : ajoute un utilisateur vérifié (badge argent).
  // Côté serveur, seule la vérification par le créateur devra pouvoir
  // ajouter un utilisateur à cette liste.
  function addVerifiedUser(handle, name) {
    var norm = normalize(handle);
    if (!norm || norm.length < 3) return null;
    if (hasUpperBadge(handle)) return null;
    if (isVerifiedUser(handle)) return null;
    var user = { handle: "@" + rawHandle(handle), normalizedHandle: norm, name: name || "", badge: "silver", verified: true };
    VERIFIED_USERS.push(user);
    saveVerifiedUsers();
    return user;
  }

  function getVerifiedUsers() { return VERIFIED_USERS.slice(); }

  // Célébrités vérifiées — badge or.
  // Aucune célébrité vérifiée pour l'instant : la liste est vide, et
  // c'est affiché tel quel sur le site (aucune fausse célébrité inventée).
  // Une célébrité ne peut être vérifiée que si son identifiant correspond
  // à un nom de célébrité connue (liste de handles-reserves.js) — les
  // identifiants de célébrités sont bloqués pour tous les autres comptes.
  // La vérification devra être faite côté serveur (par Steve / XchanGe)
  // avant toute mise en ligne réelle ; ici, la liste locale sert de
  // démonstration du système de badges.
  var VERIFIED_CELEBRITIES_KEY = "xchange-verified-celebrities-v1";
  var VERIFIED_CELEBRITIES = [];

  function loadVerifiedCelebrities() {
    try {
      var raw = localStorage.getItem(VERIFIED_CELEBRITIES_KEY);
      if (raw) VERIFIED_CELEBRITIES = JSON.parse(raw) || [];
    } catch (e) { VERIFIED_CELEBRITIES = []; }
  }

  function saveVerifiedCelebrities() {
    try { localStorage.setItem(VERIFIED_CELEBRITIES_KEY, JSON.stringify(VERIFIED_CELEBRITIES)); } catch (e) {}
  }

  function isKnownCelebrity(handle) {
    // Si le module des identifiants réservés est chargé, on exige que
    // l'identifiant corresponde à un nom de célébrité connue.
    if (typeof window !== "undefined" && window.XchanGeHandles &&
        Array.isArray(window.XchanGeHandles.CELEBRITY_NAMES)) {
      var norm = normalize(handle);
      for (var i = 0; i < window.XchanGeHandles.CELEBRITY_NAMES.length; i++) {
        if (normalize(window.XchanGeHandles.CELEBRITY_NAMES[i]) === norm) return true;
      }
      return false;
    }
    return true; // module absent : on ne peut pas vérifier, on accepte.
  }

  function isVerifiedCelebrity(handle) {
    var norm = normalize(handle);
    if (!norm) return false;
    for (var i = 0; i < VERIFIED_CELEBRITIES.length; i++) {
      if (normalize(VERIFIED_CELEBRITIES[i].handle) === norm) return true;
    }
    return false;
  }

  // Démo locale seulement : ajoute une célébrité vérifiée (badge or).
  // Refusé si l'identifiant n'est pas celui d'une célébrité connue, ou
  // s'il est déjà réservé au créateur / à une compagnie.
  function addVerifiedCelebrity(handle, name) {
    var norm = normalize(handle);
    if (!norm || norm.length < 3) return null;
    if (!isKnownCelebrity(handle)) return null;
    if (hasUpperBadge(handle)) return null;
    if (isVerifiedCelebrity(handle)) return null;
    var celeb = { handle: "@" + rawHandle(handle), normalizedHandle: norm, name: name || "", badge: "gold", verified: true };
    VERIFIED_CELEBRITIES.push(celeb);
    saveVerifiedCelebrities();
    return celeb;
  }

  function getVerifiedCelebrities() { return VERIFIED_CELEBRITIES.slice(); }

  // Équipes sportives, athlètes professionnels et politiciens mondiaux —
  // badge or après vérification (même voie que les célébrités vérifiées :
  // la liste des célébrités vérifiées porte le badge or). Les listes de
  // noms connus vivent dans handles-reserves.js (SPORTS_TEAM_NAMES,
  // PROFESSIONAL_ATHLETE_NAMES, POLITICIAN_NAMES) : un compte vérifié ne
  // peut être ajouté que pour un nom de ces listes, vérifié par XchanGe
  // / Steve, côté serveur. Déblocage uniquement après vérification
  // préalable approuvée par le compte créateur de Steve, point final.
  function isKnownInHandlesList(listName, handle) {
    if (typeof window !== "undefined" && window.XchanGeHandles &&
        Array.isArray(window.XchanGeHandles[listName])) {
      var norm = normalize(handle);
      for (var i = 0; i < window.XchanGeHandles[listName].length; i++) {
        if (normalize(window.XchanGeHandles[listName][i]) === norm) return true;
      }
      return false;
    }
    return true; // module absent : on ne peut pas vérifier, on accepte.
  }

  function isKnownSportsTeam(handle) { return isKnownInHandlesList("SPORTS_TEAM_NAMES", handle); }
  function isKnownProfessionalAthlete(handle) { return isKnownInHandlesList("PROFESSIONAL_ATHLETE_NAMES", handle); }
  function isKnownPolitician(handle) { return isKnownInHandlesList("POLITICIAN_NAMES", handle); }

  function addVerifiedGoldAccount(handle, name, isKnown, type, typeFr, typeEn) {
    var norm = normalize(handle);
    if (!norm || norm.length < 3) return null;
    if (!isKnown(handle)) return null;
    if (hasUpperBadge(handle)) return null;
    if (isVerifiedCelebrity(handle)) return null;
    var acc = { handle: "@" + rawHandle(handle), normalizedHandle: norm, name: name || "",
      type: type, typeFr: typeFr, typeEn: typeEn, badge: "gold", verified: true };
    VERIFIED_CELEBRITIES.push(acc);
    saveVerifiedCelebrities();
    return acc;
  }

  function addVerifiedSportsTeam(handle, name) {
    return addVerifiedGoldAccount(handle, name, isKnownSportsTeam,
      "sports_team", "Équipe sportive", "Sports team");
  }

  function addVerifiedAthlete(handle, name) {
    return addVerifiedGoldAccount(handle, name, isKnownProfessionalAthlete,
      "athlete", "Athlète professionnel", "Professional athlete");
  }

  function addVerifiedPolitician(handle, name) {
    return addVerifiedGoldAccount(handle, name, isKnownPolitician,
      "politician", "Politicien", "Politician");
  }

  // Organisations mondiales — badge bleu (après vérification).
  // Liste des noms connus (même source que handles-reserves.js,
  // WORLD_ORGANIZATION_NAMES) : un compte d'organisation mondiale ne
  // peut être ajouté que pour une organisation de cette liste, vérifiée
  // par XchanGe / Steve, côté serveur. Aucun compte réel pour
  // l'instant : la liste des comptes vérifiés est vide, affichée telle
  // quelle (aucun faux compte inventé). Déblocage uniquement après
  // vérification préalable approuvée par le compte créateur de Steve.
  var WORLD_ORGANIZATION_NAMES = [
    "United Nations",
    "UN",
    "Nations Unies",
    "ONU",
    "Red Cross",
    "Croix-Rouge",
    "Red Crescent",
    "Croissant-Rouge",
    "ICRC",
    "CICR",
    "Comité international de la Croix-Rouge",
    "World Health Organization",
    "WHO",
    "OMS",
    "Organisation mondiale de la santé",
    "UNESCO",
    "UNICEF",
    "United Nations Children's Fund",
    "UNHCR",
    "Haut-Commissariat des Nations unies pour les réfugiés",
    "World Food Programme",
    "WFP",
    "PAM",
    "Programme alimentaire mondial",
    "UNDP",
    "PNUD",
    "Programme des Nations unies pour le développement",
    "World Bank",
    "Banque mondiale",
    "IMF",
    "FMI",
    "Fonds monétaire international",
    "International Monetary Fund",
    "NATO",
    "OTAN",
    "Organisation du traité de l'Atlantique nord",
    "European Union",
    "Union européenne",
    "EU",
    "UE",
    "WTO",
    "OMC",
    "Organisation mondiale du commerce",
    "World Trade Organization",
    "ILO",
    "OIT",
    "Organisation internationale du travail",
    "International Labour Organization",
    "FAO",
    "Organisation des Nations unies pour l'alimentation et l'agriculture",
    "International Court of Justice",
    "CIJ",
    "Cour internationale de justice",
    "Interpol",
    "Commonwealth",
    "African Union",
    "Union africaine",
    "Arab League",
    "Ligue arabe",
    "OECD",
    "OCDE",
    "Organisation de coopération et de développement économiques",
    "Médecins Sans Frontières",
    "MSF",
    "Amnesty International",
    "Greenpeace",
    "WWF",
    "Fonds mondial pour la nature",
    "Oxfam",
    "Save the Children",
    "CARE International",
    "Human Rights Watch",
    "International Olympic Committee",
    "IOC",
    "CIO",
    "Comité international olympique",
    "European Parliament",
    "Parlement européen",
    "European Commission",
    "Commission européenne",
    "World Economic Forum",
    "Forum économique mondial",
    "UN Women",
    "ONU Femmes",
    "UNAIDS",
    "ONUSIDA",
    "International Atomic Energy Agency",
    "IAEA",
    "AIEA",
  ];
  var WORLD_ORGANIZATION_ACCOUNTS_KEY = "xchange-world-organization-accounts-v1";
  var WORLD_ORGANIZATION_ACCOUNTS = [];

  function loadWorldOrganizationAccounts() {
    try {
      var raw = localStorage.getItem(WORLD_ORGANIZATION_ACCOUNTS_KEY);
      if (raw) WORLD_ORGANIZATION_ACCOUNTS = JSON.parse(raw) || [];
    } catch (e) { WORLD_ORGANIZATION_ACCOUNTS = []; }
  }

  function saveWorldOrganizationAccounts() {
    try { localStorage.setItem(WORLD_ORGANIZATION_ACCOUNTS_KEY, JSON.stringify(WORLD_ORGANIZATION_ACCOUNTS)); } catch (e) {}
  }

  function isKnownWorldOrganization(handle) {
    if (typeof window !== "undefined" && window.XchanGeHandles &&
        Array.isArray(window.XchanGeHandles.WORLD_ORGANIZATION_NAMES)) {
      var norm = normalize(handle);
      for (var i = 0; i < window.XchanGeHandles.WORLD_ORGANIZATION_NAMES.length; i++) {
        if (normalize(window.XchanGeHandles.WORLD_ORGANIZATION_NAMES[i]) === norm) return true;
      }
      return false;
    }
    var n2 = normalize(handle);
    for (var j = 0; j < WORLD_ORGANIZATION_NAMES.length; j++) {
      if (normalize(WORLD_ORGANIZATION_NAMES[j]) === n2) return true;
    }
    return false;
  }

  function isWorldOrganizationAccount(handle) {
    var norm = normalize(handle);
    if (!norm) return false;
    for (var i = 0; i < WORLD_ORGANIZATION_ACCOUNTS.length; i++) {
      if (normalize(WORLD_ORGANIZATION_ACCOUNTS[i].handle) === norm) return true;
    }
    return false;
  }

  function getWorldOrganizationAccount(handle) {
    var norm = normalize(handle);
    for (var i = 0; i < WORLD_ORGANIZATION_ACCOUNTS.length; i++) {
      if (normalize(WORLD_ORGANIZATION_ACCOUNTS[i].handle) === norm) return WORLD_ORGANIZATION_ACCOUNTS[i];
    }
    return null;
  }

  // Démo locale seulement : ajoute une organisation mondiale vérifiée
  // (badge bleu). Refusé si l'identifiant n'est pas celui d'une
  // organisation mondiale connue, ou s'il porte déjà un badge supérieur.
  function addWorldOrganizationAccount(handle, name) {
    var norm = normalize(handle);
    if (!norm || norm.length < 2) return null;
    if (!isKnownWorldOrganization(handle)) return null;
    if (hasUpperBadge(handle)) return null;
    if (isWorldOrganizationAccount(handle)) return null;
    var org = { handle: "@" + rawHandle(handle), normalizedHandle: norm, name: name || "", type: "world_organization", typeFr: "Organisation mondiale", typeEn: "World organization", badge: "blue", verified: true };
    WORLD_ORGANIZATION_ACCOUNTS.push(org);
    saveWorldOrganizationAccounts();
    return org;
  }

  function getWorldOrganizationAccounts() { return WORLD_ORGANIZATION_ACCOUNTS.slice(); }

  // Gouvernements — badge bleu.
  // Aucun compte de gouvernement pour l'instant : la liste est vide, et
  // c'est affiché tel quel sur le site (aucun faux compte de gouvernement
  // inventé). Un compte de gouvernement ne peut être ajouté que pour une
  // institution officielle vérifiée, par XchanGe / Steve, côté serveur,
  // avant toute mise en ligne réelle ; ici, la liste locale sert de
  // démonstration du système de badges.
  var GOVERNMENT_ACCOUNTS_KEY = "xchange-government-accounts-v1";
  var GOVERNMENT_ACCOUNTS = [];

  function loadGovernmentAccounts() {
    try {
      var raw = localStorage.getItem(GOVERNMENT_ACCOUNTS_KEY);
      if (raw) GOVERNMENT_ACCOUNTS = JSON.parse(raw) || [];
    } catch (e) { GOVERNMENT_ACCOUNTS = []; }
  }

  function saveGovernmentAccounts() {
    try { localStorage.setItem(GOVERNMENT_ACCOUNTS_KEY, JSON.stringify(GOVERNMENT_ACCOUNTS)); } catch (e) {}
  }

  function isGovernmentAccount(handle) {
    var norm = normalize(handle);
    if (!norm) return false;
    for (var i = 0; i < GOVERNMENT_ACCOUNTS.length; i++) {
      if (normalize(GOVERNMENT_ACCOUNTS[i].handle) === norm) return true;
    }
    return false;
  }

  function getGovernmentAccount(handle) {
    var norm = normalize(handle);
    for (var i = 0; i < GOVERNMENT_ACCOUNTS.length; i++) {
      if (normalize(GOVERNMENT_ACCOUNTS[i].handle) === norm) return GOVERNMENT_ACCOUNTS[i];
    }
    return null;
  }

  // Démo locale seulement : ajoute un compte de gouvernement (badge bleu).
  // Refusé si l'identifiant est déjà réservé au créateur, à une compagnie,
  // à une célébrité vérifiée ou à un utilisateur vérifié.
  function addGovernmentAccount(handle, name) {
    var norm = normalize(handle);
    if (!norm || norm.length < 3) return null;
    if (hasUpperBadge(handle)) return null;
    var gov = { handle: "@" + rawHandle(handle), normalizedHandle: norm, name: name || "", type: "government", typeFr: "Gouvernement", typeEn: "Government", badge: "blue", verified: true };
    GOVERNMENT_ACCOUNTS.push(gov);
    saveGovernmentAccounts();
    return gov;
  }

  function getGovernmentAccounts() { return GOVERNMENT_ACCOUNTS.slice(); }

  // Personnes historiques DÉCÉDÉES — badge VERT GRATUIT (ordre de Steve,
  // 7 déc. 2026). Comptes commémoratifs / éducatifs créés à partir des
  // informations publiques vérifiées sur chaque personne (Wikipedia,
  // Britannica, NobelPrize.org — sources citées dans chaque compte, rien
  // d'inventé, vide là où ce n'est pas vérifiable). Le badge vert est
  // réservé aux personnes décédées uniquement : addHistoricalAccount
  // refuse tout identifiant qui ne figure pas dans HISTORICAL_PERSON_NAMES
  // (handles-reserves.js), liste qui ne contient que des personnes
  // décédées — aucune personne vivante ne peut donc recevoir le badge vert.
  // Ces 3 comptes sont les comptes historiques de XchanGe ; ils ne
  // peuvent pas être pris par un autre utilisateur (identifiants bloqués).
  var HISTORICAL_ACCOUNTS_KEY = "xchange-historical-accounts-v1";
  var HISTORICAL_ACCOUNTS_SEED = [
    { handle: "@AlbertEinstein", normalizedHandle: "alberteinstein", name: "Albert Einstein",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "14 March 1879, Ulm", died: "18 April 1955, Princeton (aged 76)",
      knownForFr: "Physicien théoricien, théorie de la relativité restreinte (1905) et générale (1915), E = mc², prix Nobel de physique 1921 (effet photoélectrique).",
      knownForEn: "Theoretical physicist, special (1905) and general (1915) theory of relativity, E = mc², 1921 Nobel Prize in Physics (photoelectric effect).",
      birthplace: "Ulm, Kingdom of Württemberg, German Empire",
      occupationFr: "Physicien théoricien",
      occupationEn: "Theoretical physicist",
      achievementsFr: ["Relativité restreinte (1905)", "Relativité générale (1915)", "E = mc² — équivalence masse-énergie", "Effet photoélectrique — prix Nobel de physique 1921", "Mouvement brownien (1905)", "Personnalité du siècle du Time (1999)"],
      achievementsEn: ["Special relativity (1905)", "General relativity (1915)", "E = mc² — mass-energy equivalence", "Photoelectric effect — 1921 Nobel Prize in Physics", "Brownian motion (1905)", "Time Person of the Century (1999)"],
      bioFr: "Physicien théoricien né en Allemagne, auteur de la théorie de la relativité. En 1905, son « année miraculeuse », il publie quatre articles fondateurs (effet photoélectrique, mouvement brownien, relativité restreinte, équivalence masse-énergie). Prix Nobel de physique 1921 pour l'effet photoélectrique.",
      bioEn: "German-born theoretical physicist, author of the theory of relativity. In 1905, his 'miracle year', he published four landmark papers (photoelectric effect, Brownian motion, special relativity, mass-energy equivalence). 1921 Nobel Prize in Physics for the photoelectric effect.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/3/3e/Einstein_1921_by_F_Schmutzer_-_restoration.jpg",
      photoCredit: "Portrait 1921 par Ferdinand Schmutzer, domaine public (Wikimedia Commons).",
      sources: ["https://en.wikipedia.org/wiki/Albert_Einstein", "https://www.britannica.com/biography/Albert-Einstein", "https://www.nobelprize.org/prizes/physics/1921/einstein/questions-and-answers/"] },
    { handle: "@NicolasTesla", normalizedHandle: "nicolastesla", name: "Nikola Tesla",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "10 July 1856, Smiljan", died: "7 January 1943, New York City (aged 86)",
      knownForFr: "Inventeur et ingénieur, système moderne d'alimentation en courant alternatif (CA), moteur à induction, bobine Tesla.",
      knownForEn: "Inventor and engineer, modern alternating current (AC) electricity supply system, induction motor, Tesla coil.",
      birthplace: "Smiljan, Austrian Empire (now Croatia)",
      occupationFr: "Inventeur et ingénieur",
      occupationEn: "Inventor and engineer",
      achievementsFr: ["Système moderne d'alimentation en courant alternatif (CA)", "Moteur à induction et système polyphasé (brevets cédés à Westinghouse, 1888)", "Bobine Tesla (1891)", "Plus de 100 brevets américains", "Unité SI de densité de flux magnétique nommée « tesla » en son honneur (1960)"],
      achievementsEn: ["Modern alternating current (AC) electricity supply system", "Induction motor and polyphase system (patents licensed to Westinghouse, 1888)", "Tesla coil (1891)", "More than 100 U.S. patents", "SI unit of magnetic flux density named the tesla in his honour (1960)"],
      bioFr: "Inventeur et ingénieur serbo-américain, connu pour sa contribution au système moderne d'alimentation en courant alternatif. Son moteur à induction et ses brevets polyphasés, cédés à Westinghouse en 1888, sont devenus la base du système polyphasé. Il invente la bobine Tesla en 1891. L'unité SI de densité de flux magnétique, le tesla, est nommée en son honneur en 1960.",
      bioEn: "Serbian-American inventor and engineer, known for his contributions to the modern alternating current (AC) electricity supply system. His AC induction motor and polyphase patents, licensed by Westinghouse in 1888, became the cornerstone of the polyphase system. He invented the Tesla coil in 1891. The SI unit of magnetic flux density, the tesla, was named in his honour in 1960.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/7/79/Tesla_circa_1890.jpeg",
      photoCredit: "Portrait vers 1890, domaine public (Wikimedia Commons).",
      sources: ["https://en.wikipedia.org/wiki/Nikola_Tesla", "https://www.britannica.com/biography/Nikola-Tesla"] },
    { handle: "@NapoleonBonaparte", normalizedHandle: "napoleonbonaparte", name: "Napoleon Bonaparte",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "15 August 1769, Ajaccio, Corsica", died: "5 May 1821, Saint Helena (aged 51)",
      knownForFr: "Général et homme d'État français, Premier consul (1799–1804), empereur des Français (1804–1814, puis 1815), Code Napoléon (1804).",
      knownForEn: "French general and statesman, First Consul (1799–1804), Emperor of the French (1804–1814, then 1815), Napoleonic Code (1804).",
      birthplace: "Ajaccio, Corsica, France",
      occupationFr: "Général et homme d'État",
      occupationEn: "General and statesman",
      achievementsFr: ["Premier consul de France (1799–1804)", "Empereur des Français (1804–1814, puis 1815 — Cent-Jours)", "Code civil / Code Napoléon (1804)", "Concordat de 1801", "Réforme du système éducatif français", "Guerres napoléoniennes (1801–1815)"],
      achievementsEn: ["First Consul of France (1799–1804)", "Emperor of the French (1804–1814, then 1815 — Hundred Days)", "Civil Code / Napoleonic Code (1804)", "Concordat of 1801", "Reform of the French education system", "Napoleonic Wars (1801–1815)"],
      bioFr: "Général et homme d'État français, acteur majeur de la Révolution française. Premier consul de 1799 à 1804, il se fait couronner empereur des Français en décembre 1804. Il réforme le système éducatif, promulgue le Code civil (Code Napoléon, 1804) et mène les guerres napoléoniennes. Abdication en 1814, retour en 1815 (Cent-Jours), puis exil à Sainte-Hélène, où il meurt en 1821.",
      bioEn: "French general and statesman, key figure of the French Revolution. First Consul from 1799 to 1804, he crowned himself Emperor of the French in December 1804. He reformed education, promulgated the Civil Code (Napoleonic Code, 1804) and led the Napoleonic Wars. Abdicated in 1814, returned in 1815 (Hundred Days), then exiled to Saint Helena, where he died in 1821.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/5/50/Jacques-Louis_David_-_The_Emperor_Napoleon_in_His_Study_at_the_Tuileries_-_Google_Art_Project.jpg",
      photoCredit: "Jacques-Louis David, L'Empereur Napoléon dans son cabinet aux Tuileries (1812), domaine public (Wikimedia Commons).",
      sources: ["https://en.wikipedia.org/wiki/Napoleon", "https://www.britannica.com/biography/Napoleon-I"] }
  ];
  var HISTORICAL_ACCOUNTS = HISTORICAL_ACCOUNTS_SEED.slice();

  function loadHistoricalAccounts() {
    try {
      var raw = localStorage.getItem(HISTORICAL_ACCOUNTS_KEY);
      if (raw) { HISTORICAL_ACCOUNTS = JSON.parse(raw) || []; return; }
    } catch (e) {}
    HISTORICAL_ACCOUNTS = HISTORICAL_ACCOUNTS_SEED.slice();
  }

  function saveHistoricalAccounts() {
    try { localStorage.setItem(HISTORICAL_ACCOUNTS_KEY, JSON.stringify(HISTORICAL_ACCOUNTS)); } catch (e) {}
  }

  function isKnownHistoricalPerson(handle) { return isKnownInHandlesList("HISTORICAL_PERSON_NAMES", handle); }

  function isHistoricalAccount(handle) {
    var norm = normalize(handle);
    if (!norm) return false;
    for (var i = 0; i < HISTORICAL_ACCOUNTS.length; i++) {
      if (normalize(HISTORICAL_ACCOUNTS[i].handle) === norm) return true;
    }
    return false;
  }

  function getHistoricalAccount(handle) {
    var norm = normalize(handle);
    for (var i = 0; i < HISTORICAL_ACCOUNTS.length; i++) {
      if (normalize(HISTORICAL_ACCOUNTS[i].handle) === norm) return HISTORICAL_ACCOUNTS[i];
    }
    return null;
  }

  // Démo locale seulement : ajoute un compte de personne historique
  // (badge vert gratuit). Refusé si l'identifiant ne figure pas dans
  // HISTORICAL_PERSON_NAMES — cette liste ne contient QUE des personnes
  // décédées, donc aucune personne vivante ne peut recevoir le badge vert.
  function addHistoricalAccount(handle, name) {
    var norm = normalize(handle);
    if (!norm || norm.length < 3) return null;
    if (!isKnownHistoricalPerson(handle)) return null;
    if (hasUpperBadge(handle)) return null;
    if (isHistoricalAccount(handle)) return null;
    var acc = { handle: "@" + rawHandle(handle), normalizedHandle: norm, name: name || "",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true };
    HISTORICAL_ACCOUNTS.push(acc);
    saveHistoricalAccounts();
    return acc;
  }

  function getHistoricalAccounts() { return HISTORICAL_ACCOUNTS.slice(); }

  // Comptes standards / ordinaires — badge blanc.
  // Tout compte dont l'identifiant est disponible (ni bloqué, ni réservé,
  // ni déjà attribué à un badge supérieur) reçoit le badge blanc.
  // Aucun compte standard réel pour l'instant : la liste est vide, et
  // c'est affiché tel quel sur le site (aucun faux compte inventé).
  // L'inscription réelle et l'attribution du badge blanc devront être
  // faites côté serveur avant toute mise en ligne réelle ; ici, la liste
  // locale sert de démonstration du système de badges.
  var STANDARD_ACCOUNTS_KEY = "xchange-standard-accounts-v1";
  var STANDARD_ACCOUNTS = [];

  function loadStandardAccounts() {
    try {
      var raw = localStorage.getItem(STANDARD_ACCOUNTS_KEY);
      if (raw) STANDARD_ACCOUNTS = JSON.parse(raw) || [];
    } catch (e) { STANDARD_ACCOUNTS = []; }
  }

  function saveStandardAccounts() {
    try { localStorage.setItem(STANDARD_ACCOUNTS_KEY, JSON.stringify(STANDARD_ACCOUNTS)); } catch (e) {}
  }

  function isStandardAccount(handle) {
    var norm = normalize(handle);
    if (!norm) return false;
    for (var i = 0; i < STANDARD_ACCOUNTS.length; i++) {
      if (normalize(STANDARD_ACCOUNTS[i].handle) === norm) return true;
    }
    return false;
  }

  // Démo locale seulement : inscrit un compte standard (badge blanc).
  // Refusé si l'identifiant est bloqué (célébrité), réservé (@SteveFame),
  // ou déjà attribué à un badge supérieur.
  function addStandardAccount(handle, name) {
    var norm = normalize(handle);
    if (!norm || norm.length < 3 || norm.length > 30) return null;
    if (hasUpperBadge(handle)) return null;
    if (typeof window !== "undefined" && window.XchanGeHandles &&
        typeof window.XchanGeHandles.checkHandle === "function") {
      var r = window.XchanGeHandles.checkHandle(handle, { isOwner: false });
      if (!r || r.status !== "ok") return null;
    }
    var acc = { handle: "@" + rawHandle(handle), normalizedHandle: norm, name: name || "", type: "standard", typeFr: "Standard", typeEn: "Standard", badge: "white", verified: false };
    STANDARD_ACCOUNTS.push(acc);
    saveStandardAccounts();
    return acc;
  }

  function getStandardAccounts() { return STANDARD_ACCOUNTS.slice(); }

  // Un identifiant est disponible pour un compte standard si le module
  // des identifiants réservés le déclare disponible (statut "ok").
  function isAvailableHandle(handle) {
    if (typeof window !== "undefined" && window.XchanGeHandles &&
        typeof window.XchanGeHandles.checkHandle === "function") {
      var r = window.XchanGeHandles.checkHandle(handle, { isOwner: false });
      return !!r && r.status === "ok";
    }
    var norm = normalize(handle);
    return norm.length >= 3 && norm.length <= 30;
  }

  function lang() {
    return (typeof document !== "undefined" && document.documentElement &&
      document.documentElement.lang === "en") ? "en" : "fr";
  }

  function normalize(handle) {
    if (!handle) return "";
    return String(handle).trim().replace(/^@/, "").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
  }

  // Identifiant tel que tapé, sans le « @ » de tête, casse d'origine
  // conservée : « SteveFame », « XchanGe », « KendallJenner ».
  // Sert à l'affichage ; les comparaisons et le blocage utilisent
  // toujours normalize() (insensible à la casse).
  function rawHandle(handle) {
    if (!handle) return "";
    return String(handle).trim().replace(/^@/, "");
  }

  // Identifiant à afficher partout (profils, fil, listes, badges) :
  // majuscules et minuscules d'origine. Résout d'abord la forme
  // canonique connue (créateur, produits Steve, compagnies), puis
  // l'identifiant enregistré du compte, sinon conserve la casse tapée.
  function displayHandle(handle) {
    var raw = rawHandle(handle);
    if (!raw) return "";
    var norm = normalize(handle);
    if (norm === "stevefame") return "@SteveFame";
    var prod = getSteveProduct(handle);
    if (prod) return prod.display || ("@" + prod.handle);
    var company = getCompanyByHandle(handle);
    if (company) return company.handle;
    var lists = [WORLD_ORGANIZATION_ACCOUNTS, GOVERNMENT_ACCOUNTS,
      HISTORICAL_ACCOUNTS, VERIFIED_CELEBRITIES, VERIFIED_USERS, STANDARD_ACCOUNTS];
    for (var l = 0; l < lists.length; l++) {
      for (var i = 0; i < lists[l].length; i++) {
        if (normalize(lists[l][i].handle) === norm) return lists[l][i].handle;
      }
    }
    return "@" + raw;
  }

  function badgeHTML(badgeKey) {
    var b = BADGES[badgeKey];
    if (!b) return "";
    var label = lang() === "en" ? b.labelEn : b.labelFr;
    var title = lang() === "en" ? b.titleEn : b.titleFr;
    return '<span class="badge ' + b.cssClass + '" data-badge="' + b.key +
      '" title="' + title + '"><span class="badge-xg" aria-hidden="true">XG</span>' +
      '<span class="badge-label">' + label + "</span></span>";
  }

  function diamondBadgeHTML() { return badgeHTML("diamond"); }
  function goldBadgeHTML() { return badgeHTML("gold"); }
  function silverBadgeHTML() { return badgeHTML("silver"); }
  function blueBadgeHTML() { return badgeHTML("blue"); }
  function greenBadgeHTML() { return badgeHTML("green"); }
  function whiteBadgeHTML() { return badgeHTML("white"); }

  function getCompanyByHandle(handle) {
    var norm = normalize(handle);
    for (var i = 0; i < COMPANY_ACCOUNTS.length; i++) {
      if (COMPANY_ACCOUNTS[i].normalizedHandle === norm) return COMPANY_ACCOUNTS[i];
    }
    return null;
  }

  // Un identifiant porte déjà un badge supérieur (diamant, or, bleu,
  // vert ou argent) ? Le badge blanc ne compte pas : un identifiant
  // disponible porte le blanc par défaut, et c'est justement ce qu'on
  // veut pouvoir remplacer par un badge supérieur.
  function hasUpperBadge(handle) {
    var b = getBadgeForHandle(handle);
    return b === "diamond" || b === "gold" || b === "blue" || b === "green" || b === "silver";
  }

  // Badge d'un identifiant : "diamond" pour @SteveFame (créateur)
  // et pour tout compte relié à un produit de The Fame Corporation,
  // "gold" pour une célébrité vérifiée (hors produits de Steve),
  // "blue" pour un gouvernement, "green" pour une personne historique
  // décédée, "silver" pour un utilisateur vérifié, "white" pour tout
  // autre compte standard dont l'identifiant est disponible, null si
  // l'identifiant est bloqué, réservé ou invalide.
  function getBadgeForHandle(handle) {
    if (typeof window !== "undefined" && window.XchanGeCreator &&
        typeof window.XchanGeCreator.isCreatorHandle === "function" &&
        window.XchanGeCreator.isCreatorHandle(handle)) {
      return "diamond";
    }
    if (normalize(handle) === "stevefame") return "diamond";
    if (getSteveProduct(handle)) return "diamond";
    if (getCompanyByHandle(handle)) return "diamond";
    if (isWorldOrganizationAccount(handle)) return "blue";
    if (isGovernmentAccount(handle)) return "blue";
    if (isHistoricalAccount(handle)) return "green";
    if (isVerifiedCelebrity(handle)) return "gold";
    if (isVerifiedUser(handle)) return "silver";
    if (isStandardAccount(handle)) return "white";
    if (isAvailableHandle(handle)) return "white";
    return null;
  }

  function getBadgeForName(name) {
    if (!name) return null;
    var norm = normalize(name);
    if (norm === "stevefame" || norm === "stevepronovost" || name === "Steve Fame") return "diamond";
    if (getSteveProduct(name)) return "diamond";
    for (var i = 0; i < COMPANY_ACCOUNTS.length; i++) {
      if (normalize(COMPANY_ACCOUNTS[i].name) === norm) return "diamond";
    }
    for (var wo = 0; wo < WORLD_ORGANIZATION_ACCOUNTS.length; wo++) {
      if (normalize(WORLD_ORGANIZATION_ACCOUNTS[wo].name) === norm ||
          normalize(WORLD_ORGANIZATION_ACCOUNTS[wo].handle) === norm) return "blue";
    }
    for (var g = 0; g < GOVERNMENT_ACCOUNTS.length; g++) {
      if (normalize(GOVERNMENT_ACCOUNTS[g].name) === norm ||
          normalize(GOVERNMENT_ACCOUNTS[g].handle) === norm) return "blue";
    }
    for (var j = 0; j < HISTORICAL_ACCOUNTS.length; j++) {
      if (normalize(HISTORICAL_ACCOUNTS[j].name) === norm ||
          normalize(HISTORICAL_ACCOUNTS[j].handle) === norm) return "green";
    }
    for (var j = 0; j < VERIFIED_CELEBRITIES.length; j++) {
      if (normalize(VERIFIED_CELEBRITIES[j].name) === norm ||
          normalize(VERIFIED_CELEBRITIES[j].handle) === norm) return "gold";
    }
    for (var k = 0; k < VERIFIED_USERS.length; k++) {
      if (normalize(VERIFIED_USERS[k].name) === norm ||
          normalize(VERIFIED_USERS[k].handle) === norm) return "silver";
    }
    for (var s = 0; s < STANDARD_ACCOUNTS.length; s++) {
      if (normalize(STANDARD_ACCOUNTS[s].name) === norm ||
          normalize(STANDARD_ACCOUNTS[s].handle) === norm) return "white";
    }
    if (norm.length >= 3 && isAvailableHandle(name)) return "white";
    return null;
  }

  // Ajoute le badge (diamant, or, bleu, argent ou blanc) à côté
  // du nom / de l'identifiant partout où il apparaît dans la page.
  function addBadges(root) {
    if (typeof document === "undefined" || !root) return 0;
    var added = 0;
    var walker = document.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */, null);
    var texts = [];
    var node;
    while ((node = walker.nextNode())) texts.push(node);
    texts.forEach(function (textNode) {
      var text = textNode.nodeValue || "";
      var badgeKey = null;
      if (text.indexOf("@SteveFame") !== -1 || text.indexOf("Steve Fame") !== -1) {
        badgeKey = "diamond";
      } else {
        for (var sp = 0; sp < STEVE_PRODUCTS.length; sp++) {
          var prod = STEVE_PRODUCTS[sp];
          if (text.toLowerCase().indexOf("@" + prod.handle) !== -1 || text.indexOf(prod.name) !== -1) {
            badgeKey = "diamond";
            break;
          }
        }
        if (badgeKey) {
          // produit Steve trouvé : on saute la recherche des autres badges
        } else {
        for (var i = 0; i < COMPANY_ACCOUNTS.length; i++) {
          var c = COMPANY_ACCOUNTS[i];
          if (text.indexOf(c.handle) !== -1 || text.indexOf(c.name) !== -1) {
            badgeKey = "diamond";
            break;
          }
        }
        if (!badgeKey) {
          for (var w = 0; w < WORLD_ORGANIZATION_ACCOUNTS.length; w++) {
            var orgAcc = WORLD_ORGANIZATION_ACCOUNTS[w];
            if (text.indexOf(orgAcc.handle) !== -1 ||
                (orgAcc.name && text.indexOf(orgAcc.name) !== -1)) {
              badgeKey = "blue";
              break;
            }
          }
        }
        if (!badgeKey) {
          for (var h = 0; h < GOVERNMENT_ACCOUNTS.length; h++) {
            var gov = GOVERNMENT_ACCOUNTS[h];
            if (text.indexOf(gov.handle) !== -1 ||
                (gov.name && text.indexOf(gov.name) !== -1)) {
              badgeKey = "blue";
              break;
            }
          }
        }
        if (!badgeKey) {
          for (var hh = 0; hh < HISTORICAL_ACCOUNTS.length; hh++) {
            var hist = HISTORICAL_ACCOUNTS[hh];
            if (text.indexOf(hist.handle) !== -1 ||
                (hist.name && text.indexOf(hist.name) !== -1)) {
              badgeKey = "green";
              break;
            }
          }
        }
        if (!badgeKey) {
          for (var j = 0; j < VERIFIED_CELEBRITIES.length; j++) {
            var celeb = VERIFIED_CELEBRITIES[j];
            if (text.indexOf(celeb.handle) !== -1 ||
                (celeb.name && text.indexOf(celeb.name) !== -1)) {
              badgeKey = "gold";
              break;
            }
          }
        }
        if (!badgeKey) {
          for (var k = 0; k < VERIFIED_USERS.length; k++) {
            var user = VERIFIED_USERS[k];
            if (text.indexOf(user.handle) !== -1 ||
                (user.name && text.indexOf(user.name) !== -1)) {
              badgeKey = "silver";
              break;
            }
          }
        }
        if (!badgeKey) {
          for (var u = 0; u < STANDARD_ACCOUNTS.length; u++) {
            var acc = STANDARD_ACCOUNTS[u];
            if (text.indexOf(acc.handle) !== -1 ||
                (acc.name && text.indexOf(acc.name) !== -1)) {
              badgeKey = "white";
              break;
            }
          }
        }
        }
      }
      if (!badgeKey) return;
      var parent = textNode.parentNode;
      if (!parent) return;
      var cls = BADGES[badgeKey].cssClass;
      if (parent.querySelector && parent.querySelector("." + cls)) return;
      var span = document.createElement("span");
      span.innerHTML = badgeHTML(badgeKey);
      var badge = span.firstChild;
      if (badge) {
        parent.insertBefore(badge, textNode.nextSibling);
        added++;
      }
    });
    return added;
  }

  // Remplit les listes « Gouvernements », « Célébrités vérifiées »,
  // « Personnes historiques » (badge vert) et « Utilisateurs vérifiés »
  // (vides pour l'instant, sauf les 3 comptes historiques créés :
  // @AlbertEinstein, @NicolasTesla, @NapoleonBonaparte).
  function renderVerifiedLists() {
    if (typeof document === "undefined") return;
    var govList = document.querySelector("#gouvernements .verified-list");
    if (govList && !govList.querySelector("[data-verified-item]")) {
      WORLD_ORGANIZATION_ACCOUNTS.forEach(function (orgAcc) {
        var li = document.createElement("li");
        li.setAttribute("data-verified-item", "blue");
        li.textContent = orgAcc.handle + " ";
        var span = document.createElement("span");
        span.innerHTML = blueBadgeHTML();
        if (span.firstChild) li.appendChild(span.firstChild);
        govList.appendChild(li);
      });
      GOVERNMENT_ACCOUNTS.forEach(function (gov) {
        var li = document.createElement("li");
        li.setAttribute("data-verified-item", "blue");
        li.textContent = gov.handle + " ";
        var span = document.createElement("span");
        span.innerHTML = blueBadgeHTML();
        if (span.firstChild) li.appendChild(span.firstChild);
        govList.appendChild(li);
      });
    }
    var celebList = document.querySelector("#celebrites-verifiees .verified-list");
    if (celebList && !celebList.querySelector("[data-verified-item]")) {
      VERIFIED_CELEBRITIES.forEach(function (celeb) {
        var li = document.createElement("li");
        li.setAttribute("data-verified-item", "gold");
        li.textContent = celeb.handle + " ";
        var span = document.createElement("span");
        span.innerHTML = goldBadgeHTML();
        if (span.firstChild) li.appendChild(span.firstChild);
        celebList.appendChild(li);
      });
    }
    var histList = document.querySelector("#personnes-historiques .verified-list");
    if (histList && !histList.querySelector("[data-verified-item]")) {
      HISTORICAL_ACCOUNTS.forEach(function (acc) {
        var li = document.createElement("li");
        li.setAttribute("data-verified-item", "green");
        li.textContent = acc.handle + " — " + acc.name + " ";
        var span = document.createElement("span");
        span.innerHTML = greenBadgeHTML();
        if (span.firstChild) li.appendChild(span.firstChild);
        histList.appendChild(li);
      });
    }
    var userList = document.querySelector("#utilisateurs-verifies .verified-list");
    if (userList && !userList.querySelector("[data-verified-item]")) {
      VERIFIED_USERS.forEach(function (user) {
        var li = document.createElement("li");
        li.setAttribute("data-verified-item", "silver");
        li.textContent = user.handle + " ";
        var span = document.createElement("span");
        span.innerHTML = silverBadgeHTML();
        if (span.firstChild) li.appendChild(span.firstChild);
        userList.appendChild(li);
      });
    }
    var stdList = document.querySelector("#comptes-standards .verified-list");
    if (stdList && !stdList.querySelector("[data-verified-item]")) {
      STANDARD_ACCOUNTS.forEach(function (acc) {
        var li = document.createElement("li");
        li.setAttribute("data-verified-item", "white");
        li.textContent = acc.handle + " ";
        var span = document.createElement("span");
        span.innerHTML = whiteBadgeHTML();
        if (span.firstChild) li.appendChild(span.firstChild);
        stdList.appendChild(li);
      });
    }
  }

  // Quand un identifiant disponible est vérifié dans le formulaire
  // « Choisir votre identifiant », on affiche le badge blanc à côté
  // du message (c'est le badge de tout compte standard).
  function hookHandleForm() {
    if (typeof document === "undefined") return;
    var form = document.getElementById("handle-form");
    var out = document.getElementById("handle-message");
    if (!form || !out) return;
    form.addEventListener("submit", function () {
      setTimeout(function () {
        if (out.getAttribute("data-handle-status") === "ok" &&
            !out.querySelector(".badge-white")) {
          var span = document.createElement("span");
          span.innerHTML = " " + whiteBadgeHTML();
          if (span.firstChild) out.appendChild(span.firstChild);
        }
      }, 0);
    });
  }

  function renderCompanyCards() {
    if (typeof document === "undefined") return;
    var section = document.getElementById("compagnies");
    if (!section) return;
    var list = section.querySelector(".company-list");
    if (!list) return;
    if (list.querySelector(".company-card")) return; // déjà rendu
    COMPANY_ACCOUNTS.forEach(function (c) {
      var card = document.createElement("article");
      card.className = "company-card card";
      if (c.photo) {
        var photo = document.createElement("img");
        photo.className = "company-photo";
        photo.src = c.photo;
        photo.alt = "Photo de profil de " + c.name + " (" + c.handle + ")";
        photo.width = 96;
        photo.height = 96;
        photo.loading = "lazy";
        photo.onerror = function () { if (photo.parentNode) photo.parentNode.removeChild(photo); };
        card.appendChild(photo);
      }
      var name = document.createElement("h3");
      name.textContent = c.handle + " ";
      var badgeSpan = document.createElement("span");
      badgeSpan.innerHTML = diamondBadgeHTML();
      if (badgeSpan.firstChild) name.appendChild(badgeSpan.firstChild);
      card.appendChild(name);
      var dl = document.createElement("dl");
      dl.className = "profile-fields";
      var rows = [
        { fr: "Nom", en: "Name", v: c.name },
        { fr: "Type", en: "Type", v: lang() === "en" ? c.typeEn : c.typeFr },
        { fr: "Statut", en: "Status", v: lang() === "en" ? "The Fame Corporation product — Diamond badge" : "Produit de The Fame Corporation — Badge diamant" }
      ];
      rows.forEach(function (r) {
        var dt = document.createElement("dt");
        dt.textContent = lang() === "en" ? r.en : r.fr;
        var dd = document.createElement("dd");
        dd.textContent = r.v;
        dl.appendChild(dt);
        dl.appendChild(dd);
      });
      card.appendChild(dl);
      var link = document.createElement("p");
      link.className = "creator-links";
      var a = document.createElement("a");
      a.href = c.url;
      a.textContent = c.name;
      link.appendChild(a);
      card.appendChild(link);
      list.appendChild(card);
    });
  }

  var api = {
    BADGES: BADGES,
    BADGE_PRICES: BADGE_PRICES,
    getBadgePrice: getBadgePrice,
    priceLabel: priceLabel,
    formatCad: formatCad,
    STEVE_PRODUCTS: STEVE_PRODUCTS,
    getSteveProduct: getSteveProduct,
    isSteveProduct: isSteveProduct,
    priceForHandle: priceForHandle,
    priceLabelForHandle: priceLabelForHandle,
    COMPANY_ACCOUNTS: COMPANY_ACCOUNTS,
    STANDARD_ACCOUNTS_KEY: STANDARD_ACCOUNTS_KEY,
    GOVERNMENT_ACCOUNTS_KEY: GOVERNMENT_ACCOUNTS_KEY,
    VERIFIED_CELEBRITIES_KEY: VERIFIED_CELEBRITIES_KEY,
    VERIFIED_USERS_KEY: VERIFIED_USERS_KEY,
    badgeHTML: badgeHTML,
    diamondBadgeHTML: diamondBadgeHTML,
    goldBadgeHTML: goldBadgeHTML,
    silverBadgeHTML: silverBadgeHTML,
    blueBadgeHTML: blueBadgeHTML,
    greenBadgeHTML: greenBadgeHTML,
    whiteBadgeHTML: whiteBadgeHTML,
    getBadgeForHandle: getBadgeForHandle,
    getBadgeForName: getBadgeForName,
    getCompanyByHandle: getCompanyByHandle,
    WORLD_ORGANIZATION_NAMES: WORLD_ORGANIZATION_NAMES,
    WORLD_ORGANIZATION_ACCOUNTS_KEY: WORLD_ORGANIZATION_ACCOUNTS_KEY,
    isKnownWorldOrganization: isKnownWorldOrganization,
    isWorldOrganizationAccount: isWorldOrganizationAccount,
    addWorldOrganizationAccount: addWorldOrganizationAccount,
    getWorldOrganizationAccounts: getWorldOrganizationAccounts,
    isGovernmentAccount: isGovernmentAccount,
    addGovernmentAccount: addGovernmentAccount,
    getGovernmentAccounts: getGovernmentAccounts,
    HISTORICAL_ACCOUNTS_KEY: HISTORICAL_ACCOUNTS_KEY,
    isKnownHistoricalPerson: isKnownHistoricalPerson,
    isHistoricalAccount: isHistoricalAccount,
    getHistoricalAccount: getHistoricalAccount,
    addHistoricalAccount: addHistoricalAccount,
    getHistoricalAccounts: getHistoricalAccounts,
    isVerifiedCelebrity: isVerifiedCelebrity,
    addVerifiedCelebrity: addVerifiedCelebrity,
    getVerifiedCelebrities: getVerifiedCelebrities,
    isKnownSportsTeam: isKnownSportsTeam,
    addVerifiedSportsTeam: addVerifiedSportsTeam,
    isKnownProfessionalAthlete: isKnownProfessionalAthlete,
    addVerifiedAthlete: addVerifiedAthlete,
    isKnownPolitician: isKnownPolitician,
    addVerifiedPolitician: addVerifiedPolitician,
    isVerifiedUser: isVerifiedUser,
    addVerifiedUser: addVerifiedUser,
    getVerifiedUsers: getVerifiedUsers,
    isStandardAccount: isStandardAccount,
    addStandardAccount: addStandardAccount,
    getStandardAccounts: getStandardAccounts,
    isAvailableHandle: isAvailableHandle,
    displayHandle: displayHandle,
    addBadges: addBadges,
    renderCompanyCards: renderCompanyCards,
    renderVerifiedLists: renderVerifiedLists,
    hookHandleForm: hookHandleForm
  };

  if (typeof window !== "undefined") window.XchanGeBadges = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", function () {
      loadVerifiedUsers();
      loadVerifiedCelebrities();
      loadGovernmentAccounts();
      loadWorldOrganizationAccounts();
      loadHistoricalAccounts();
      loadStandardAccounts();
      renderCompanyCards();
      renderVerifiedLists();
      hookHandleForm();
      addBadges(document.body);
    });
  }
})();
