/* XchanGe — Publicités des produits de The Fame Corporation, en rotation automatique.
   - 16 produits : The Fame Corporation, Fame Software, les 7 applications
     (Relay, OMEGA AI, MarketPulse, Business Ultimum, Bunkers OS Zeta, WB1,
     XchanGe), R3R Production et ses 6 artistes (Steve Fame, Fame Style,
     Chikas, El-Padré de la Cornus, King Cognac Bear, F.T.N.).
   - Chaque publicité est reliée à R3R Production : le lien principal de
     chaque carte pointe vers le portail du produit, et chaque carte porte
     le lien « R3R Production » vers https://thefamecorporation.github.io/r3rproduction/
   - ORGANIQUE SEULEMENT (décision de Steve, 6 déc. 2026) : aucune publicité
     payante, aucun paiement, aucune publicité payante, aucun suivi,
     aucun envoi au serveur. Les cartes défilent dans le fil XchanGe, en
     local, dans ce navigateur seulement.
   - Rotation automatique : une publicité chaque minute pile
     (60 000 ms), en boucle (1/16 → 16/16 → 1/16), alignée sur les
     minutes de l'horloge (:00) pour ne jamais dériver. Boutons Précédent / Suivant, Pause / Reprendre,
     pastilles de position. Pause automatique quand la souris survole la
     carte ou quand elle a le focus. Le texte alterne français / anglais à
     chaque publicité (FR, EN, FR, EN…) : la langue affichée est indiquée
     sur la carte (FR / EN).
   - Chaque publicité a son image (assets/img/ads/<produit>/ad1.jpg … ad5.jpg),
     son slogan FR/EN et sa langue (FR, EN, FR, EN, FR par produit).
   - Chaque publicité porte le badge du produit (cercle XG à la couleur du
     badge) — et les badges des produits de Steve sont GRATUITS (voir
     badges.js : isSteveProduct / priceForHandle). Aucun prix de badge
     n'est facturé aux produits de Steve.
   - Chaque publicité porte en haut, comme un post, la photo de
     profil, le nom et l'identifiant de son annonceur (8 déc. 2026) —
     résolus depuis les produits de Steve (badges.js) ; l'identifiant
     n'apparaît plus seul en bas de la carte.
   - Aucune donnée inventée : pas de chiffres d'audience, pas de prix de
     vente, pas d'affirmation non sourcée. Les descriptions reprennent
     seulement ce qui est déjà affiché sur les portails.
   - Démo locale seulement : aucune donnée envoyée, tout reste dans ce
     navigateur. Fond noir seulement (styles dans fame.css). Bilingue FR/EN. */
