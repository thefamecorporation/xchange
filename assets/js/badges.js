/* XchanGe — Système de badges.
   - Steve, compte créateur @SteveFame = badge DIAMANT (◆).
   - Les compagnies / entreprises vérifiées (hors produits de The Fame Corporation) = badge OR (★).
   - Tous les comptes reliés aux produits de The Fame Corporation = badge DIAMANT (◆),
     gratuitement (ordre de Steve, 7 déc. 2026) : leurs posts sont vus par tous.
   - Le badge PLATINE (✪) — ordre de Steve, 8 déc. 2026 : 34,99 $ CA / mois
     (349,90 $ CA / an), disponible pour tous, entre Or (19,99 $) et Diamant
     (49,99 $). Visibilité accrue : abonnés + Pour vous et Tendances pour
     tout le monde, classé au-dessus de l'or dans le fil (poids 85, Or 70,
     Diamant 100 — voir xchange-feed-algorithm.js, BADGE_REACH). Aucun
     paiement branché : aucun achat possible pour l'instant.
   - Le badge + (badge « Plus ») — ordre de Steve, 8 déc. 2026 : 4,99 $
     CA / mois (49,90 $ CA / an), le badge payant le moins cher,
     disponible pour tous. Visibilité au-dessus du badge blanc gratuit,
     en dessous de l'argent (9,99 $) : poids 25 dans le fil (Blanc 10,
     Argent 40 — voir xchange-feed-algorithm.js, BADGE_REACH). Aucun
     paiement branché : aucun achat possible pour l'instant.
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
   Le badge s'affiche sur le profil du compte et relié à son
   IDENTIFIANT seulement, partout où il apparaît sur XchanGe
   (8 déc. 2026, Steve, capture 6692_41_arjd.jpg) : jamais après le
   nom. Un CERCLE à la couleur du badge avec « XG » dedans, suivi
   du libellé (bilingue FR/EN). Le cercle est
   un <span class="badge-xg">, le libellé un <span class="badge-label"> :
   la bascule FR/EN ne touche que le libellé, jamais le cercle.
   Note : les identifiants de célébrités sont bloqués pour les autres,
   donc le badge or ne s'applique qu'aux célébrités vérifiées
   par XchanGe / Steve. Un identifiant bloqué ou réservé ne reçoit
   aucun badge blanc : le badge blanc ne s'applique qu'aux comptes
   standards dont l'identifiant est disponible.
   Demande de vérification / déblocage (ordre de Steve, 8 déc. 2026) :
   les personnes et les compagnies soumettent leur demande par courriel
   à famesoftwaresupport@gmail.com ; le message de refus (handles-reserves.js,
   checkHandle) indique cette adresse. Aucun identifiant bloqué remis sans
   vérification approuvée par le compte créateur de Steve — et Steve
   vérifie LUI-MÊME chaque identifiant bloqué (ordre de Steve,
   8 déc. 2026) : jamais par un tiers, jamais automatiquement.
   Comptes LOCAUX (démo) : les profils sont affichés, mais il n'existe
   pas encore de vrais comptes serveur. Aucun mot de passe, aucun
   secret, aucune information sensible dans ce fichier.
   PRODUITS DE STEVE — BADGE DIAMANT GRATUIT (7 déc. 2026, ordre de
   Steve) : tous les comptes reliés aux produits de The Fame Corporation
   / Fame Software / R3R Production / XchanGe portent le badge DIAMANT,
   gratuitement. Voir STEVE_PRODUCTS, isSteveProduct() et priceForHandle() :
   le prix public (BADGE_PRICES) s'applique aux autres comptes seulement. Voir STEVE_PRODUCTS, isSteveProduct() et priceForHandle() :
   le prix public (BADGE_PRICES) s'applique aux autres comptes seulement.
   @JanieClermont — BADGE DIAMANT GRATUIT À VIE (8 déc. 2026, ordre de
   Steve) : identifiant bloqué et réservé à Janie Clermont
   (handles-reserves.js, genre "diamond_free"). À son inscription,
   Steve confirmera lui-même que c'est bien elle, puis le badge
   diamant lui est remis gratuitement, à vie — jamais facturé,
   jamais expiré. Voir FREE_DIAMOND_FOREVER, isFreeDiamondForever()
   et priceForHandle() : le diamant est à 0 $ pour elle, pour
   toujours. Aucune remise sans la confirmation de Steve lui-même.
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
    platinum: {
      key: "platinum",
      symbol: "✪",
      labelFr: "Platine",
      labelEn: "Platinum",
      titleFr: "Badge platine — visibilité accrue, entre Or et Diamant",
      titleEn: "Platinum badge — increased visibility, between Gold and Diamond",
      cssClass: "badge-platinum"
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
    // Couleur du badge + : NOIR (ordre de Steve, 8 déc. 2026 — remplace le
    // rose #ff9ebb). Styles dans fame.css : pastille XG noire, « XG » blanc,
    // bordure blanche ; libellé/bordure blancs pour rester lisibles sur le
    // fond noir du site (un noir sur noir serait invisible).
    plus: {
      key: "plus",
      symbol: "+",
      labelFr: "Plus",
      labelEn: "Plus",
      titleFr: "Badge + — visibilité accrue, au-dessus du standard",
      titleEn: "Plus badge — increased visibility, above standard",
      cssClass: "badge-plus"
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
  // - Platine disponible pour tous — prix public fixé par Steve le 8 déc. 2026 :
  //   34,99 $ CA / mois (349,90 $ CA / an, 10 mois payés, 2 mois offerts).
  //   Avantage : visibilité accrue, entre Or et Diamant — abonnés + Pour
  //   vous et Tendances pour tout le monde, classé au-dessus de l'or
  //   (poids 85, Or 70, Diamant 100).
  // - Badge + disponible pour tous — prix public fixé par Steve le 8 déc. 2026 :
  //   4,99 $ CA / mois (49,90 $ CA / an, 10 mois payés, 2 mois offerts).
  //   Le badge payant le moins cher. Avantage : visibilité au-dessus du
  //   blanc gratuit, en dessous de l'argent (poids 25, Blanc 10, Argent 40).
  // - Blanc gratuit, inclus avec tout compte standard.
  // - PRODUITS DE STEVE GRATUITS : les prix ci-dessus s'appliquent aux
  //   autres comptes seulement. Pour un produit de Steve (voir
  //   STEVE_PRODUCTS / priceForHandle), le badge est gratuit, quel que
  //   soit son niveau (diamant, or, argent, bleu, blanc).
  var BADGE_PRICES = {
    diamond: { key: "diamond", monthlyCad: 49.99, annualCad: 499.90, forSale: true,
      noteFr: "Disponible pour tous — 49,99 $ CA / mois. Gratuit pour les produits de The Fame Corporation. Avantage : vos posts sont vus par tous.",
      noteEn: "Available to everyone — $49.99 CAD / month. Free for The Fame Corporation products. Benefit: your posts are seen by everyone." },
    platinum: { key: "platinum", monthlyCad: 34.99, annualCad: 349.90, forSale: true,
      noteFr: "Disponible pour tous — 34,99 $ CA / mois. Avantage : visibilité accrue, entre Or et Diamant — abonnés + Pour vous et Tendances pour tout le monde, classé au-dessus de l'or.",
      noteEn: "Available to everyone — $34.99 CAD / month. Benefit: increased visibility, between Gold and Diamond — followers + For you and Trending for everyone, ranked above Gold." },
    gold: { key: "gold", monthlyCad: 19.99, annualCad: 199.90, forSale: true,
      noteFr: "Compagnie ou célébrité vérifiée — vérification par Steve.",
      noteEn: "Verified company or celebrity — verification by Steve." },
    silver: { key: "silver", monthlyCad: 9.99, annualCad: 99.90, forSale: true,
      noteFr: "Utilisateur vérifié.",
      noteEn: "Verified user." },
    plus: { key: "plus", monthlyCad: 4.99, annualCad: 49.90, forSale: true,
      noteFr: "Disponible pour tous — 4,99 $ CA / mois. Le badge payant le moins cher. Avantage : visibilité au-dessus du blanc gratuit, en dessous de l'argent.",
      noteEn: "Available to everyone — $4.99 CAD / month. The cheapest paid badge. Benefit: visibility above the free white badge, below silver." },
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

  // --- Badge diamant gratuit À VIE — @JanieClermont (8 déc. 2026) ---
  // Ordre de Steve : identifiant bloqué et réservé à Janie Clermont ;
  // à son inscription, Steve confirme lui-même que c'est bien elle,
  // puis le badge diamant lui est remis gratuitement, à vie.
  // Le badge ne s'applique qu'après vérification approuvée par Steve
  // lui-même (XchanGeHandles.isVerifiedHandle) — jamais avant.
  var FREE_DIAMOND_FOREVER = [
    { handle: "janieclermont", display: "@JanieClermont", name: "Janie Clermont", badge: "diamond", badgeFree: true, freeForever: true,
      noteFr: "Badge diamant gratuit à vie — Steve confirme lui-même l'identité après l'inscription.",
      noteEn: "Free diamond badge for life — Steve confirms the identity himself after sign-up." }
  ];

  function getFreeDiamondForever(handleOrName) {
    var norm = normalize(handleOrName);
    if (!norm) return null;
    for (var i = 0; i < FREE_DIAMOND_FOREVER.length; i++) {
      if (FREE_DIAMOND_FOREVER[i].handle === norm ||
          normalize(FREE_DIAMOND_FOREVER[i].name) === norm) return FREE_DIAMOND_FOREVER[i];
    }
    return null;
  }

  function isFreeDiamondForever(handleOrName) { return !!getFreeDiamondForever(handleOrName); }

  // Vrai seulement après vérification approuvée par Steve lui-même.
  function isFreeDiamondForeverVerified(handleOrName) {
    if (!isFreeDiamondForever(handleOrName)) return false;
    if (typeof window !== "undefined" && window.XchanGeHandles &&
        typeof window.XchanGeHandles.isVerifiedHandle === "function") {
      return window.XchanGeHandles.isVerifiedHandle(handleOrName);
    }
    return false;
  }

  // --- COMPTES SUPPORT (ordre de Steve, 8 déc. 2026) ---
  // Un compte Support par application + Fame Software, badge DIAMANT
  // gratuit (produits de The Fame Corporation). Boîte de messages
  // 100 % auto-gérée par OMEGA AI (xchange-support.js v1.0.0) :
  // @XchanGeSupport comme @FameSoftwareSupport, et un compte Support
  // pour chacune des 6 autres applications. Identifiants bloqués
  // (handles-reserves.js, genre « support »), jamais remis.
  var SUPPORT_ACCOUNTS = [
    { handle: "famesoftwaresupport", display: "@FameSoftwareSupport", name: "Fame Software Support", app: "famesoftware", appName: "Fame Software", badge: "diamond", badgeFree: true, photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/fame-software.png", managedBy: "OMEGA AI", autoManaged: true },
    { handle: "xchangesupport", display: "@XchanGeSupport", name: "XchanGe Support", app: "xchange", appName: "XchanGe", badge: "diamond", badgeFree: true, photo: "assets/img/xchange-logo.webp", managedBy: "OMEGA AI", autoManaged: true },
    { handle: "relaysupport", display: "@RelaySupport", name: "Relay Support", app: "relay", appName: "Relay", badge: "diamond", badgeFree: true, photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/relay-hd-1080.png", managedBy: "OMEGA AI", autoManaged: true },
    { handle: "omegaaisupport", display: "@OmegaAISupport", name: "OMEGA AI Support", app: "omega-ai", appName: "OMEGA AI", badge: "diamond", badgeFree: true, photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/omega-ai-hd-1080.png", managedBy: "OMEGA AI", autoManaged: true },
    { handle: "marketpulsesupport", display: "@MarketPulseSupport", name: "MarketPulse Support", app: "marketpulse", appName: "MarketPulse", badge: "diamond", badgeFree: true, photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/marketpulse-hd-1080.png", managedBy: "OMEGA AI", autoManaged: true },
    { handle: "businessultimumsupport", display: "@BusinessUltimumSupport", name: "Business Ultimum Support", app: "business-ultimum", appName: "Business Ultimum", badge: "diamond", badgeFree: true, photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/business-ultimum-hd-1080.png", managedBy: "OMEGA AI", autoManaged: true },
    { handle: "bunkersoszetasupport", display: "@BunkersOSZetaSupport", name: "Bunkers OS Zeta Support", app: "bunkers-os-zeta", appName: "Bunkers OS Zeta", badge: "diamond", badgeFree: true, photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/bunkers-os.jpg", managedBy: "OMEGA AI", autoManaged: true },
    { handle: "wb1support", display: "@WB1Support", name: "WB1 Support", app: "wb1", appName: "WB1", badge: "diamond", badgeFree: true, photo: "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/wb1.jpg", managedBy: "OMEGA AI", autoManaged: true }
  ];

  function getSupportAccount(handleOrApp) {
    var norm = normalize(handleOrApp);
    if (!norm) return null;
    for (var i = 0; i < SUPPORT_ACCOUNTS.length; i++) {
      if (SUPPORT_ACCOUNTS[i].handle === norm || normalize(SUPPORT_ACCOUNTS[i].app) === norm ||
          normalize(SUPPORT_ACCOUNTS[i].name) === norm) return SUPPORT_ACCOUNTS[i];
    }
    return null;
  }

  function isSupportAccount(handleOrApp) { return !!getSupportAccount(handleOrApp); }

  function supportHandleForApp(app) {
    var a = getSupportAccount(app);
    return a ? a.display : null;
  }

  // Prix d'un badge pour un identifiant donné : 0 $ / Gratuit pour un
  // produit de Steve, prix public (BADGE_PRICES) pour les autres comptes.
  function priceForHandle(handle, badgeKey, period) {
    if (isFreeDiamondForever(handle)) {
      return { key: badgeKey, monthlyCad: 0, annualCad: 0, forSale: false, freeForLife: true,
        noteFr: "Gratuit à vie — badge diamant offert à @JanieClermont (ordre de Steve, 8 déc. 2026), jamais facturé, jamais expiré.",
        noteEn: "Free for life — diamond badge given to @JanieClermont (Steve's order, 8 Dec. 2026), never charged, never expires." };
    }
    if (isSupportAccount(handle)) {
      return { key: badgeKey, monthlyCad: 0, annualCad: 0, forSale: false, freeSupportAccount: true,
        noteFr: "Gratuit — compte Support officiel, badge diamant. Boîte 100 % gérée par OMEGA AI.",
        noteEn: "Free — official Support account, diamond badge. Inbox 100% managed by OMEGA AI." };
    }
    if (isSteveProduct(handle)) {
      return { key: badgeKey, monthlyCad: 0, annualCad: 0, forSale: false, freeForSteveProduct: true,
        noteFr: "Gratuit — produit de Steve (The Fame Corporation / Fame Software / R3R Production / XchanGe), badge diamant.",
        noteEn: "Free — Steve's product (The Fame Corporation / Fame Software / R3R Production / XchanGe), diamond badge." };
    }
    return getBadgePrice(badgeKey);
  }

  function priceLabelForHandle(handle, badgeKey, period) {
    if (isFreeDiamondForever(handle)) return lang() === "en" ? "Free for life" : "Gratuit à vie";
    if (isSupportAccount(handle)) return lang() === "en" ? "Free" : "Gratuit";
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

  // Comptes Platine — badge platine (✪), 34,99 $ CA / mois (ordre de
  // Steve, 8 déc. 2026). Disponible pour tous : un compte standard,
  // un utilisateur vérifié ou une célébrité vérifiée peut passer au
  // platine pour une visibilité accrue (entre Or et Diamant). Aucun
  // compte platine pour l'instant : la liste est vide, et c'est
  // affiché tel quel sur le site (aucun faux compte inventé). Aucun
  // paiement n'est branché : l'ajout à cette liste devra être fait
  // côté serveur (par Steve / XchanGe) après l'achat, avant toute
  // mise en ligne réelle ; ici, la liste locale sert de démonstration
  // du système de badges.
  var PLATINUM_ACCOUNTS_KEY = "xchange-platinum-accounts-v1";
  var PLATINUM_ACCOUNTS = [];

  function loadPlatinumAccounts() {
    try {
      var raw = localStorage.getItem(PLATINUM_ACCOUNTS_KEY);
      if (raw) PLATINUM_ACCOUNTS = JSON.parse(raw) || [];
    } catch (e) { PLATINUM_ACCOUNTS = []; }
  }

  function savePlatinumAccounts() {
    try { localStorage.setItem(PLATINUM_ACCOUNTS_KEY, JSON.stringify(PLATINUM_ACCOUNTS)); } catch (e) {}
  }

  function isPlatinumAccount(handle) {
    var norm = normalize(handle);
    if (!norm) return false;
    for (var i = 0; i < PLATINUM_ACCOUNTS.length; i++) {
      if (normalize(PLATINUM_ACCOUNTS[i].handle) === norm) return true;
    }
    return false;
  }

  // Démo locale seulement : ajoute un compte platine (badge ✪).
  // Refusé si l'identifiant porte déjà le diamant (produit de Steve,
  // créateur), le bleu (gouvernement / organisation mondiale) ou le
  // vert (personne historique décédée) : ces badges d'identité
  // priment sur le platine, qui est un niveau de visibilité payant.
  // Un compte or ou argent peut passer au platine : le platine
  // remplace alors son badge (visibilité supérieure).
  function addPlatinumAccount(handle, name) {
    var norm = normalize(handle);
    if (!norm || norm.length < 3) return null;
    if (getSteveProduct(handle) || getCompanyByHandle(handle)) return null;
    if (isWorldOrganizationAccount(handle) || isGovernmentAccount(handle)) return null;
    if (isHistoricalAccount(handle)) return null;
    if (isPlatinumAccount(handle)) return null;
    var acc = { handle: "@" + rawHandle(handle), normalizedHandle: norm, name: name || "", badge: "platinum", verified: true };
    PLATINUM_ACCOUNTS.push(acc);
    savePlatinumAccounts();
    return acc;
  }

  function getPlatinumAccounts() { return PLATINUM_ACCOUNTS.slice(); }

  // Comptes + (badge « Plus ») — 4,99 $ CA / mois (ordre de Steve,
  // 8 déc. 2026). Le badge payant le moins cher, disponible pour
  // tous : un compte standard passe au badge + pour une visibilité
  // au-dessus du blanc gratuit, en dessous de l'argent. Aucun
  // compte + pour l'instant : la liste est vide, et c'est affiché
  // tel quel sur le site (aucun faux compte inventé). Aucun
  // paiement n'est branché : l'ajout à cette liste devra être fait
  // côté serveur (par Steve / XchanGe) après l'achat, avant toute
  // mise en ligne réelle ; ici, la liste locale sert de démonstration
  // du système de badges.
  var PLUS_ACCOUNTS_KEY = "xchange-plus-accounts-v1";
  var PLUS_ACCOUNTS = [];

  function loadPlusAccounts() {
    try {
      var raw = localStorage.getItem(PLUS_ACCOUNTS_KEY);
      if (raw) PLUS_ACCOUNTS = JSON.parse(raw) || [];
    } catch (e) { PLUS_ACCOUNTS = []; }
  }

  function savePlusAccounts() {
    try { localStorage.setItem(PLUS_ACCOUNTS_KEY, JSON.stringify(PLUS_ACCOUNTS)); } catch (e) {}
  }

  function isPlusAccount(handle) {
    var norm = normalize(handle);
    if (!norm) return false;
    for (var i = 0; i < PLUS_ACCOUNTS.length; i++) {
      if (normalize(PLUS_ACCOUNTS[i].handle) === norm) return true;
    }
    return false;
  }

  // Démo locale seulement : ajoute un compte + (badge « Plus »).
  // Refusé si l'identifiant porte déjà un badge supérieur (diamant,
  // platine, or, bleu, vert ou argent) : le badge + ne s'applique
  // qu'aux comptes standards, au-dessus du blanc gratuit.
  function addPlusAccount(handle, name) {
    var norm = normalize(handle);
    if (!norm || norm.length < 3) return null;
    if (hasUpperBadge(handle)) return null;
    if (isPlusAccount(handle)) return null;
    var acc = { handle: "@" + rawHandle(handle), normalizedHandle: norm, name: name || "", badge: "plus", verified: true };
    PLUS_ACCOUNTS.push(acc);
    savePlusAccounts();
    return acc;
  }

  function getPlusAccounts() { return PLUS_ACCOUNTS.slice(); }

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
  // Ces 15 comptes sont les comptes historiques de XchanGe ; ils ne
  // peuvent pas être pris par un autre utilisateur (identifiants bloqués).
  // Description du Petit Robert : chaque compte porte les champs
  // descriptionRobertFr / descriptionRobertEn (VIDES pour l'instant) et
  // robertRef (référence bibliographique). Le texte intégral du Petit
  // Robert des noms propres n'est pas consultable librement en ligne
  // (ouvrage imprimé ; édition numérique par abonnement ; exemplaire
  // Internet Archive en prêt contrôlé, compte requis) : les descriptions
  // exactes du dictionnaire seront copiées quand Steve fournira l'ouvrage
  // ou un accès. Rien n'est inventé, rien n'est attribué à tort au Robert :
  // les biographies actuelles viennent de Wikipedia / Britannica (sources
  // citées dans chaque compte).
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
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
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
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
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
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
      sources: ["https://en.wikipedia.org/wiki/Napoleon", "https://www.britannica.com/biography/Napoleon-I"] },
    { handle: "@CharlesDeGaulle", normalizedHandle: "charlesdegaulle", name: "Charles de Gaulle",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "22 November 1890, Lille", died: "9 November 1970, Colombey-les-Deux-Églises (aged 79)",
      knownForFr: "Général et homme d'État français, chef de la France libre (1940-1944), président de la République (1959-1969), fondateur de la Ve République.",
      knownForEn: "French general and statesman, leader of Free France (1940-1944), President of the Republic (1959-1969), founder of the Fifth Republic.",
      birthplace: "Lille, France",
      occupationFr: "Général et homme d'État",
      occupationEn: "General and statesman",
      achievementsFr: ["Chef de la France libre (1940-1944)", "Appel du 18 juin 1940", "Président du Gouvernement provisoire (1944-1946)", "Fondateur de la Ve République (1958)", "Président de la République (1959-1969)", "Retrait de la France du commandement intégré de l'OTAN (1966)"],
      achievementsEn: ["Leader of Free France (1940-1944)", "Appeal of 18 June 1940", "Chairman of the Provisional Government (1944-1946)", "Founder of the Fifth Republic (1958)", "President of the Republic (1959-1969)", "Withdrawal of France from NATO's integrated command (1966)"],
      bioFr: "Général et homme d'État français, il mène la France libre contre l'Allemagne nazie et le régime de Vichy pendant la Seconde Guerre mondiale, puis préside le Gouvernement provisoire de 1944 à 1946. Rappelé en 1958, il fonde la Ve République et en devient le premier président, de 1959 à 1969.",
      bioEn: "French general and statesman, he led Free France against Nazi Germany and the Vichy regime during World War II, then chaired the Provisional Government from 1944 to 1946. Recalled in 1958, he founded the Fifth Republic and became its first president, serving from 1959 to 1969.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/9/9d/De_Gaulle-OWI_%28cropped%29_%28c%29%282%29.jpg",
      photoCredit: "Portrait 1942, domaine public (Wikimedia Commons).",
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
      sources: ["https://en.wikipedia.org/wiki/Charles_de_Gaulle", "https://www.britannica.com/biography/Charles-de-Gaulle"] },
    { handle: "@MargaretThatcher", normalizedHandle: "margaretthatcher", name: "Margaret Thatcher",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "13 October 1925, Grantham", died: "8 April 2013, London (aged 87)",
      knownForFr: "Femme d'État britannique, Première ministre du Royaume-Uni (1979-1990), première femme à occuper ce poste, « Dame de fer ».",
      knownForEn: "British stateswoman, Prime Minister of the United Kingdom (1979-1990), first woman to hold the office, the 'Iron Lady'.",
      birthplace: "Grantham, Lincolnshire, England",
      occupationFr: "Première ministre",
      occupationEn: "Prime Minister",
      achievementsFr: ["Première femme Première ministre du Royaume-Uni (1979-1990)", "Plus long mandat de Premier ministre du XXe siècle", "Politiques du thatchérisme (privatisations, déréglementation)", "Guerre des Malouines (1982)", "Cheffe du Parti conservateur (1975-1990)"],
      achievementsEn: ["First woman Prime Minister of the United Kingdom (1979-1990)", "Longest-serving British prime minister of the 20th century", "Thatcherism (privatisation, deregulation)", "Falklands War (1982)", "Leader of the Conservative Party (1975-1990)"],
      bioFr: "Femme d'État britannique, Première ministre du Royaume-Uni de 1979 à 1990 et cheffe du Parti conservateur de 1975 à 1990. Première femme à occuper le poste, elle est le Premier ministre britannique le plus longtemps en fonction au XXe siècle. Ses politiques, connues sous le nom de thatchérisme, ont transformé l'économie britannique.",
      bioEn: "British stateswoman, Prime Minister of the United Kingdom from 1979 to 1990 and Leader of the Conservative Party from 1975 to 1990. She was the first woman to hold the office and the longest-serving British prime minister of the 20th century. Her policies, known as Thatcherism, transformed the British economy.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/3/3d/Margaret_Thatcher_stock_portrait_%28cropped%29.jpg",
      photoCredit: "Portrait officiel, domaine public (Wikimedia Commons).",
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
      sources: ["https://en.wikipedia.org/wiki/Margaret_Thatcher", "https://www.britannica.com/biography/Margaret-Thatcher"] },
    { handle: "@JohnAMacdonald", normalizedHandle: "johnamacdonald", name: "John A. Macdonald",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "11 January 1815, Glasgow", died: "6 June 1891, Ottawa (aged 76)",
      knownForFr: "Homme d'État canadien, premier Premier ministre du Canada (1867-1873 et 1878-1891), figure dominante de la Confédération canadienne.",
      knownForEn: "Canadian statesman, first prime minister of Canada (1867-1873 and 1878-1891), dominant figure of Canadian Confederation.",
      birthplace: "Glasgow, Scotland",
      occupationFr: "Premier ministre du Canada",
      occupationEn: "Prime Minister of Canada",
      achievementsFr: ["Premier Premier ministre du Canada (1867-1873, 1878-1891)", "Figure dominante de la Confédération canadienne (1867)", "Politique nationale (tarifs protecteurs)", "Chemin de fer Canadien Pacifique", "Carrière politique de près d'un demi-siècle"],
      achievementsEn: ["First prime minister of Canada (1867-1873, 1878-1891)", "Dominant figure of Canadian Confederation (1867)", "National Policy (protective tariffs)", "Canadian Pacific Railway", "Political career spanning almost half a century"],
      bioFr: "Premier Premier ministre du Canada, en fonction de 1867 à 1873 puis de 1878 jusqu'à sa mort en 1891. Figure dominante de la Confédération canadienne, il a mené la construction du chemin de fer Canadien Pacifique et défini la Politique nationale.",
      bioEn: "First prime minister of Canada, serving from 1867 to 1873 and from 1878 until his death in 1891. He was the dominant figure of Canadian Confederation, led the building of the Canadian Pacific Railway and defined the National Policy.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/7/71/John_A_Macdonald_%28ca._1875%29.jpg",
      photoCredit: "Portrait vers 1875, domaine public (Wikimedia Commons).",
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
      sources: ["https://en.wikipedia.org/wiki/John_A._Macdonald", "https://www.britannica.com/biography/John-A-Macdonald"] },
    { handle: "@SamuelMorse", normalizedHandle: "samuelmorse", name: "Samuel Morse",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "27 April 1791, Charlestown", died: "2 April 1872, New York City (aged 80)",
      knownForFr: "Inventeur et peintre américain, co-inventeur du code Morse (1837) et du télégraphe électrique à un fil.",
      knownForEn: "American inventor and painter, co-developer of Morse code (1837) and the single-wire electric telegraph.",
      birthplace: "Charlestown, Massachusetts, United States",
      occupationFr: "Inventeur et peintre",
      occupationEn: "Inventor and painter",
      achievementsFr: ["Code Morse (1837)", "Télégraphe électrique à un fil", "Première ligne télégraphique Washington-Baltimore (1844)", "Premier message télégraphique : « What hath God wrought » (1844)", "Peintre portraitiste reconnu avant ses inventions"],
      achievementsEn: ["Morse code (1837)", "Single-wire electric telegraph", "First telegraph line, Washington-Baltimore (1844)", "First telegraph message: 'What hath God wrought' (1844)", "Acclaimed portrait painter before his inventions"],
      bioFr: "Inventeur et peintre américain. Après s'être fait une réputation de portraitiste, il contribue, au milieu de sa vie, à l'invention du télégraphe électrique à un fil. Il est co-inventeur du code Morse en 1837 et aide à développer l'usage commercial de la télégraphie.",
      bioEn: "American inventor and painter. After establishing his reputation as a portrait painter, Morse, in his middle age, contributed to the invention of a single-wire telegraph system. He was a co-developer and the namesake of Morse code in 1837 and helped to develop the commercial use of telegraphy.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/e/ef/Samuel_Morse.jpg",
      photoCredit: "Portrait, domaine public (Wikimedia Commons).",
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
      sources: ["https://en.wikipedia.org/wiki/Samuel_Morse", "https://www.britannica.com/biography/Samuel-F-B-Morse"] },
    { handle: "@AlanTuring", normalizedHandle: "alanturing", name: "Alan Turing",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "23 June 1912, London", died: "7 June 1954, Wilmslow (aged 41)",
      knownForFr: "Mathématicien et logicien anglais, père de l'informatique théorique, machine de Turing (1936), déchiffrement d'Enigma à Bletchley Park.",
      knownForEn: "English mathematician and logician, father of theoretical computer science, Turing machine (1936), Enigma cryptanalysis at Bletchley Park.",
      birthplace: "London, England",
      occupationFr: "Mathématicien et logicien",
      occupationEn: "Mathematician and logician",
      achievementsFr: ["Machine de Turing (1936)", "Père de l'informatique théorique", "Déchiffrement d'Enigma à Bletchley Park pendant la Seconde Guerre mondiale", "Test de Turing (1950)", "Pardon royal (2013)"],
      achievementsEn: ["Turing machine (1936)", "Father of theoretical computer science", "Enigma cryptanalysis at Bletchley Park during World War II", "Turing test (1950)", "Royal pardon (2013)"],
      bioFr: "Mathématicien et logicien anglais, largement considéré comme le père de l'informatique théorique. Il formalise les concepts d'algorithme et de calcul avec la machine de Turing et contribue au déchiffrement des messages Enigma à Bletchley Park pendant la Seconde Guerre mondiale.",
      bioEn: "English mathematician and logician widely regarded as the father of theoretical computer science. He formalised the concepts of algorithm and computation with the Turing machine, and his contributions to cryptanalysis helped the Allies decipher messages encrypted by the German Enigma machine.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/c/ce/Alan_turing_header.jpg",
      photoCredit: "Portrait, domaine public (Wikimedia Commons).",
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
      sources: ["https://en.wikipedia.org/wiki/Alan_Turing", "https://www.britannica.com/biography/Alan-Turing"] },
    { handle: "@AdaLovelace", normalizedHandle: "adalovelace", name: "Ada Lovelace",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "10 December 1815, London", died: "27 November 1852, London (aged 36)",
      knownForFr: "Mathématicienne et écrivaine anglaise, première programmeuse informatique, travaux sur la machine analytique de Charles Babbage.",
      knownForEn: "English mathematician and writer, first computer programmer, work on Charles Babbage's Analytical Engine.",
      birthplace: "London, England",
      occupationFr: "Mathématicienne et écrivaine",
      occupationEn: "Mathematician and writer",
      achievementsFr: ["Premier algorithme destiné à une machine (1843)", "Travaux sur la machine analytique de Babbage", "Première à voir que la machine dépassait le calcul pur", "Considérée comme la première programmeuse informatique", "Langage de programmation Ada nommé en son honneur (1980)"],
      achievementsEn: ["First algorithm intended for a machine (1843)", "Work on Babbage's Analytical Engine", "First to see the machine had applications beyond pure calculation", "Considered the first computer programmer", "Ada programming language named in her honour (1980)"],
      bioFr: "Mathématicienne et écrivaine anglaise, connue pour son travail sur la machine analytique proposée par Charles Babbage. Elle est la première à reconnaître que la machine avait des applications au-delà du calcul pur et est souvent considérée comme la première programmeuse informatique.",
      bioEn: "English mathematician and writer chiefly known for work on Charles Babbage's proposed mechanical general-purpose computer, the Analytical Engine. She was the first to recognise the machine had applications beyond pure calculation and is often considered the first computer programmer.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/4/4c/Ada_Lovelace_daguerreotype_by_Antoine_Claudet_1843_-_cropped.png",
      photoCredit: "Daguerréotype par Antoine Claudet, 1843, domaine public (Wikimedia Commons).",
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
      sources: ["https://en.wikipedia.org/wiki/Ada_Lovelace", "https://www.britannica.com/biography/Ada-Lovelace"] },
    { handle: "@LouisXIV", normalizedHandle: "louisxiv", name: "Louis XIV",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "5 September 1638, Saint-Germain-en-Laye", died: "1 September 1715, Versailles (aged 76)",
      knownForFr: "Roi de France (1643-1715), le « Roi-Soleil », plus long règne de l'histoire (72 ans), Versailles, monarchie absolue.",
      knownForEn: "King of France (1643-1715), the 'Sun King', longest reign in history (72 years), Versailles, absolute monarchy.",
      birthplace: "Saint-Germain-en-Laye, France",
      occupationFr: "Roi de France",
      occupationEn: "King of France",
      achievementsFr: ["Roi de France de 1643 à 1715 (72 ans, plus long règne de l'histoire)", "Construction du château de Versailles", "Monarchie absolue : « L'État, c'est moi »", "Âge d'or de la culture française en Europe", "Expansion de l'empire colonial français"],
      achievementsEn: ["King of France from 1643 to 1715 (72 years, longest reign in history)", "Building of the Palace of Versailles", "Absolute monarchy: 'L'État, c'est moi'", "Golden age of French culture in Europe", "Expansion of the French colonial empire"],
      bioFr: "Louis XIV, dit le « Roi-Soleil », fut roi de France du 14 mai 1643 jusqu'à sa mort en 1715. Son règne de 72 ans est le plus long de l'histoire. Il fait de Versailles le centre du pouvoir, incarne la monarchie absolue et marque un âge d'or de la culture française en Europe.",
      bioEn: "Louis XIV, known as the 'Sun King', was King of France from 14 May 1643 until his death in 1715. He is the longest-reigning monarch in history, reigning for 72 years. He made Versailles the centre of power, embodied absolute monarchy and marked a golden age of French culture in Europe.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/5/5f/Louis_XIV_of_France.jpg",
      photoCredit: "Portrait par Hyacinthe Rigaud, 1701, domaine public (Wikimedia Commons).",
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
      sources: ["https://en.wikipedia.org/wiki/Louis_XIV", "https://www.britannica.com/biography/Louis-XIV"] },
    { handle: "@QueenVictoria", normalizedHandle: "queenvictoria", name: "Queen Victoria",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "24 May 1819, London", died: "22 January 1901, Isle of Wight (aged 81)",
      knownForFr: "Reine du Royaume-Uni (1837-1901), ère victorienne, impératrice des Indes (1876), expansion de l'Empire britannique.",
      knownForEn: "Queen of the United Kingdom (1837-1901), Victorian era, Empress of India (1876), expansion of the British Empire.",
      birthplace: "London, England",
      occupationFr: "Reine du Royaume-Uni",
      occupationEn: "Queen of the United Kingdom",
      achievementsFr: ["Reine du Royaume-Uni de 1837 à 1901 (63 ans)", "Ère victorienne : industrialisation et expansion de l'Empire britannique", "Impératrice des Indes (1876)", "Plus long règne britannique avant Élisabeth II", "Grand-mère de l'Europe par ses mariages dynastiques"],
      achievementsEn: ["Queen of the United Kingdom from 1837 to 1901 (63 years)", "Victorian era: industrialisation and expansion of the British Empire", "Empress of India (1876)", "Longest British reign before Elizabeth II", "Grandmother of Europe through dynastic marriages"],
      bioFr: "Reine du Royaume-Uni de Grande-Bretagne et d'Irlande du 20 juin 1837 jusqu'à sa mort en 1901. Son règne de 63 ans constitue l'ère victorienne, période de changement industriel, politique, scientifique et militaire, marquée par une grande expansion de l'Empire britannique.",
      bioEn: "Queen of the United Kingdom of Great Britain and Ireland from 20 June 1837 until her death in 1901. Her reign of 63 years constituted the Victorian era, a period of industrial, political, scientific and military change marked by a great expansion of the British Empire.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/e/e3/Queen_Victoria_by_Bassano.jpg",
      photoCredit: "Portrait par Alexander Bassano, 1882, domaine public (Wikimedia Commons).",
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
      sources: ["https://en.wikipedia.org/wiki/Queen_Victoria", "https://www.britannica.com/biography/Victoria-queen-of-United-Kingdom"] },
    { handle: "@ElizabethII", normalizedHandle: "elizabethii", name: "Elizabeth II",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "21 April 1926, London", died: "8 September 2022, Balmoral (aged 96)",
      knownForFr: "Reine du Royaume-Uni et des royaumes du Commonwealth (1952-2022), plus long règne britannique (70 ans).",
      knownForEn: "Queen of the United Kingdom and other Commonwealth realms (1952-2022), longest British reign (70 years).",
      birthplace: "London, England",
      occupationFr: "Reine du Royaume-Uni",
      occupationEn: "Queen of the United Kingdom",
      achievementsFr: ["Reine du Royaume-Uni de 1952 à 2022 (70 ans et 214 jours)", "Plus long règne de l'histoire britannique", "Reine de 15 royaumes à sa mort", "Cheffe du Commonwealth", "Jubilés d'argent, d'or, de diamant et de platine"],
      achievementsEn: ["Queen of the United Kingdom from 1952 to 2022 (70 years and 214 days)", "Longest reign in British history", "Queen of 15 realms at her death", "Head of the Commonwealth", "Silver, Golden, Diamond and Platinum Jubilees"],
      bioFr: "Reine du Royaume-Uni et des autres royaumes du Commonwealth du 6 février 1952 jusqu'à sa mort en 2022. Son règne de 70 ans et 214 jours est le plus long de l'histoire britannique et le plus long de toute reine régnante de l'histoire.",
      bioEn: "Queen of the United Kingdom and other Commonwealth realms from 6 February 1952 until her death in 2022. Her reign of 70 years and 214 days is the longest of any British monarch and the longest of any queen regnant in history.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/1/11/Queen_Elizabeth_II_official_portrait_for_1959_tour_%28retouched%29_%28cropped%29_%283-to-4_aspect_ratio%29.jpg",
      photoCredit: "Portrait officiel de la tournée de 1959, domaine public (Wikimedia Commons).",
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
      sources: ["https://en.wikipedia.org/wiki/Elizabeth_II", "https://www.britannica.com/biography/Elizabeth-II"] },
    { handle: "@Charlemagne", normalizedHandle: "charlemagne", name: "Charlemagne",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "2 April 748, Francia (date disputed)", died: "28 January 814, Aachen (aged 65)",
      knownForFr: "Roi des Francs (768), roi des Lombards (774), empereur (800), unificateur de l'Europe occidentale, Renaissance carolingienne.",
      knownForEn: "King of the Franks (768), King of the Lombards (774), Emperor (800), unifier of Western Europe, Carolingian Renaissance.",
      birthplace: "Francia (lieu de naissance incertain)",
      occupationFr: "Roi des Francs, empereur",
      occupationEn: "King of the Franks, Emperor",
      achievementsFr: ["Roi des Francs (768-814)", "Roi des Lombards (774)", "Couronné empereur par le pape Léon III (800)", "Unification de la majeure partie de l'Europe occidentale et centrale", "Renaissance carolingienne (écoles, écriture, culture)"],
      achievementsEn: ["King of the Franks (768-814)", "King of the Lombards (774)", "Crowned emperor by Pope Leo III (800)", "United most of Western and Central Europe", "Carolingian Renaissance (schools, script, culture)"],
      bioFr: "Roi des Francs à partir de 768, roi des Lombards à partir de 774 et empereur à partir de 800, Charlemagne unit la majeure partie de l'Europe occidentale et centrale. Il est le premier empereur reconnu à régner depuis l'Occident après la chute de l'Empire romain d'Occident, et son règne marque la Renaissance carolingienne.",
      bioEn: "King of the Franks from 768, King of the Lombards from 774, and Emperor from 800, Charlemagne united most of Western and Central Europe. He was the first recognised emperor to rule from the west after the fall of the Western Roman Empire, and his reign marked the Carolingian Renaissance.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/f/fb/Charlemagne_denier_Mayence_812_814.jpg",
      photoCredit: "Denier de Charlemagne, Mayence, 812-814 (Wikimedia Commons).",
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
      sources: ["https://en.wikipedia.org/wiki/Charlemagne", "https://www.britannica.com/biography/Charlemagne"] },
    { handle: "@CatherineTheGreat", normalizedHandle: "catherinethegreat", name: "Catherine the Great",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "21 April 1729, Stettin", died: "17 November 1796, Saint Petersburg (aged 67)",
      knownForFr: "Impératrice de Russie (1762-1796), siècle des Lumières en Russie, expansion de l'empire, fondation de l'Ermitage.",
      knownForEn: "Empress of Russia (1762-1796), Enlightenment in Russia, expansion of the empire, founding of the Hermitage.",
      birthplace: "Stettin, Prussia (now Szczecin, Poland)",
      occupationFr: "Impératrice de Russie",
      occupationEn: "Empress of Russia",
      achievementsFr: ["Impératrice de Russie de 1762 à 1796 (34 ans)", "Siècle des Lumières : villes, universités et théâtres nouveaux", "Expansion de l'Empire russe (Crimée, Pologne)", "Fondation du musée de l'Ermitage", "Correspondance avec Voltaire et Diderot"],
      achievementsEn: ["Empress of Russia from 1762 to 1796 (34 years)", "Enlightenment era: new cities, universities and theatres", "Expansion of the Russian Empire (Crimea, Poland)", "Founding of the Hermitage Museum", "Correspondence with Voltaire and Diderot"],
      bioFr: "Catherine II, dite Catherine la Grande, fut impératrice de Russie du 9 juillet 1762 jusqu'à sa mort en 1796. Son règne de plus de 34 ans voit une ère de prospérité pendant les Lumières : de nombreuses villes, universités et théâtres sont fondés, et l'Empire russe s'étend considérablement.",
      bioEn: "Catherine II, known as Catherine the Great, was Empress of Russia from 9 July 1762 until her death in 1796. Her reign of over 34 years saw an era of prosperity during the Enlightenment in which many new cities, universities and theatres were established, and the Russian Empire expanded greatly.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/7/72/Catherine_II_after_Roslin%2C_Rokotov_%281780s%2C_Kunsthistorisches_Museum%29.jpg",
      photoCredit: "Portrait d'après Alexander Roslin, années 1780, domaine public (Wikimedia Commons).",
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
      sources: ["https://en.wikipedia.org/wiki/Catherine_the_Great", "https://www.britannica.com/biography/Catherine-II"] },
    { handle: "@NicolausCopernicus", normalizedHandle: "nicolauscopernicus", name: "Nicolaus Copernicus",
      type: "historical", typeFr: "Personne historique", typeEn: "Historical person",
      badge: "green", verified: true, memorial: true,
      born: "19 February 1473, Toruń", died: "24 May 1543, Frombork (aged 70)",
      knownForFr: "Polymathe de la Renaissance, modèle héliocentrique de l'univers, De revolutionibus orbium coelestium (1543), révolution copernicienne.",
      knownForEn: "Renaissance polymath, heliocentric model of the universe, De revolutionibus orbium coelestium (1543), Copernican Revolution.",
      birthplace: "Toruń, Kingdom of Poland",
      occupationFr: "Astronome et polymathe",
      occupationEn: "Astronomer and polymath",
      achievementsFr: ["Modèle héliocentrique : le Soleil au centre de l'univers", "De revolutionibus orbium coelestium (1543)", "Révolution copernicienne et début de la révolution scientifique", "Travaux en mathématiques, économie et médecine", "Canon de la cathédrale de Frombork"],
      achievementsEn: ["Heliocentric model: the Sun at the centre of the universe", "De revolutionibus orbium coelestium (1543)", "Copernican Revolution and the start of the Scientific Revolution", "Work in mathematics, economics and medicine", "Canon of Frombork Cathedral"],
      bioFr: "Polymathe de la Renaissance, Nicolas Copernic formule un modèle de l'univers qui place le Soleil plutôt que la Terre au centre. La publication de son modèle dans De revolutionibus orbium coelestium, juste avant sa mort en 1543, déclenche la révolution copernicienne et marque un tournant de la révolution scientifique.",
      bioEn: "Renaissance polymath who formulated a model of the universe that placed the Sun rather than Earth at its center. The publication of Copernicus's model in his book De revolutionibus orbium coelestium, just before his death in 1543, was a major event in the history of science, triggering the Copernican Revolution.",
      photo: "https://upload.wikimedia.org/wikipedia/commons/e/e2/Nikolaus_Kopernikus_MOT.jpg",
      photoCredit: "Portrait, domaine public (Wikimedia Commons).",
      descriptionRobertFr: "",
      descriptionRobertEn: "",
      robertRef: "Le Petit Robert des noms propres, Alain Rey (dir.), Le Robert, éd. 2018 — description de l'entrée à compléter depuis l'ouvrage imprimé (texte intégral non consultable librement en ligne).",
      robertRefEn: "Le Petit Robert des noms propres, Alain Rey (ed.), Le Robert, 2018 ed. — entry description to be completed from the printed book (full text not freely available online).",
      sources: ["https://en.wikipedia.org/wiki/Nicolaus_Copernicus", "https://www.britannica.com/biography/Nicolaus-Copernicus"] }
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
  function platinumBadgeHTML() { return badgeHTML("platinum"); }
  function plusBadgeHTML() { return badgeHTML("plus"); }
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

  // Un identifiant porte déjà un badge supérieur (diamant, platine, or,
  // bleu, vert, argent ou +) ? Le badge blanc ne compte pas : un identifiant
  // disponible porte le blanc par défaut, et c'est justement ce qu'on
  // veut pouvoir remplacer par un badge supérieur.
  function hasUpperBadge(handle) {
    var b = getBadgeForHandle(handle);
    return b === "diamond" || b === "platinum" || b === "gold" || b === "blue" || b === "green" || b === "silver" || b === "plus";
  }

  // Badge d'un identifiant : "diamond" pour @SteveFame (créateur)
  // et pour tout compte relié à un produit de The Fame Corporation,
  // "platinum" pour un compte platine (34,99 $ / mois, visibilité
  // accrue entre Or et Diamant), "blue" pour un gouvernement,
  // "green" pour une personne historique décédée, "gold" pour une
  // célébrité vérifiée (hors produits de Steve), "silver" pour un
  // utilisateur vérifié, "plus" pour un compte + (4,99 $ / mois,
  // visibilité au-dessus du blanc gratuit, en dessous de l'argent),
  // "white" pour tout autre compte standard dont l'identifiant est
  // disponible, null si l'identifiant est bloqué, réservé ou invalide.
  // Priorité : le diamant (créateur / produits), le bleu et le vert
  // (badges d'identité) priment sur le platine ; le platine prime sur
  // l'or et l'argent ; l'argent prime sur le + ; le + prime sur le blanc.
  function getBadgeForHandle(handle) {
    if (typeof window !== "undefined" && window.XchanGeCreator &&
        typeof window.XchanGeCreator.isCreatorHandle === "function" &&
        window.XchanGeCreator.isCreatorHandle(handle)) {
      return "diamond";
    }
    if (normalize(handle) === "stevefame") return "diamond";
    if (isFreeDiamondForeverVerified(handle)) return "diamond";
    if (isSupportAccount(handle)) return "diamond";
    if (getSteveProduct(handle)) return "diamond";
    if (getCompanyByHandle(handle)) return "diamond";
    if (isWorldOrganizationAccount(handle)) return "blue";
    if (isGovernmentAccount(handle)) return "blue";
    if (isHistoricalAccount(handle)) return "green";
    if (isPlatinumAccount(handle)) return "platinum";
    if (isVerifiedCelebrity(handle)) return "gold";
    if (isVerifiedUser(handle)) return "silver";
    if (isPlusAccount(handle)) return "plus";
    if (isStandardAccount(handle)) return "white";
    if (isAvailableHandle(handle)) return "white";
    return null;
  }

  function getBadgeForName(name) {
    if (!name) return null;
    var norm = normalize(name);
    if (norm === "stevefame" || norm === "stevepronovost" || name === "Steve Fame") return "diamond";
    if (isFreeDiamondForeverVerified(name)) return "diamond";
    if (isSupportAccount(name)) return "diamond";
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
    for (var pl = 0; pl < PLATINUM_ACCOUNTS.length; pl++) {
      if (normalize(PLATINUM_ACCOUNTS[pl].name) === norm ||
          normalize(PLATINUM_ACCOUNTS[pl].handle) === norm) return "platinum";
    }
    for (var j = 0; j < VERIFIED_CELEBRITIES.length; j++) {
      if (normalize(VERIFIED_CELEBRITIES[j].name) === norm ||
          normalize(VERIFIED_CELEBRITIES[j].handle) === norm) return "gold";
    }
    for (var k = 0; k < VERIFIED_USERS.length; k++) {
      if (normalize(VERIFIED_USERS[k].name) === norm ||
          normalize(VERIFIED_USERS[k].handle) === norm) return "silver";
    }
    for (var pu = 0; pu < PLUS_ACCOUNTS.length; pu++) {
      if (normalize(PLUS_ACCOUNTS[pu].name) === norm ||
          normalize(PLUS_ACCOUNTS[pu].handle) === norm) return "plus";
    }
    for (var s = 0; s < STANDARD_ACCOUNTS.length; s++) {
      if (normalize(STANDARD_ACCOUNTS[s].name) === norm ||
          normalize(STANDARD_ACCOUNTS[s].handle) === norm) return "white";
    }
    if (norm.length >= 3 && isAvailableHandle(name)) return "white";
    return null;
  }

  // Ajoute le badge (diamant, or, bleu, argent ou blanc) à côté de
  // l'IDENTIFIANT seulement, partout où il apparaît dans la page
  // (8 déc. 2026, Steve, capture 6692_41_arjd.jpg) : jamais après
  // le nom. La pastille est insérée après le nœud de texte qui
  // mentionne l'identifiant — donc seulement quand la DERNIÈRE
  // mention d'un compte dans ce nœud est un identifiant (@xxx) :
  // un nom seul (« Steve Fame », « XchanGe », « The Fame
  // Corporation »…) ne reçoit plus de pastille, et une mention
  // d'identifiant suivie d'un nom non plus (la pastille tomberait
  // après le nom). Les en-têtes auteur des posts et des publicités
  // (.post, .xchange-ad-card) sont sautées : leur pastille est
  // rendue par fame.js / xchange-profile-edit.js / xchange-ads.js,
  // après l'identifiant, jamais après le nom. Les cartes de profil
  // gardent leur emplacement dédié sous l'identifiant.
  function addBadges(root) {
    if (typeof document === "undefined" || !root) return 0;
    var added = 0;
    /* Comptes connus, dans l'ordre de priorité d'avant (produits de
       Steve, compagnies, organisations mondiales, gouvernements,
       personnes historiques, célébrités, utilisateurs vérifiés,
       comptes standards) : en cas de mentions multiples dans le
       même nœud de texte, c'est la DERNIÈRE mention qui décide. */
    var accounts = [];
    function pushAccounts(list, badgeKey) {
      if (!list) return;
      for (var i = 0; i < list.length; i++) {
        var acc = list[i];
        if (!acc) continue;
        var handle = "";
        if (acc.normalizedHandle) handle = "@" + acc.normalizedHandle;
        else if (acc.handle) handle = acc.handle;
        else if (acc.display) handle = acc.display;
        if (handle && handle.charAt(0) !== "@") handle = "@" + handle;
        accounts.push({ handleLower: String(handle).toLowerCase(),
          name: acc.name || "", badge: badgeKey });
      }
    }
    pushAccounts(STEVE_PRODUCTS, "diamond");
    pushAccounts(COMPANY_ACCOUNTS, "diamond");
    pushAccounts(WORLD_ORGANIZATION_ACCOUNTS, "blue");
    pushAccounts(GOVERNMENT_ACCOUNTS, "blue");
    pushAccounts(HISTORICAL_ACCOUNTS, "green");
    pushAccounts(PLATINUM_ACCOUNTS, "platinum");
    pushAccounts(VERIFIED_CELEBRITIES, "gold");
    pushAccounts(VERIFIED_USERS, "silver");
    pushAccounts(PLUS_ACCOUNTS, "plus");
    pushAccounts(STANDARD_ACCOUNTS, "white");
    var walker = document.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */, null);
    var texts = [];
    var node;
    while ((node = walker.nextNode())) texts.push(node);
    texts.forEach(function (textNode) {
      var text = textNode.nodeValue || "";
      var parent0 = textNode.parentNode;
      if (!parent0) return;
      /* Profil (8 déc. 2026, Steve) : aucun badge à côté du nom ni de
         l'identifiant sur le profil — ni dans l'en-tête, ni dans les
         infos. Le badge reste sur les posts et les mentions. */
      if (parent0.closest && parent0.closest(".profile-hero-card")) return;
      /* Posts et publicités (8 déc. 2026, Steve) : leur pastille est
         rendue par le module qui rend l'en-tête auteur, après
         l'identifiant — jamais après le nom, jamais dans le texte. */
      if (parent0.closest && (parent0.closest(".post") || parent0.closest(".xchange-ad-card"))) return;
      var lower = text.toLowerCase();
      var lastHandle = null; /* { index, badge } : dernière mention @xxx */
      var lastNameIndex = -1; /* dernière mention d'un nom seul */
      for (var i = 0; i < accounts.length; i++) {
        var acc = accounts[i];
        if (acc.handleLower && acc.handleLower.length > 1) {
          var hi = lower.lastIndexOf(acc.handleLower);
          if (hi !== -1 && (lastHandle === null || hi >= lastHandle.index)) {
            lastHandle = { index: hi, badge: acc.badge };
          }
        }
        if (acc.name) {
          /* Un nom collé à un « @ » fait partie de l'identifiant
             (« @XchanGe » n'est pas une mention du nom « XchanGe »). */
          var from = 0;
          while (true) {
            var ni = text.indexOf(acc.name, from);
            if (ni === -1) break;
            if (ni === 0 || text.charAt(ni - 1) !== "@") {
              if (ni > lastNameIndex) lastNameIndex = ni;
            }
            from = ni + acc.name.length;
          }
        }
      }
      if (!lastHandle) return;
      /* La pastille tombe après le nœud de texte : elle n'est reliée
         à l'identifiant que si aucune mention de nom ne le suit
         dans ce nœud. */
      if (lastNameIndex !== -1 && lastNameIndex > lastHandle.index) return;
      var badgeKey = lastHandle.badge;
      var parent = textNode.parentNode;
      if (!parent) return;
      var cls = BADGES[badgeKey].cssClass;
      if (parent.querySelector && parent.querySelector("." + cls)) return;
      var span = document.createElement("span");
      span.innerHTML = badgeHTML(badgeKey);
      /* firstChild en navigateur ; repli childNodes[0] (mini-DOM de
         test, sans firstChild) — même résultat dans les deux cas. */
      var badge = span.firstChild || (span.childNodes && span.childNodes[0]);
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
    FREE_DIAMOND_FOREVER: FREE_DIAMOND_FOREVER,
    getFreeDiamondForever: getFreeDiamondForever,
    isFreeDiamondForever: isFreeDiamondForever,
    isFreeDiamondForeverVerified: isFreeDiamondForeverVerified,
    SUPPORT_ACCOUNTS: SUPPORT_ACCOUNTS,
    getSupportAccount: getSupportAccount,
    isSupportAccount: isSupportAccount,
    supportHandleForApp: supportHandleForApp,
    priceForHandle: priceForHandle,
    priceLabelForHandle: priceLabelForHandle,
    COMPANY_ACCOUNTS: COMPANY_ACCOUNTS,
    STANDARD_ACCOUNTS_KEY: STANDARD_ACCOUNTS_KEY,
    GOVERNMENT_ACCOUNTS_KEY: GOVERNMENT_ACCOUNTS_KEY,
    VERIFIED_CELEBRITIES_KEY: VERIFIED_CELEBRITIES_KEY,
    VERIFIED_USERS_KEY: VERIFIED_USERS_KEY,
    badgeHTML: badgeHTML,
    diamondBadgeHTML: diamondBadgeHTML,
    platinumBadgeHTML: platinumBadgeHTML,
    plusBadgeHTML: plusBadgeHTML,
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
    PLATINUM_ACCOUNTS_KEY: PLATINUM_ACCOUNTS_KEY,
    isPlatinumAccount: isPlatinumAccount,
    addPlatinumAccount: addPlatinumAccount,
    getPlatinumAccounts: getPlatinumAccounts,
    PLUS_ACCOUNTS_KEY: PLUS_ACCOUNTS_KEY,
    isPlusAccount: isPlusAccount,
    addPlusAccount: addPlusAccount,
    getPlusAccounts: getPlusAccounts,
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
      loadPlatinumAccounts();
      loadPlusAccounts();
      loadGovernmentAccounts();
      loadWorldOrganizationAccounts();
      loadHistoricalAccounts();
      loadStandardAccounts();
      renderCompanyCards();
      renderVerifiedLists();
      hookHandleForm();
      addBadges(document.body);
      // Bascule de langue : les cartes compagnies et les listes vérifiées sont
      // générées par JS — on les efface et on les re-rend dans la nouvelle
      // langue (les badges portent data-fr / data-en, les textes suivent
      // lang()). Les cartes historiques statiques de index.html sont déjà
      // bilingues via data-fr / data-en et suivent applyLang().
      document.addEventListener("fame-lang-changed", function () {
        document.querySelectorAll("#compagnies .company-card").forEach(function (el) {
          if (el.parentNode) el.parentNode.removeChild(el);
        });
        document.querySelectorAll("[data-verified-item]").forEach(function (el) {
          if (el.parentNode) el.parentNode.removeChild(el);
        });
        renderCompanyCards();
        renderVerifiedLists();
      });
    });
  }
})();