(function () {
  "use strict";

  var R3R_URL = "https://thefamecorporation.github.io/r3rproduction/";
  var ROTATION_MS = 60000; // 1 minute pile par publicité (60 000 ms).

  var ADS = [
    {
      id: "thefamecorporation-ad1", product: "The Fame Corporation",
      handle: "@TheFameCorporation", badge: "gold",
      url: "https://thefamecorporation.github.io/thefamecorporation/", image: "assets/img/ads/thefamecorporation/ad1.jpg", lang: "fr",
      titleFr: "The Fame Corporation", titleEn: "The Fame Corporation",
      textFr: "Le groupe qui réunit musique, logiciels et label.", textEn: "The group that brings music, software and label together.",
      ctaFr: "Découvrir le groupe", ctaEn: "Discover the group"
    },
    {
      id: "thefamecorporation-ad2", product: "The Fame Corporation",
      handle: "@TheFameCorporation", badge: "gold",
      url: "https://thefamecorporation.github.io/thefamecorporation/", image: "assets/img/ads/thefamecorporation/ad2.jpg", lang: "en",
      titleFr: "The Fame Corporation", titleEn: "The Fame Corporation",
      textFr: "Fondé en août 2017 à Trois-Rivières.", textEn: "Founded in August 2017 in Trois-Rivières.",
      ctaFr: "Découvrir le groupe", ctaEn: "Discover the group"
    },
    {
      id: "thefamecorporation-ad3", product: "The Fame Corporation",
      handle: "@TheFameCorporation", badge: "gold",
      url: "https://thefamecorporation.github.io/thefamecorporation/", image: "assets/img/ads/thefamecorporation/ad3.jpg", lang: "fr",
      titleFr: "The Fame Corporation", titleEn: "The Fame Corporation",
      textFr: "Un écosystème, une vision : la création d'abord.", textEn: "One ecosystem, one vision: creation first.",
      ctaFr: "Découvrir le groupe", ctaEn: "Discover the group"
    },
    {
      id: "thefamecorporation-ad4", product: "The Fame Corporation",
      handle: "@TheFameCorporation", badge: "gold",
      url: "https://thefamecorporation.github.io/thefamecorporation/", image: "assets/img/ads/thefamecorporation/ad4.jpg", lang: "en",
      titleFr: "The Fame Corporation", titleEn: "The Fame Corporation",
      textFr: "Musique, logiciels, artistes — tout est relié.", textEn: "Music, software, artists — everything is connected.",
      ctaFr: "Découvrir le groupe", ctaEn: "Discover the group"
    },
    {
      id: "thefamecorporation-ad5", product: "The Fame Corporation",
      handle: "@TheFameCorporation", badge: "gold",
      url: "https://thefamecorporation.github.io/thefamecorporation/", image: "assets/img/ads/thefamecorporation/ad5.jpg", lang: "fr",
      titleFr: "The Fame Corporation", titleEn: "The Fame Corporation",
      textFr: "Découvrez le groupe derrière XchanGe.", textEn: "Discover the group behind XchanGe.",
      ctaFr: "Découvrir le groupe", ctaEn: "Discover the group"
    },
    {
      id: "famesoftware-ad1", product: "Fame Software",
      handle: "@FameSoftware", badge: "gold",
      url: "https://thefamecorporation.github.io/famesoftware/", image: "assets/img/ads/famesoftware/ad1.jpg", lang: "fr",
      titleFr: "Fame Software", titleEn: "Fame Software",
      textFr: "7 applications, un seul écosystème.", textEn: "7 applications, one ecosystem.",
      ctaFr: "Découvrir les applications", ctaEn: "Discover the applications"
    },
    {
      id: "famesoftware-ad2", product: "Fame Software",
      handle: "@FameSoftware", badge: "gold",
      url: "https://thefamecorporation.github.io/famesoftware/", image: "assets/img/ads/famesoftware/ad2.jpg", lang: "en",
      titleFr: "Fame Software", titleEn: "Fame Software",
      textFr: "Les logiciels de The Fame Corporation.", textEn: "The software of The Fame Corporation.",
      ctaFr: "Découvrir les applications", ctaEn: "Discover the applications"
    },
    {
      id: "famesoftware-ad3", product: "Fame Software",
      handle: "@FameSoftware", badge: "gold",
      url: "https://thefamecorporation.github.io/famesoftware/", image: "assets/img/ads/famesoftware/ad3.jpg", lang: "fr",
      titleFr: "Fame Software", titleEn: "Fame Software",
      textFr: "Relay, OMEGA AI, XchanGe — et bien plus.", textEn: "Relay, OMEGA AI, XchanGe — and much more.",
      ctaFr: "Découvrir les applications", ctaEn: "Discover the applications"
    },
    {
      id: "famesoftware-ad4", product: "Fame Software",
      handle: "@FameSoftware", badge: "gold",
      url: "https://thefamecorporation.github.io/famesoftware/", image: "assets/img/ads/famesoftware/ad4.jpg", lang: "en",
      titleFr: "Fame Software", titleEn: "Fame Software",
      textFr: "Des outils créés pour créer.", textEn: "Tools built to create.",
      ctaFr: "Découvrir les applications", ctaEn: "Discover the applications"
    },
    {
      id: "famesoftware-ad5", product: "Fame Software",
      handle: "@FameSoftware", badge: "gold",
      url: "https://thefamecorporation.github.io/famesoftware/", image: "assets/img/ads/famesoftware/ad5.jpg", lang: "fr",
      titleFr: "Fame Software", titleEn: "Fame Software",
      textFr: "Explorez le catalogue Fame Software.", textEn: "Explore the Fame Software catalogue.",
      ctaFr: "Découvrir les applications", ctaEn: "Discover the applications"
    },
    {
      id: "r3rproduction-ad1", product: "R3R Production",
      handle: "@R3RProduction", badge: "gold",
      url: "https://thefamecorporation.github.io/r3rproduction/", image: "assets/img/ads/r3rproduction/ad1.jpg", lang: "fr",
      titleFr: "R3R Production", titleEn: "R3R Production",
      textFr: "Le label : 6 artistes, un seul label.", textEn: "The label: 6 artists, one label.",
      ctaFr: "Découvrir les 6 artistes", ctaEn: "Discover the 6 artists"
    },
    {
      id: "r3rproduction-ad2", product: "R3R Production",
      handle: "@R3RProduction", badge: "gold",
      url: "https://thefamecorporation.github.io/r3rproduction/", image: "assets/img/ads/r3rproduction/ad2.jpg", lang: "en",
      titleFr: "R3R Production", titleEn: "R3R Production",
      textFr: "Musique, sorties et vidéos, au même endroit.", textEn: "Music, releases and videos, in one place.",
      ctaFr: "Découvrir les 6 artistes", ctaEn: "Discover the 6 artists"
    },
    {
      id: "r3rproduction-ad3", product: "R3R Production",
      handle: "@R3RProduction", badge: "gold",
      url: "https://thefamecorporation.github.io/r3rproduction/", image: "assets/img/ads/r3rproduction/ad3.jpg", lang: "fr",
      titleFr: "R3R Production", titleEn: "R3R Production",
      textFr: "Le cœur musical de The Fame Corporation.", textEn: "The musical heart of The Fame Corporation.",
      ctaFr: "Découvrir les 6 artistes", ctaEn: "Discover the 6 artists"
    },
    {
      id: "r3rproduction-ad4", product: "R3R Production",
      handle: "@R3RProduction", badge: "gold",
      url: "https://thefamecorporation.github.io/r3rproduction/", image: "assets/img/ads/r3rproduction/ad4.jpg", lang: "en",
      titleFr: "R3R Production", titleEn: "R3R Production",
      textFr: "Écoutez les 6 artistes du label.", textEn: "Listen to the label's 6 artists.",
      ctaFr: "Découvrir les 6 artistes", ctaEn: "Discover the 6 artists"
    },
    {
      id: "r3rproduction-ad5", product: "R3R Production",
      handle: "@R3RProduction", badge: "gold",
      url: "https://thefamecorporation.github.io/r3rproduction/", image: "assets/img/ads/r3rproduction/ad5.jpg", lang: "fr",
      titleFr: "R3R Production", titleEn: "R3R Production",
      textFr: "R3R Production — la musique d'abord.", textEn: "R3R Production — music first.",
      ctaFr: "Découvrir les 6 artistes", ctaEn: "Discover the 6 artists"
    },
    {
      id: "relay-ad1", product: "Relay",
      handle: "@Relay", badge: "gold",
      url: "https://thefamecorporation.github.io/relay/", image: "assets/img/ads/relay/ad1.jpg", lang: "fr",
      titleFr: "Relay", titleEn: "Relay",
      textFr: "La communication unifiée de l'écosystème.", textEn: "Unified communication for the ecosystem.",
      ctaFr: "Ouvrir Relay", ctaEn: "Open Relay"
    },
    {
      id: "relay-ad2", product: "Relay",
      handle: "@Relay", badge: "gold",
      url: "https://thefamecorporation.github.io/relay/", image: "assets/img/ads/relay/ad2.jpg", lang: "en",
      titleFr: "Relay", titleEn: "Relay",
      textFr: "Tous vos messages, au même endroit.", textEn: "All your messages, in one place.",
      ctaFr: "Ouvrir Relay", ctaEn: "Open Relay"
    },
    {
      id: "relay-ad3", product: "Relay",
      handle: "@Relay", badge: "gold",
      url: "https://thefamecorporation.github.io/relay/", image: "assets/img/ads/relay/ad3.jpg", lang: "fr",
      titleFr: "Relay", titleEn: "Relay",
      textFr: "Parlez, partagez, restez connectés.", textEn: "Talk, share, stay connected.",
      ctaFr: "Ouvrir Relay", ctaEn: "Open Relay"
    },
    {
      id: "relay-ad4", product: "Relay",
      handle: "@Relay", badge: "gold",
      url: "https://thefamecorporation.github.io/relay/", image: "assets/img/ads/relay/ad4.jpg", lang: "en",
      titleFr: "Relay", titleEn: "Relay",
      textFr: "Relay — communiquer sans détour.", textEn: "Relay — communicate without detours.",
      ctaFr: "Ouvrir Relay", ctaEn: "Open Relay"
    },
    {
      id: "relay-ad5", product: "Relay",
      handle: "@Relay", badge: "gold",
      url: "https://thefamecorporation.github.io/relay/", image: "assets/img/ads/relay/ad5.jpg", lang: "fr",
      titleFr: "Relay", titleEn: "Relay",
      textFr: "Ouvrez Relay, retrouvez vos conversations.", textEn: "Open Relay, find your conversations.",
      ctaFr: "Ouvrir Relay", ctaEn: "Open Relay"
    },
    {
      id: "omega-ai-ad1", product: "OMEGA AI",
      handle: "@OmegaAI", badge: "gold",
      url: "https://thefamecorporation.github.io/omega-ai/", image: "assets/img/ads/omega-ai/ad1.jpg", lang: "fr",
      titleFr: "OMEGA AI", titleEn: "OMEGA AI",
      textFr: "Une seule boîte de chat pour dialoguer.", textEn: "A single chat box to talk.",
      ctaFr: "Ouvrir OMEGA AI", ctaEn: "Open OMEGA AI"
    },
    {
      id: "omega-ai-ad2", product: "OMEGA AI",
      handle: "@OmegaAI", badge: "gold",
      url: "https://thefamecorporation.github.io/omega-ai/", image: "assets/img/ads/omega-ai/ad2.jpg", lang: "en",
      titleFr: "OMEGA AI", titleEn: "OMEGA AI",
      textFr: "Le dialogue et le raisonnement, au cœur de l'écosystème.", textEn: "Dialogue and reasoning, at the heart of the ecosystem.",
      ctaFr: "Ouvrir OMEGA AI", ctaEn: "Open OMEGA AI"
    },
    {
      id: "omega-ai-ad3", product: "OMEGA AI",
      handle: "@OmegaAI", badge: "gold",
      url: "https://thefamecorporation.github.io/omega-ai/", image: "assets/img/ads/omega-ai/ad3.jpg", lang: "fr",
      titleFr: "OMEGA AI", titleEn: "OMEGA AI",
      textFr: "Posez votre question, OMEGA AI répond.", textEn: "Ask your question, OMEGA AI answers.",
      ctaFr: "Ouvrir OMEGA AI", ctaEn: "Open OMEGA AI"
    },
    {
      id: "omega-ai-ad4", product: "OMEGA AI",
      handle: "@OmegaAI", badge: "gold",
      url: "https://thefamecorporation.github.io/omega-ai/", image: "assets/img/ads/omega-ai/ad4.jpg", lang: "en",
      titleFr: "OMEGA AI", titleEn: "OMEGA AI",
      textFr: "OMEGA AI — l'assistant de l'écosystème.", textEn: "OMEGA AI — the ecosystem's assistant.",
      ctaFr: "Ouvrir OMEGA AI", ctaEn: "Open OMEGA AI"
    },
    {
      id: "omega-ai-ad5", product: "OMEGA AI",
      handle: "@OmegaAI", badge: "gold",
      url: "https://thefamecorporation.github.io/omega-ai/", image: "assets/img/ads/omega-ai/ad5.jpg", lang: "fr",
      titleFr: "OMEGA AI", titleEn: "OMEGA AI",
      textFr: "Discutez avec OMEGA AI dès maintenant.", textEn: "Chat with OMEGA AI right now.",
      ctaFr: "Ouvrir OMEGA AI", ctaEn: "Open OMEGA AI"
    },
    {
      id: "marketpulse-ad1", product: "MarketPulse",
      handle: "@MarketPulse", badge: "gold",
      url: "https://thefamecorporation.github.io/marketpulse/", image: "assets/img/ads/marketpulse/ad1.jpg", lang: "fr",
      titleFr: "MarketPulse", titleEn: "MarketPulse",
      textFr: "Les marchés, suivis en direct.", textEn: "Markets, followed live.",
      ctaFr: "Ouvrir MarketPulse", ctaEn: "Open MarketPulse"
    },
    {
      id: "marketpulse-ad2", product: "MarketPulse",
      handle: "@MarketPulse", badge: "gold",
      url: "https://thefamecorporation.github.io/marketpulse/", image: "assets/img/ads/marketpulse/ad2.jpg", lang: "en",
      titleFr: "MarketPulse", titleEn: "MarketPulse",
      textFr: "Trading et marchés, dans l'écosystème Fame Software.", textEn: "Trading and markets, in the Fame Software ecosystem.",
      ctaFr: "Ouvrir MarketPulse", ctaEn: "Open MarketPulse"
    },
    {
      id: "marketpulse-ad3", product: "MarketPulse",
      handle: "@MarketPulse", badge: "gold",
      url: "https://thefamecorporation.github.io/marketpulse/", image: "assets/img/ads/marketpulse/ad3.jpg", lang: "fr",
      titleFr: "MarketPulse", titleEn: "MarketPulse",
      textFr: "Gardez un œil sur les marchés.", textEn: "Keep an eye on the markets.",
      ctaFr: "Ouvrir MarketPulse", ctaEn: "Open MarketPulse"
    },
    {
      id: "marketpulse-ad4", product: "MarketPulse",
      handle: "@MarketPulse", badge: "gold",
      url: "https://thefamecorporation.github.io/marketpulse/", image: "assets/img/ads/marketpulse/ad4.jpg", lang: "en",
      titleFr: "MarketPulse", titleEn: "MarketPulse",
      textFr: "MarketPulse — les marchés à portée de main.", textEn: "MarketPulse — markets at your fingertips.",
      ctaFr: "Ouvrir MarketPulse", ctaEn: "Open MarketPulse"
    },
    {
      id: "marketpulse-ad5", product: "MarketPulse",
      handle: "@MarketPulse", badge: "gold",
      url: "https://thefamecorporation.github.io/marketpulse/", image: "assets/img/ads/marketpulse/ad5.jpg", lang: "fr",
      titleFr: "MarketPulse", titleEn: "MarketPulse",
      textFr: "Ouvrez MarketPulse et suivez les marchés.", textEn: "Open MarketPulse and follow the markets.",
      ctaFr: "Ouvrir MarketPulse", ctaEn: "Open MarketPulse"
    },
    {
      id: "business-ultimum-ad1", product: "Business Ultimum",
      handle: "@BusinessUltimum", badge: "gold",
      url: "https://thefamecorporation.github.io/business-ultimum/", image: "assets/img/ads/business-ultimum/ad1.jpg", lang: "fr",
      titleFr: "Business Ultimum", titleEn: "Business Ultimum",
      textFr: "La gestion d'entreprise, simplifiée.", textEn: "Business management, simplified.",
      ctaFr: "Ouvrir Business Ultimum", ctaEn: "Open Business Ultimum"
    },
    {
      id: "business-ultimum-ad2", product: "Business Ultimum",
      handle: "@BusinessUltimum", badge: "gold",
      url: "https://thefamecorporation.github.io/business-ultimum/", image: "assets/img/ads/business-ultimum/ad2.jpg", lang: "en",
      titleFr: "Business Ultimum", titleEn: "Business Ultimum",
      textFr: "Pilotez votre entreprise avec Business Ultimum.", textEn: "Run your business with Business Ultimum.",
      ctaFr: "Ouvrir Business Ultimum", ctaEn: "Open Business Ultimum"
    },
    {
      id: "business-ultimum-ad3", product: "Business Ultimum",
      handle: "@BusinessUltimum", badge: "gold",
      url: "https://thefamecorporation.github.io/business-ultimum/", image: "assets/img/ads/business-ultimum/ad3.jpg", lang: "fr",
      titleFr: "Business Ultimum", titleEn: "Business Ultimum",
      textFr: "Outils de gestion pour les entreprises.", textEn: "Management tools for businesses.",
      ctaFr: "Ouvrir Business Ultimum", ctaEn: "Open Business Ultimum"
    },
    {
      id: "business-ultimum-ad4", product: "Business Ultimum",
      handle: "@BusinessUltimum", badge: "gold",
      url: "https://thefamecorporation.github.io/business-ultimum/", image: "assets/img/ads/business-ultimum/ad4.jpg", lang: "en",
      titleFr: "Business Ultimum", titleEn: "Business Ultimum",
      textFr: "Business Ultimum — gérer, décider, avancer.", textEn: "Business Ultimum — manage, decide, move forward.",
      ctaFr: "Ouvrir Business Ultimum", ctaEn: "Open Business Ultimum"
    },
    {
      id: "business-ultimum-ad5", product: "Business Ultimum",
      handle: "@BusinessUltimum", badge: "gold",
      url: "https://thefamecorporation.github.io/business-ultimum/", image: "assets/img/ads/business-ultimum/ad5.jpg", lang: "fr",
      titleFr: "Business Ultimum", titleEn: "Business Ultimum",
      textFr: "Découvrez Business Ultimum.", textEn: "Discover Business Ultimum.",
      ctaFr: "Ouvrir Business Ultimum", ctaEn: "Open Business Ultimum"
    },
    {
      id: "bunkers-os-zeta-ad1", product: "Bunkers OS Zeta",
      handle: "@BunkersOS", badge: "gold",
      url: "https://thefamecorporation.github.io/bunkers-os-zeta/", image: "assets/img/ads/bunkers-os-zeta/ad1.jpg", lang: "fr",
      titleFr: "Bunkers OS Zeta", titleEn: "Bunkers OS Zeta",
      textFr: "Le navigateur Zeta : sécurité d'abord.", textEn: "The Zeta browser: security first.",
      ctaFr: "Ouvrir Bunkers OS Zeta", ctaEn: "Open Bunkers OS Zeta"
    },
    {
      id: "bunkers-os-zeta-ad2", product: "Bunkers OS Zeta",
      handle: "@BunkersOS", badge: "gold",
      url: "https://thefamecorporation.github.io/bunkers-os-zeta/", image: "assets/img/ads/bunkers-os-zeta/ad2.jpg", lang: "en",
      titleFr: "Bunkers OS Zeta", titleEn: "Bunkers OS Zeta",
      textFr: "Analysez vos liens avant de cliquer.", textEn: "Analyse your links before you click.",
      ctaFr: "Ouvrir Bunkers OS Zeta", ctaEn: "Open Bunkers OS Zeta"
    },
    {
      id: "bunkers-os-zeta-ad3", product: "Bunkers OS Zeta",
      handle: "@BunkersOS", badge: "gold",
      url: "https://thefamecorporation.github.io/bunkers-os-zeta/", image: "assets/img/ads/bunkers-os-zeta/ad3.jpg", lang: "fr",
      titleFr: "Bunkers OS Zeta", titleEn: "Bunkers OS Zeta",
      textFr: "Bunkers OS Zeta — naviguer en sécurité.", textEn: "Bunkers OS Zeta — browse safely.",
      ctaFr: "Ouvrir Bunkers OS Zeta", ctaEn: "Open Bunkers OS Zeta"
    },
    {
      id: "bunkers-os-zeta-ad4", product: "Bunkers OS Zeta",
      handle: "@BunkersOS", badge: "gold",
      url: "https://thefamecorporation.github.io/bunkers-os-zeta/", image: "assets/img/ads/bunkers-os-zeta/ad4.jpg", lang: "en",
      titleFr: "Bunkers OS Zeta", titleEn: "Bunkers OS Zeta",
      textFr: "Le Bouclier veille sur votre navigation.", textEn: "The Shield watches over your browsing.",
      ctaFr: "Ouvrir Bunkers OS Zeta", ctaEn: "Open Bunkers OS Zeta"
    },
    {
      id: "bunkers-os-zeta-ad5", product: "Bunkers OS Zeta",
      handle: "@BunkersOS", badge: "gold",
      url: "https://thefamecorporation.github.io/bunkers-os-zeta/", image: "assets/img/ads/bunkers-os-zeta/ad5.jpg", lang: "fr",
      titleFr: "Bunkers OS Zeta", titleEn: "Bunkers OS Zeta",
      textFr: "Ouvrez Zeta, naviguez protégé.", textEn: "Open Zeta, browse protected.",
      ctaFr: "Ouvrir Bunkers OS Zeta", ctaEn: "Open Bunkers OS Zeta"
    },
    {
      id: "wb1-ad1", product: "WB1",
      handle: "@WB1", badge: "gold",
      url: "https://thefamecorporation.github.io/wb1/", image: "assets/img/ads/wb1/ad1.jpg", lang: "fr",
      titleFr: "WB1", titleEn: "WB1",
      textFr: "Les finances côté client.", textEn: "Client-side finance.",
      ctaFr: "Ouvrir WB1", ctaEn: "Open WB1"
    },
    {
      id: "wb1-ad2", product: "WB1",
      handle: "@WB1", badge: "gold",
      url: "https://thefamecorporation.github.io/wb1/", image: "assets/img/ads/wb1/ad2.jpg", lang: "en",
      titleFr: "WB1", titleEn: "WB1",
      textFr: "Vos finances, dans l'écosystème Fame Software.", textEn: "Your finances, in the Fame Software ecosystem.",
      ctaFr: "Ouvrir WB1", ctaEn: "Open WB1"
    },
    {
      id: "wb1-ad3", product: "WB1",
      handle: "@WB1", badge: "gold",
      url: "https://thefamecorporation.github.io/wb1/", image: "assets/img/ads/wb1/ad3.jpg", lang: "fr",
      titleFr: "WB1", titleEn: "WB1",
      textFr: "WB1 — vos finances, simplement.", textEn: "WB1 — your finances, simply.",
      ctaFr: "Ouvrir WB1", ctaEn: "Open WB1"
    },
    {
      id: "wb1-ad4", product: "WB1",
      handle: "@WB1", badge: "gold",
      url: "https://thefamecorporation.github.io/wb1/", image: "assets/img/ads/wb1/ad4.jpg", lang: "en",
      titleFr: "WB1", titleEn: "WB1",
      textFr: "Gérez vos finances avec WB1.", textEn: "Manage your finances with WB1.",
      ctaFr: "Ouvrir WB1", ctaEn: "Open WB1"
    },
    {
      id: "wb1-ad5", product: "WB1",
      handle: "@WB1", badge: "gold",
      url: "https://thefamecorporation.github.io/wb1/", image: "assets/img/ads/wb1/ad5.jpg", lang: "fr",
      titleFr: "WB1", titleEn: "WB1",
      textFr: "Découvrez WB1.", textEn: "Discover WB1.",
      ctaFr: "Ouvrir WB1", ctaEn: "Open WB1"
    },
    {
      id: "xchange-ad1", product: "XchanGe",
      handle: "@XchanGe", badge: "gold",
      url: "https://thefamecorporation.github.io/xchange/", image: "assets/img/ads/xchange/ad1.jpg", lang: "fr",
      titleFr: "XchanGe", titleEn: "XchanGe",
      textFr: "L'échange est la clé.", textEn: "Exchange is the key.",
      ctaFr: "Vous êtes ici — XchanGe", ctaEn: "You are here — XchanGe"
    },
    {
      id: "xchange-ad2", product: "XchanGe",
      handle: "@XchanGe", badge: "gold",
      url: "https://thefamecorporation.github.io/xchange/", image: "assets/img/ads/xchange/ad2.jpg", lang: "en",
      titleFr: "XchanGe", titleEn: "XchanGe",
      textFr: "Échange, publie, connecte.", textEn: "Exchange, post, connect.",
      ctaFr: "Vous êtes ici — XchanGe", ctaEn: "You are here — XchanGe"
    },
    {
      id: "xchange-ad3", product: "XchanGe",
      handle: "@XchanGe", badge: "gold",
      url: "https://thefamecorporation.github.io/xchange/", image: "assets/img/ads/xchange/ad3.jpg", lang: "fr",
      titleFr: "XchanGe", titleEn: "XchanGe",
      textFr: "Le réseau social de The Fame Corporation.", textEn: "The social network of The Fame Corporation.",
      ctaFr: "Vous êtes ici — XchanGe", ctaEn: "You are here — XchanGe"
    },
    {
      id: "xchange-ad4", product: "XchanGe",
      handle: "@XchanGe", badge: "gold",
      url: "https://thefamecorporation.github.io/xchange/", image: "assets/img/ads/xchange/ad4.jpg", lang: "en",
      titleFr: "XchanGe", titleEn: "XchanGe",
      textFr: "Votre fil, vos profils, vos groupes — ici.", textEn: "Your feed, your profiles, your groups — here.",
      ctaFr: "Vous êtes ici — XchanGe", ctaEn: "You are here — XchanGe"
    },
    {
      id: "xchange-ad5", product: "XchanGe",
      handle: "@XchanGe", badge: "gold",
      url: "https://thefamecorporation.github.io/xchange/", image: "assets/img/ads/xchange/ad5.jpg", lang: "fr",
      titleFr: "XchanGe", titleEn: "XchanGe",
      textFr: "Vous êtes ici — bienvenue sur XchanGe.", textEn: "You are here — welcome to XchanGe.",
      ctaFr: "Vous êtes ici — XchanGe", ctaEn: "You are here — XchanGe"
    },
    {
      id: "stevefame-ad1", product: "Steve Fame",
      handle: "@SteveFame", badge: "diamond",
      url: "https://r3rproduction.github.io/stevefame/", image: "assets/img/ads/stevefame/ad1.jpg", lang: "fr",
      titleFr: "Steve Fame", titleEn: "Steve Fame",
      textFr: "L'artiste fondateur de The Fame Corporation.", textEn: "The founding artist of The Fame Corporation.",
      ctaFr: "Découvrir Steve Fame", ctaEn: "Discover Steve Fame"
    },
    {
      id: "stevefame-ad2", product: "Steve Fame",
      handle: "@SteveFame", badge: "diamond",
      url: "https://r3rproduction.github.io/stevefame/", image: "assets/img/ads/stevefame/ad2.jpg", lang: "en",
      titleFr: "Steve Fame", titleEn: "Steve Fame",
      textFr: "Steve Fame — la voix du label R3R Production.", textEn: "Steve Fame — the voice of the R3R Production label.",
      ctaFr: "Découvrir Steve Fame", ctaEn: "Discover Steve Fame"
    },
    {
      id: "stevefame-ad3", product: "Steve Fame",
      handle: "@SteveFame", badge: "diamond",
      url: "https://r3rproduction.github.io/stevefame/", image: "assets/img/ads/stevefame/ad3.jpg", lang: "fr",
      titleFr: "Steve Fame", titleEn: "Steve Fame",
      textFr: "30 ans de rap, une seule voix.", textEn: "30 years of rap, one voice.",
      ctaFr: "Découvrir Steve Fame", ctaEn: "Discover Steve Fame"
    },
    {
      id: "stevefame-ad4", product: "Steve Fame",
      handle: "@SteveFame", badge: "diamond",
      url: "https://r3rproduction.github.io/stevefame/", image: "assets/img/ads/stevefame/ad4.jpg", lang: "en",
      titleFr: "Steve Fame", titleEn: "Steve Fame",
      textFr: "Écoutez Steve Fame sur son portail.", textEn: "Listen to Steve Fame on his portal.",
      ctaFr: "Découvrir Steve Fame", ctaEn: "Discover Steve Fame"
    },
    {
      id: "stevefame-ad5", product: "Steve Fame",
      handle: "@SteveFame", badge: "diamond",
      url: "https://r3rproduction.github.io/stevefame/", image: "assets/img/ads/stevefame/ad5.jpg", lang: "fr",
      titleFr: "Steve Fame", titleEn: "Steve Fame",
      textFr: "@SteveFame — créateur, vérifié, badge diamant.", textEn: "@SteveFame — creator, verified, diamond badge.",
      ctaFr: "Découvrir Steve Fame", ctaEn: "Discover Steve Fame"
    },
    {
      id: "famestyle-ad1", product: "Fame Style",
      handle: "@FameStyle", badge: "gold",
      url: "https://r3rproduction.github.io/famestyle/", image: "assets/img/ads/famestyle/ad1.jpg", lang: "fr",
      titleFr: "Fame Style", titleEn: "Fame Style",
      textFr: "Remixes et covers rock.", textEn: "Rock remixes and covers.",
      ctaFr: "Écouter Fame Style", ctaEn: "Listen to Fame Style"
    },
    {
      id: "famestyle-ad2", product: "Fame Style",
      handle: "@FameStyle", badge: "gold",
      url: "https://r3rproduction.github.io/famestyle/", image: "assets/img/ads/famestyle/ad2.jpg", lang: "en",
      titleFr: "Fame Style", titleEn: "Fame Style",
      textFr: "Fame Style — le rock revisité.", textEn: "Fame Style — rock revisited.",
      ctaFr: "Écouter Fame Style", ctaEn: "Listen to Fame Style"
    },
    {
      id: "famestyle-ad3", product: "Fame Style",
      handle: "@FameStyle", badge: "gold",
      url: "https://r3rproduction.github.io/famestyle/", image: "assets/img/ads/famestyle/ad3.jpg", lang: "fr",
      titleFr: "Fame Style", titleEn: "Fame Style",
      textFr: "27 chansons à découvrir.", textEn: "27 songs to discover.",
      ctaFr: "Écouter Fame Style", ctaEn: "Listen to Fame Style"
    },
    {
      id: "famestyle-ad4", product: "Fame Style",
      handle: "@FameStyle", badge: "gold",
      url: "https://r3rproduction.github.io/famestyle/", image: "assets/img/ads/famestyle/ad4.jpg", lang: "en",
      titleFr: "Fame Style", titleEn: "Fame Style",
      textFr: "Écoutez Fame Style sur son portail.", textEn: "Listen to Fame Style on his portal.",
      ctaFr: "Écouter Fame Style", ctaEn: "Listen to Fame Style"
    },
    {
      id: "famestyle-ad5", product: "Fame Style",
      handle: "@FameStyle", badge: "gold",
      url: "https://r3rproduction.github.io/famestyle/", image: "assets/img/ads/famestyle/ad5.jpg", lang: "fr",
      titleFr: "Fame Style", titleEn: "Fame Style",
      textFr: "Fame Style — l'acier du label R3R.", textEn: "Fame Style — the steel of the R3R label.",
      ctaFr: "Écouter Fame Style", ctaEn: "Listen to Fame Style"
    },
    {
      id: "chikas-ad1", product: "Chikas",
      handle: "@Chikas", badge: "gold",
      url: "https://r3rproduction.github.io/chikas/", image: "assets/img/ads/chikas/ad1.jpg", lang: "fr",
      titleFr: "Chikas", titleEn: "Chikas",
      textFr: "L'artiste IA de R3R Production.", textEn: "The AI artist of R3R Production.",
      ctaFr: "Écouter Chikas", ctaEn: "Listen to Chikas"
    },
    {
      id: "chikas-ad2", product: "Chikas",
      handle: "@Chikas", badge: "gold",
      url: "https://r3rproduction.github.io/chikas/", image: "assets/img/ads/chikas/ad2.jpg", lang: "en",
      titleFr: "Chikas", titleEn: "Chikas",
      textFr: "EP FUSION PURE — 5 titres à découvrir.", textEn: "FUSION PURE EP — 5 tracks to discover.",
      ctaFr: "Écouter Chikas", ctaEn: "Listen to Chikas"
    },
    {
      id: "chikas-ad3", product: "Chikas",
      handle: "@Chikas", badge: "gold",
      url: "https://r3rproduction.github.io/chikas/", image: "assets/img/ads/chikas/ad3.jpg", lang: "fr",
      titleFr: "Chikas", titleEn: "Chikas",
      textFr: "Chikas — une voix venue d'ailleurs.", textEn: "Chikas — a voice from elsewhere.",
      ctaFr: "Écouter Chikas", ctaEn: "Listen to Chikas"
    },
    {
      id: "chikas-ad4", product: "Chikas",
      handle: "@Chikas", badge: "gold",
      url: "https://r3rproduction.github.io/chikas/", image: "assets/img/ads/chikas/ad4.jpg", lang: "en",
      titleFr: "Chikas", titleEn: "Chikas",
      textFr: "Écoutez Chikas sur son portail.", textEn: "Listen to Chikas on her portal.",
      ctaFr: "Écouter Chikas", ctaEn: "Listen to Chikas"
    },
    {
      id: "chikas-ad5", product: "Chikas",
      handle: "@Chikas", badge: "gold",
      url: "https://r3rproduction.github.io/chikas/", image: "assets/img/ads/chikas/ad5.jpg", lang: "fr",
      titleFr: "Chikas", titleEn: "Chikas",
      textFr: "Chikas — fusion pure, sans détour.", textEn: "Chikas — pure fusion, no detours.",
      ctaFr: "Écouter Chikas", ctaEn: "Listen to Chikas"
    },
    {
      id: "elpadredelacornus-ad1", product: "El-Padré de la Cornus",
      handle: "@ElPadreDeLaCornus", badge: "gold",
      url: "https://r3rproduction.github.io/elpadredelacornus/", image: "assets/img/ads/elpadredelacornus/ad1.jpg", lang: "fr",
      titleFr: "El-Padré de la Cornus", titleEn: "El-Padré de la Cornus",
      textFr: "Rap sans contenu explicite.", textEn: "Rap with no explicit content.",
      ctaFr: "Écouter El-Padré de la Cornus", ctaEn: "Listen to El-Padré de la Cornus"
    },
    {
      id: "elpadredelacornus-ad2", product: "El-Padré de la Cornus",
      handle: "@ElPadreDeLaCornus", badge: "gold",
      url: "https://r3rproduction.github.io/elpadredelacornus/", image: "assets/img/ads/elpadredelacornus/ad2.jpg", lang: "en",
      titleFr: "El-Padré de la Cornus", titleEn: "El-Padré de la Cornus",
      textFr: "Zone du Gourou — l'album à découvrir.", textEn: "Zone du Gourou — the album to discover.",
      ctaFr: "Écouter El-Padré de la Cornus", ctaEn: "Listen to El-Padré de la Cornus"
    },
    {
      id: "elpadredelacornus-ad3", product: "El-Padré de la Cornus",
      handle: "@ElPadreDeLaCornus", badge: "gold",
      url: "https://r3rproduction.github.io/elpadredelacornus/", image: "assets/img/ads/elpadredelacornus/ad3.jpg", lang: "fr",
      titleFr: "El-Padré de la Cornus", titleEn: "El-Padré de la Cornus",
      textFr: "El-Padré de la Cornus — le gourou du bonheur.", textEn: "El-Padré de la Cornus — the guru of happiness.",
      ctaFr: "Écouter El-Padré de la Cornus", ctaEn: "Listen to El-Padré de la Cornus"
    },
    {
      id: "elpadredelacornus-ad4", product: "El-Padré de la Cornus",
      handle: "@ElPadreDeLaCornus", badge: "gold",
      url: "https://r3rproduction.github.io/elpadredelacornus/", image: "assets/img/ads/elpadredelacornus/ad4.jpg", lang: "en",
      titleFr: "El-Padré de la Cornus", titleEn: "El-Padré de la Cornus",
      textFr: "Écoutez El-Padré de la Cornus sur son portail.", textEn: "Listen to El-Padré de la Cornus on his portal.",
      ctaFr: "Écouter El-Padré de la Cornus", ctaEn: "Listen to El-Padré de la Cornus"
    },
    {
      id: "elpadredelacornus-ad5", product: "El-Padré de la Cornus",
      handle: "@ElPadreDeLaCornus", badge: "gold",
      url: "https://r3rproduction.github.io/elpadredelacornus/", image: "assets/img/ads/elpadredelacornus/ad5.jpg", lang: "fr",
      titleFr: "El-Padré de la Cornus", titleEn: "El-Padré de la Cornus",
      textFr: "20 titres, une seule voix.", textEn: "20 tracks, one voice.",
      ctaFr: "Écouter El-Padré de la Cornus", ctaEn: "Listen to El-Padré de la Cornus"
    },
    {
      id: "kingcognacbear-ad1", product: "King Cognac Bear",
      handle: "@KingCognacBear", badge: "gold",
      url: "https://r3rproduction.github.io/kingcognacbear/", image: "assets/img/ads/kingcognacbear/ad1.jpg", lang: "fr",
      titleFr: "King Cognac Bear", titleEn: "King Cognac Bear",
      textFr: "Singles intimistes, voix d'ambre.", textEn: "Intimate singles, amber voice.",
      ctaFr: "Écouter King Cognac Bear", ctaEn: "Listen to King Cognac Bear"
    },
    {
      id: "kingcognacbear-ad2", product: "King Cognac Bear",
      handle: "@KingCognacBear", badge: "gold",
      url: "https://r3rproduction.github.io/kingcognacbear/", image: "assets/img/ads/kingcognacbear/ad2.jpg", lang: "en",
      titleFr: "King Cognac Bear", titleEn: "King Cognac Bear",
      textFr: "King Cognac Bear — l'ambre du label R3R.", textEn: "King Cognac Bear — the amber of the R3R label.",
      ctaFr: "Écouter King Cognac Bear", ctaEn: "Listen to King Cognac Bear"
    },
    {
      id: "kingcognacbear-ad3", product: "King Cognac Bear",
      handle: "@KingCognacBear", badge: "gold",
      url: "https://r3rproduction.github.io/kingcognacbear/", image: "assets/img/ads/kingcognacbear/ad3.jpg", lang: "fr",
      titleFr: "King Cognac Bear", titleEn: "King Cognac Bear",
      textFr: "Écoutez King Cognac Bear sur son portail.", textEn: "Listen to King Cognac Bear on his portal.",
      ctaFr: "Écouter King Cognac Bear", ctaEn: "Listen to King Cognac Bear"
    },
    {
      id: "kingcognacbear-ad4", product: "King Cognac Bear",
      handle: "@KingCognacBear", badge: "gold",
      url: "https://r3rproduction.github.io/kingcognacbear/", image: "assets/img/ads/kingcognacbear/ad4.jpg", lang: "en",
      titleFr: "King Cognac Bear", titleEn: "King Cognac Bear",
      textFr: "Deux singles, une atmosphère.", textEn: "Two singles, one atmosphere.",
      ctaFr: "Écouter King Cognac Bear", ctaEn: "Listen to King Cognac Bear"
    },
    {
      id: "kingcognacbear-ad5", product: "King Cognac Bear",
      handle: "@KingCognacBear", badge: "gold",
      url: "https://r3rproduction.github.io/kingcognacbear/", image: "assets/img/ads/kingcognacbear/ad5.jpg", lang: "fr",
      titleFr: "King Cognac Bear", titleEn: "King Cognac Bear",
      textFr: "King Cognac Bear — à découvrir.", textEn: "King Cognac Bear — to discover.",
      ctaFr: "Écouter King Cognac Bear", ctaEn: "Listen to King Cognac Bear"
    },
    {
      id: "ftn-ad1", product: "F.T.N.",
      handle: "@FTN", badge: "gold",
      url: "https://r3rproduction.github.io/ftn/", image: "assets/img/ads/ftn/ad1.jpg", lang: "fr",
      titleFr: "F.T.N.", titleEn: "F.T.N.",
      textFr: "Rock et métal de groupe.", textEn: "Group rock and metal.",
      ctaFr: "Écouter F.T.N.", ctaEn: "Listen to F.T.N."
    },
    {
      id: "ftn-ad2", product: "F.T.N.",
      handle: "@FTN", badge: "gold",
      url: "https://r3rproduction.github.io/ftn/", image: "assets/img/ads/ftn/ad2.jpg", lang: "en",
      titleFr: "F.T.N.", titleEn: "F.T.N.",
      textFr: "F.T.N. — le 6e artiste du label R3R.", textEn: "F.T.N. — the 6th artist of the R3R label.",
      ctaFr: "Écouter F.T.N.", ctaEn: "Listen to F.T.N."
    },
    {
      id: "ftn-ad3", product: "F.T.N.",
      handle: "@FTN", badge: "gold",
      url: "https://r3rproduction.github.io/ftn/", image: "assets/img/ads/ftn/ad3.jpg", lang: "fr",
      titleFr: "F.T.N.", titleEn: "F.T.N.",
      textFr: "3 albums, une énergie de groupe.", textEn: "3 albums, one group energy.",
      ctaFr: "Écouter F.T.N.", ctaEn: "Listen to F.T.N."
    },
    {
      id: "ftn-ad4", product: "F.T.N.",
      handle: "@FTN", badge: "gold",
      url: "https://r3rproduction.github.io/ftn/", image: "assets/img/ads/ftn/ad4.jpg", lang: "en",
      titleFr: "F.T.N.", titleEn: "F.T.N.",
      textFr: "Écoutez F.T.N. sur son portail.", textEn: "Listen to F.T.N. on their portal.",
      ctaFr: "Écouter F.T.N.", ctaEn: "Listen to F.T.N."
    },
    {
      id: "ftn-ad5", product: "F.T.N.",
      handle: "@FTN", badge: "gold",
      url: "https://r3rproduction.github.io/ftn/", image: "assets/img/ads/ftn/ad5.jpg", lang: "fr",
      titleFr: "F.T.N.", titleEn: "F.T.N.",
      textFr: "F.T.N. — le rock du label R3R.", textEn: "F.T.N. — the rock of the R3R label.",
      ctaFr: "Écouter F.T.N.", ctaEn: "Listen to F.T.N."
    }
  ];

  var current = 0;
  var adLang = null; // "fr" ou "en" — alterne à chaque publicité.
  var timer = null;
  var paused = false;
  var section = null;
  var cardEl = null;
  var counterEl = null;
  var dotsEl = null;
  var pauseBtn = null;

  function pageLang() {
    return (typeof document !== "undefined" && document.documentElement &&
      document.documentElement.lang === "en") ? "en" : "fr";
  }

  function badgeHTML(badgeKey) {
    if (typeof window !== "undefined" && window.XchanGeBadges &&
        typeof window.XchanGeBadges.badgeHTML === "function") {
      return window.XchanGeBadges.badgeHTML(badgeKey);
    }
    return "";
  }

  /* En-tête annonceur (8 déc. 2026, Steve) : identique aux posts —
     la photo de profil, le nom et l'identifiant de l'annonceur en
     haut de chaque publicité, avant le texte. La photo est résolue
     depuis les produits de Steve (badges.js : getSteveProduct) :
     chaque publicité est un produit de Steve, donc chaque annonceur
     a une photo officielle. Repli : initiale dans un cercle, comme
     pour les posts. */
  /* Page de profil d'un identifiant (8 déc. 2026, Steve : photo de
     profil cliquable partout sur XchanGe) : mêmes règles que
     XchanGeProfileEdit.profilePageUrl (canonique, dans
     xchange-profile-edit.js) — recopiées ici car les publicités se
     rendent sans ce module dans les tests ; la version canonique
     prime quand elle est chargée. */
  function profilePageUrl(handle) {
    if (typeof window !== "undefined" && window.XchanGeProfileEdit &&
        typeof window.XchanGeProfileEdit.profilePageUrl === "function") {
      try { return window.XchanGeProfileEdit.profilePageUrl(handle); } catch (e) {}
    }
    var h = String(handle == null ? "" : handle).replace(/^@/, "").trim().toLowerCase();
    if (h === "stevefame" || h === "stevepronovost") return "profils.html#creator-profile";
    if (!h || h === "vous" || h === "you") return "profils.html#my-profile-card";
    try {
      if (typeof localStorage !== "undefined") {
        var raw = localStorage.getItem("xchange-my-profile-v1");
        if (raw) {
          var mine = JSON.parse(raw);
          if (mine && mine.handle && String(mine.handle).replace(/^@/, "").toLowerCase() === h) return "profils.html#my-profile-card";
        }
      }
    } catch (e) {}
    return "profils.html";
  }
  function advertiserInfo(ad) {
    var prod = null;
    if (typeof window !== "undefined" && window.XchanGeBadges &&
        typeof window.XchanGeBadges.getSteveProduct === "function") {
      prod = window.XchanGeBadges.getSteveProduct(ad.handle) ||
             window.XchanGeBadges.getSteveProduct(ad.product);
    }
    var name = prod ? prod.name : ad.product;
    var display = prod ? (prod.display || ad.handle) : ad.handle;
    var photo = prod ? (prod.photo || "") : "";
    var initial = (name || "?").replace(/^@/, "").charAt(0).toUpperCase() || "?";
    return { name: name, handle: display, photo: photo, initial: initial };
  }
  function adBylineHtml(ad) {
    var a = advertiserInfo(ad);
    /* Photo cliquable (8 déc. 2026, Steve) : un clic sur la photo de
       profil de l'annonceur ouvre sa page (lien réel, pas un bouton). */
    var url = profilePageUrl(a.handle || ad.handle || ad.product || "");
    var seeProfile = (typeof document !== "undefined" && document.documentElement.lang === "en")
      ? "View the profile of " : "Voir le profil de ";
    var label = (seeProfile + a.name).replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/"/g, "&quot;");
    var photoHtml = a.photo
      ? "<img class='post-byline-photo' src='" + esc(a.photo) + "' alt=''>"
      : "<span class='post-byline-photo post-byline-photo-fallback' aria-hidden='true'>" + esc(a.initial) + "</span>";
    photoHtml = "<a class='post-byline-photo-link' href='" + esc(url) + "' aria-label='" + label + "'>" + photoHtml + "</a>";
    /* Pastille du badge après l'identifiant seulement (8 déc. 2026,
       Steve, capture 6692_41_arjd.jpg) : jamais après le nom. */
    var badgePill = "";
    if (ad.badge && ad.badge !== "white") {
      badgePill = badgeHTML(ad.badge);
      if (!badgePill) {
        var labels = { diamond: "Diamant", gold: "Or", silver: "Argent", blue: "Bleu", green: "Vert" };
        var label = labels[ad.badge] || ad.badge;
        badgePill = "<span class='badge badge-" + esc(ad.badge) + "'><span class='badge-xg'>XG</span><span class='badge-label'>" + esc(label) + "</span></span>";
      }
    }
    return "<div class='post-byline'>" + photoHtml +
      "<span class='post-byline-names'><span class='post-byline-name'>" + esc(a.name) + "</span>" +
      (a.handle ? "<span class='post-byline-handle'>" + esc(a.handle) + badgePill + "</span>" : "") + "</span></div>";
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* Carte d'une publicité (HTML) : même contenu pour la section
     Publicités et pour les emplacements du fil. */
  function adCardHTML(ad, lang) {
    var isEn = lang === "en";
    var badge = badgeHTML(ad.badge);
    var title = isEn ? ad.titleEn : ad.titleFr;
    return adBylineHtml(ad) +
      '<p class="xchange-ad-kicker">' +
        '<span data-ad-lang-label>' + (isEn ? "Ad" : "Publicité") + " · " + lang.toUpperCase() + "</span>" +
        '<span class="xchange-ad-organic">' + (isEn ? "Organic — no payment" : "Organique — aucun paiement") + "</span>" +
      "</p>" +
      (ad.image ? '<img class="xchange-ad-image" src="' + esc(ad.image) + '" alt="' + esc(title) + " — " + esc(isEn ? ad.textEn : ad.textFr) + '">' : "") +
      '<h3 class="xchange-ad-title">' + esc(title) + " " + badge + "</h3>" +
      '<p class="xchange-ad-text">' + esc(isEn ? ad.textEn : ad.textFr) + "</p>" +
      '<p class="xchange-ad-links">' +
        '<a class="btn" href="' + esc(ad.url) + '">' + esc(isEn ? ad.ctaEn : ad.ctaFr) + "</a> " +
        '<a href="' + esc(R3R_URL) + '">R3R Production</a>' +
      "</p>";
  }

  /* Emplacements publicitaires du fil (8 déc. 2026, all in one fil) :
     un post comme une publicité apparaît dans le même fil — les posts
     des utilisateurs et les publicités s'alternent dans le même flux.
     fame.js insère un <div class="feed-ad-slot" data-ad-slot="k"> tous
     les 5 posts ; cette fonction le remplit avec la publicité k (tour de
     rôle dans ADS, déterministe : le même emplacement montre toujours la
     même publicité, même après un re-rendu du fil). */
  function fillFeedSlots() {
    if (typeof document === "undefined") return 0;
    var slots = document.querySelectorAll(".feed-ad-slot");
    var filled = 0;
    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      var idx = parseInt(slot.getAttribute("data-ad-slot") || "0", 10) || 0;
      var ad = ADS[idx % ADS.length];
      slot.innerHTML = '<article class="xchange-ad-card card">' + adCardHTML(ad, pageLang()) + "</article>";
      slot.setAttribute("data-ad-filled", String(idx % ADS.length));
      filled++;
    }
    return filled;
  }

  function render() {
    if (!cardEl) return;
    var ad = ADS[current];
    var lang = ad.lang || adLang || pageLang(); // langue de l'image : FR/EN en alternance.
    var isEn = lang === "en";
    cardEl.innerHTML = adCardHTML(ad, lang);
    if (counterEl) counterEl.textContent = (current + 1) + " / " + ADS.length;
    if (dotsEl) {
      var dots = dotsEl.querySelectorAll("[data-ad-dot]");
      for (var i = 0; i < dots.length; i++) {
        dots[i].classList.toggle("active", i === current);
        dots[i].setAttribute("aria-current", i === current ? "true" : "false");
      }
    }
    if (pauseBtn) {
      pauseBtn.textContent = paused
        ? (isEn ? "▶ Resume" : "▶ Reprendre")
        : (isEn ? "⏸ Pause" : "⏸ Pause");
    }
  }

  function next() {
    current = (current + 1) % ADS.length;
    adLang = adLang === "fr" ? "en" : "fr"; // alternance FR / EN à chaque publicité.
    render();
  }

  function prev() {
    current = (current - 1 + ADS.length) % ADS.length;
    adLang = adLang === "fr" ? "en" : "fr";
    render();
  }

  // Rotation exacte, sans dérive : la pub change pile à chaque minute
  // de l'horloge (:00). On ne fait pas un
  // setInterval(60000) — il dériverait à chaque cycle (temps de rendu,
  // onglet en arrière-plan). Ici on recalcule le délai jusqu'à la
  // prochaine minute à chaque fois, donc le changement
  // tombe toujours pile, même après des heures de page ouverte.
  function msUntilNextSlot() {
    return ROTATION_MS - (Date.now() % ROTATION_MS);
  }

  function tick() {
    timer = null;
    next();
    startTimer();
  }

  function startTimer() {
    stopTimer();
    if (paused) return;
    timer = setTimeout(tick, msUntilNextSlot());
  }

  function stopTimer() {
    if (timer) { clearTimeout(timer); timer = null; }
  }

  function setPaused(value) {
    paused = !!value;
    if (paused) stopTimer(); else startTimer();
    render();
  }

  function build() {
    if (typeof document === "undefined") return;
    section = document.getElementById("publicites");
    if (!section) return;
    if (section.querySelector(".xchange-ad-card")) return; // déjà construit.
    section.innerHTML = ""; // retire le message « en cours de chargement ».
    adLang = pageLang();

    var title = document.createElement("h2");
    title.setAttribute("data-fr", "Publicités — The Fame Corporation");
    title.setAttribute("data-en", "Ads — The Fame Corporation");
    title.textContent = pageLang() === "en" ? "Ads — The Fame Corporation" : "Publicités — The Fame Corporation";
    section.appendChild(title);

    var intro = document.createElement("p");
    intro.className = "section-intro";
    intro.setAttribute("data-fr", "Les produits de The Fame Corporation, incluant XchanGe, reliés à R3R Production — en rotation automatique, en français et en anglais, en mode organique seulement.");
    intro.setAttribute("data-en", "The Fame Corporation products, including XchanGe, linked to R3R Production — in automatic rotation, in French and English, organic only.");
    intro.textContent = pageLang() === "en"
      ? "The Fame Corporation products, including XchanGe, linked to R3R Production — in automatic rotation, in French and English, organic only."
      : "Les produits de The Fame Corporation, incluant XchanGe, reliés à R3R Production — en rotation automatique, en français et en anglais, en mode organique seulement.";
    section.appendChild(intro);

    cardEl = document.createElement("article");
    cardEl.className = "xchange-ad-card card";
    cardEl.setAttribute("aria-live", "polite");
    section.appendChild(cardEl);

    var controls = document.createElement("div");
    controls.className = "xchange-ad-controls";

    var prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "btn btn-ghost";
    prevBtn.textContent = "‹";
    prevBtn.setAttribute("aria-label", "Publicité précédente / Previous ad");
    prevBtn.addEventListener("click", function () { prev(); startTimer(); });
    controls.appendChild(prevBtn);

    pauseBtn = document.createElement("button");
    pauseBtn.type = "button";
    pauseBtn.className = "btn btn-ghost";
    pauseBtn.addEventListener("click", function () { setPaused(!paused); });
    controls.appendChild(pauseBtn);

    var nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "btn btn-ghost";
    nextBtn.textContent = "›";
    nextBtn.setAttribute("aria-label", "Publicité suivante / Next ad");
    nextBtn.addEventListener("click", function () { next(); startTimer(); });
    controls.appendChild(nextBtn);

    counterEl = document.createElement("span");
    counterEl.className = "xchange-ad-counter";
    controls.appendChild(counterEl);

    dotsEl = document.createElement("span");
    dotsEl.className = "xchange-ad-dots";
    for (var i = 0; i < ADS.length; i++) {
      (function (idx) {
        var dot = document.createElement("button");
        dot.type = "button";
        dot.className = "xchange-ad-dot";
        dot.setAttribute("data-ad-dot", String(idx));
        dot.setAttribute("aria-label", "Publicité " + (idx + 1) + " / Ad " + (idx + 1));
        dot.addEventListener("click", function () {
          current = idx;
          render();
          startTimer();
        });
        dotsEl.appendChild(dot);
      })(i);
    }
    controls.appendChild(dotsEl);
    section.appendChild(controls);

    var note = document.createElement("p");
    note.className = "note";
    note.setAttribute("data-fr", "Rotation automatique : une nouvelle publicité chaque minute pile, en boucle. Organique seulement — aucun paiement, aucune publicité payante. Les badges des produits de Steve sont gratuits.");
    note.setAttribute("data-en", "Automatic rotation: a new ad every minute on the dot, in a loop. Organic only — no payment, no paid advertising. Steve's products get their badges free.");
    note.textContent = pageLang() === "en"
      ? "Automatic rotation: a new ad every minute on the dot, in a loop. Organic only — no payment, no paid advertising. Steve's products get their badges free."
      : "Rotation automatique : une nouvelle publicité chaque minute pile, en boucle. Organique seulement — aucun paiement, aucune publicité payante. Les badges des produits de Steve sont gratuits.";
    section.appendChild(note);

    cardEl.addEventListener("mouseenter", stopTimer);
    cardEl.addEventListener("mouseleave", startTimer);
    cardEl.addEventListener("focusin", stopTimer);
    cardEl.addEventListener("focusout", startTimer);

    render();
    startTimer();
  }

  var api = {
    ADS: ADS,
    ROTATION_MS: ROTATION_MS,
    IMAGES_PER_PRODUCT: 5,
    PRODUCTS: 16,
    R3R_URL: R3R_URL,
    msUntilNextSlot: msUntilNextSlot,
    getNextChangeAt: function () { return new Date(Date.now() + msUntilNextSlot()); },
    adCardHTML: adCardHTML,
    adBylineHtml: adBylineHtml,
    advertiserInfo: advertiserInfo,
    fillFeedSlots: fillFeedSlots,
    getCurrent: function () { return ADS[current]; },
    getIndex: function () { return current; },
    next: next,
    prev: prev,
    pause: function () { setPaused(true); },
    resume: function () { setPaused(false); },
    isPaused: function () { return paused; }
  };

  if (typeof window !== "undefined") window.XchanGeAds = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", build);
  }
})();
