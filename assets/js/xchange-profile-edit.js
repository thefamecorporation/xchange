/* ==========================================================================
   XchanGe — Édition du profil v1.3.4 (8 déc. 2026)
   Steve peut modifier TOUTES les informations de son profil :
   photo de couverture, photo, nom, identifiant, biographie, ville
   actuelle, pays, date de naissance, numéro de téléphone, site Web et liens
   vers d'autres réseaux sociaux. L'affichage du profil (couverture,
   photo ronde, nom, infos, publications) est dans profils.html +
   xchange-pages.css. Les champs vides restent vides : rien n'est inventé.
   Sauvegarde locale seulement (localStorage, ce navigateur) — comme les
   publications, le backend serveur qui synchronisera les profils est à
   venir (Kit1). L'identifiant est vérifié avec XchanGeHandles.checkHandle
   quand le module est chargé : un identifiant bloqué ou réservé à un
   autre est refusé, avec le message du module — le refus d'un identifiant
   bloqué indique famesoftwaresupport@gmail.com (demande de vérification /
   déblocage, ordre de Steve, 8 déc. 2026). Exception : @SteveFame /
   @StevePronovost, réservés à Steve, acceptés ici car cet éditeur est
   celui de son propre profil (profil local seulement).
   Deux portées : "mine" (carte « Votre profil ») et "creator" (carte
   @SteveFame) — le même formulaire sert aux deux.
   v1.3.1 (8 déc. 2026, Steve) : drapeau personnalisé du Québec —
   l'image envoyée par Steve devient un drapeau XchanGe en SVG
   (assets/img/flag-quebec.svg), affiché à la place de la fleur de
   lys ⚜ partout où le pays Québec s'affiche au profil. Ce n'est PAS
   un emoji Unicode officiel : Unicode ne reconnaît pas le Québec
   (pas de code pays ISO 3166-1), donc aucun emoji drapeau Unicode
   officiel n'existe pour le Québec. Le JPG d'origine ne peut pas
   être poussé par l'API GitHub (binaires refusés) : ce SVG texte
   est poussable et net à toutes les tailles.
   v1.3.4 (8 déc. 2026, Steve : classement d'âge des posts) : chaque
   post du profil affiche son classement d'âge (18+, 16+, 13+, 8+,
   Tous âges) ; « Contester le classement d'âge » dans le menu •••
   propose un autre classement, modifié automatiquement selon la
   pluralité des contestations (algorithme v1.4.2) ; les
   republications héritent du classement de leur source. La date de
   naissance au profil règle quels posts s'affichent dans le fil
   selon l'âge (note sous le champ) — elle n'est visible que par
   son propriétaire.
   v1.3.3 (8 déc. 2026, Steve : page profil = posts seulement, Pin on
   top, photos cliquables) : les posts du profil s'affichent dans
   l'ordre chronologique (plus récents d'abord) avec un seul post
   épinglé en haut (« Pin on top » dans le menu •••, local seulement) ;
   la photo de profil de chaque post est cliquable et ouvre la page du
   profil de l'auteur (profilePageUrl : @SteveFame -> sa carte
   créateur, votre identifiant -> votre carte, tout autre identifiant
   -> la page des profils — aucune carte dédiée pour lui pour
   l'instant, pages par utilisateur à venir côté serveur, Kit1).
   v1.3.2 (8 déc. 2026, Steve : un post, une seule apparition) : les
   doublons sont effacés des pages de profil — même id deux fois, même
   contenu exact deux fois, ou copie pure de republication dont la
   source est aussi dans la liste (le compteur Republier de la source
   garde la trace). Les citations gardent leur texte propre et restent
   affichées ; une republication dont la source a été effacée reste
   aussi (c'est la seule trace du post).
   Sauvegarde locale seulement (localStorage, ce navigateur) — comme les
   publications, le backend serveur qui synchronisera les profils est à
   venir (Kit1). L'identifiant est vérifié avec XchanGeHandles.checkHandle
   quand le module est chargé : un identifiant bloqué ou réservé à un
   autre est refusé, avec le message du module — le refus d'un identifiant
   bloqué indique famesoftwaresupport@gmail.com (demande de vérification /
   déblocage, ordre de Steve, 8 déc. 2026). Exception : @SteveFame /
   @StevePronovost, réservés à Steve, acceptés ici car cet éditeur est
   celui de son propre profil (profil local seulement).
   Deux portées : "mine" (carte « Votre profil ») et "creator" (carte
   @SteveFame) — le même formulaire sert aux deux.
   « Mes publications » : les posts du profil ont les MÊMES options que
   sur le fil (8 déc. 2026, Steve) — barre rouge v4.0.0 (J'aime /
   Je n'aime pas / Triste / Fâché, Republier ; Traduction en
   bouton texte rouge sous la barre, à droite ; pas de Commenter,
   pas de Copier / Partager), bouton du badge (Modifier / Effacer /
   Republier), texte en gros, médias, réponses. Même clé locale que
   le fil. Citer (❝) retiré partout le 8 déc. 2026 (Steve : le
   bouton Citer est retiré de la barre rouge, fil comme profil).
   v1.2.1 : liens des réseaux sociaux affichés un par ligne, espacés,
   sans « https:// » (www.facebook.com/…) — le href garde l'adresse
   complète. Sur les profils seulement (votre profil + carte créateur).
   ========================================================================== */
(function () {
  "use strict";

  var KEY = "xchange-my-profile-v1";
  var CREATOR_KEY = "xchange-creator-profile-v1";
  var MAX_PHOTO_BYTES = 2 * 1024 * 1024;
  var MAX_PHOTO_PX = 320;

  var FIELDS = ["name", "handle", "bio", "photo", "cover", "city", "country", "birthdate", "phone", "website"];

  function blankProfile() {
    return { name: "", handle: "", bio: "", photo: "", cover: "", city: "", country: "", birthdate: "",
      phone: "", website: "", social: ["", "", ""] };
  }

  /* Pays (8 déc. 2026, Steve) : [code ISO 3166-1 alpha-2, nom français,
     nom anglais]. Le Québec n'est pas un pays mais Steve l'a demandé
     dans la liste : code « QC », drapeau personnalisé XchanGe en SVG
     (assets/img/flag-quebec.svg, fleurdelisé créé à partir de l'image
     envoyée par Steve) — aucun emoji drapeau Unicode n'existe pour le
     Québec, Unicode ne le reconnaissant pas. Le pays est stocké par
     son code : l'affichage suit la langue courante (FR/EN). */
  var COUNTRIES = [
    ["QC", "Québec", "Quebec"],
    ["AF", "Afghanistan", "Afghanistan"],
    ["ZA", "Afrique du Sud", "South Africa"],
    ["AL", "Albanie", "Albania"],
    ["DZ", "Algérie", "Algeria"],
    ["DE", "Allemagne", "Germany"],
    ["AD", "Andorre", "Andorra"],
    ["AO", "Angola", "Angola"],
    ["AG", "Antigua-et-Barbuda", "Antigua and Barbuda"],
    ["SA", "Arabie saoudite", "Saudi Arabia"],
    ["AR", "Argentine", "Argentina"],
    ["AM", "Arménie", "Armenia"],
    ["AU", "Australie", "Australia"],
    ["AT", "Autriche", "Austria"],
    ["AZ", "Azerbaïdjan", "Azerbaijan"],
    ["BS", "Bahamas", "Bahamas"],
    ["BH", "Bahreïn", "Bahrain"],
    ["BD", "Bangladesh", "Bangladesh"],
    ["BB", "Barbade", "Barbados"],
    ["BE", "Belgique", "Belgium"],
    ["BZ", "Belize", "Belize"],
    ["BJ", "Bénin", "Benin"],
    ["BT", "Bhoutan", "Bhutan"],
    ["BY", "Biélorussie", "Belarus"],
    ["BO", "Bolivie", "Bolivia"],
    ["BA", "Bosnie-Herzégovine", "Bosnia and Herzegovina"],
    ["BW", "Botswana", "Botswana"],
    ["BR", "Brésil", "Brazil"],
    ["BN", "Brunéi", "Brunei"],
    ["BG", "Bulgarie", "Bulgaria"],
    ["BF", "Burkina Faso", "Burkina Faso"],
    ["BI", "Burundi", "Burundi"],
    ["KH", "Cambodge", "Cambodia"],
    ["CM", "Cameroun", "Cameroon"],
    ["CA", "Canada", "Canada"],
    ["CV", "Cap-Vert", "Cabo Verde"],
    ["CF", "République centrafricaine", "Central African Republic"],
    ["CL", "Chili", "Chile"],
    ["CN", "Chine", "China"],
    ["CY", "Chypre", "Cyprus"],
    ["CO", "Colombie", "Colombia"],
    ["KM", "Comores", "Comoros"],
    ["CG", "République du Congo", "Republic of the Congo"],
    ["CD", "République démocratique du Congo", "Democratic Republic of the Congo"],
    ["KR", "Corée du Sud", "South Korea"],
    ["KP", "Corée du Nord", "North Korea"],
    ["CR", "Costa Rica", "Costa Rica"],
    ["CI", "Côte d’Ivoire", "Côte d'Ivoire"],
    ["HR", "Croatie", "Croatia"],
    ["CU", "Cuba", "Cuba"],
    ["DK", "Danemark", "Denmark"],
    ["DJ", "Djibouti", "Djibouti"],
    ["DM", "Dominique", "Dominica"],
    ["EG", "Égypte", "Egypt"],
    ["AE", "Émirats arabes unis", "United Arab Emirates"],
    ["EC", "Équateur", "Ecuador"],
    ["ER", "Érythrée", "Eritrea"],
    ["ES", "Espagne", "Spain"],
    ["EE", "Estonie", "Estonia"],
    ["US", "États-Unis", "United States"],
    ["ET", "Éthiopie", "Ethiopia"],
    ["FJ", "Fidji", "Fiji"],
    ["FI", "Finlande", "Finland"],
    ["FR", "France", "France"],
    ["GA", "Gabon", "Gabon"],
    ["GM", "Gambie", "Gambia"],
    ["GE", "Géorgie", "Georgia"],
    ["GH", "Ghana", "Ghana"],
    ["GR", "Grèce", "Greece"],
    ["GD", "Grenade", "Grenada"],
    ["GT", "Guatemala", "Guatemala"],
    ["GN", "Guinée", "Guinea"],
    ["GQ", "Guinée équatoriale", "Equatorial Guinea"],
    ["GW", "Guinée-Bissau", "Guinea-Bissau"],
    ["GY", "Guyana", "Guyana"],
    ["HT", "Haïti", "Haiti"],
    ["HN", "Honduras", "Honduras"],
    ["HU", "Hongrie", "Hungary"],
    ["IN", "Inde", "India"],
    ["ID", "Indonésie", "Indonesia"],
    ["IQ", "Irak", "Iraq"],
    ["IR", "Iran", "Iran"],
    ["IE", "Irlande", "Ireland"],
    ["IS", "Islande", "Iceland"],
    ["IL", "Israël", "Israel"],
    ["IT", "Italie", "Italy"],
    ["JM", "Jamaïque", "Jamaica"],
    ["JP", "Japon", "Japan"],
    ["JO", "Jordanie", "Jordan"],
    ["KZ", "Kazakhstan", "Kazakhstan"],
    ["KE", "Kenya", "Kenya"],
    ["KG", "Kirghizistan", "Kyrgyzstan"],
    ["KI", "Kiribati", "Kiribati"],
    ["KW", "Koweït", "Kuwait"],
    ["LA", "Laos", "Laos"],
    ["LS", "Lesotho", "Lesotho"],
    ["LV", "Lettonie", "Latvia"],
    ["LB", "Liban", "Lebanon"],
    ["LR", "Libéria", "Liberia"],
    ["LY", "Libye", "Libya"],
    ["LI", "Liechtenstein", "Liechtenstein"],
    ["LT", "Lituanie", "Lithuania"],
    ["LU", "Luxembourg", "Luxembourg"],
    ["MK", "Macédoine du Nord", "North Macedonia"],
    ["MG", "Madagascar", "Madagascar"],
    ["MY", "Malaisie", "Malaysia"],
    ["MW", "Malawi", "Malawi"],
    ["MV", "Maldives", "Maldives"],
    ["ML", "Mali", "Mali"],
    ["MT", "Malte", "Malta"],
    ["MA", "Maroc", "Morocco"],
    ["MH", "Îles Marshall", "Marshall Islands"],
    ["MU", "Maurice", "Mauritius"],
    ["MR", "Mauritanie", "Mauritania"],
    ["MX", "Mexique", "Mexico"],
    ["FM", "Micronésie", "Micronesia"],
    ["MD", "Moldavie", "Moldova"],
    ["MC", "Monaco", "Monaco"],
    ["MN", "Mongolie", "Mongolia"],
    ["ME", "Monténégro", "Montenegro"],
    ["MZ", "Mozambique", "Mozambique"],
    ["MM", "Myanmar", "Myanmar"],
    ["NA", "Namibie", "Namibia"],
    ["NR", "Nauru", "Nauru"],
    ["NP", "Népal", "Nepal"],
    ["NI", "Nicaragua", "Nicaragua"],
    ["NE", "Niger", "Niger"],
    ["NG", "Nigéria", "Nigeria"],
    ["NO", "Norvège", "Norway"],
    ["NZ", "Nouvelle-Zélande", "New Zealand"],
    ["OM", "Oman", "Oman"],
    ["UG", "Ouganda", "Uganda"],
    ["UZ", "Ouzbékistan", "Uzbekistan"],
    ["PK", "Pakistan", "Pakistan"],
    ["PW", "Palaos", "Palau"],
    ["PA", "Panama", "Panama"],
    ["PG", "Papouasie-Nouvelle-Guinée", "Papua New Guinea"],
    ["PY", "Paraguay", "Paraguay"],
    ["NL", "Pays-Bas", "Netherlands"],
    ["PE", "Pérou", "Peru"],
    ["PH", "Philippines", "Philippines"],
    ["PL", "Pologne", "Poland"],
    ["PT", "Portugal", "Portugal"],
    ["QA", "Qatar", "Qatar"],
    ["DO", "République dominicaine", "Dominican Republic"],
    ["CZ", "Tchéquie", "Czechia"],
    ["RO", "Roumanie", "Romania"],
    ["GB", "Royaume-Uni", "United Kingdom"],
    ["RU", "Russie", "Russia"],
    ["RW", "Rwanda", "Rwanda"],
    ["KN", "Saint-Christophe-et-Niévès", "Saint Kitts and Nevis"],
    ["LC", "Sainte-Lucie", "Saint Lucia"],
    ["SM", "Saint-Marin", "San Marino"],
    ["VC", "Saint-Vincent-et-les-Grenadines", "Saint Vincent and the Grenadines"],
    ["SB", "Îles Salomon", "Solomon Islands"],
    ["SV", "Salvador", "El Salvador"],
    ["WS", "Samoa", "Samoa"],
    ["ST", "Sao Tomé-et-Principe", "São Tomé and Príncipe"],
    ["SN", "Sénégal", "Senegal"],
    ["RS", "Serbie", "Serbia"],
    ["SC", "Seychelles", "Seychelles"],
    ["SL", "Sierra Leone", "Sierra Leone"],
    ["SG", "Singapour", "Singapore"],
    ["SK", "Slovaquie", "Slovakia"],
    ["SI", "Slovénie", "Slovenia"],
    ["SO", "Somalie", "Somalia"],
    ["SD", "Soudan", "Sudan"],
    ["SS", "Soudan du Sud", "South Sudan"],
    ["LK", "Sri Lanka", "Sri Lanka"],
    ["SE", "Suède", "Sweden"],
    ["CH", "Suisse", "Switzerland"],
    ["SR", "Suriname", "Suriname"],
    ["SZ", "Eswatini", "Eswatini"],
    ["SY", "Syrie", "Syria"],
    ["TJ", "Tadjikistan", "Tajikistan"],
    ["TZ", "Tanzanie", "Tanzania"],
    ["TD", "Tchad", "Chad"],
    ["TH", "Thaïlande", "Thailand"],
    ["TL", "Timor-Leste", "Timor-Leste"],
    ["TG", "Togo", "Togo"],
    ["TO", "Tonga", "Tonga"],
    ["TT", "Trinité-et-Tobago", "Trinidad and Tobago"],
    ["TN", "Tunisie", "Tunisia"],
    ["TM", "Turkménistan", "Turkmenistan"],
    ["TR", "Turquie", "Türkiye"],
    ["TV", "Tuvalu", "Tuvalu"],
    ["UA", "Ukraine", "Ukraine"],
    ["UY", "Uruguay", "Uruguay"],
    ["VU", "Vanuatu", "Vanuatu"],
    ["VA", "Vatican", "Vatican City"],
    ["VE", "Venezuela", "Venezuela"],
    ["VN", "Vietnam", "Vietnam"],
    ["YE", "Yémen", "Yemen"],
    ["ZM", "Zambie", "Zambia"],
    ["ZW", "Zimbabwe", "Zimbabwe"]
  ];

  function countryEntry(code) {
    var c = String(code == null ? "" : code).trim().toUpperCase();
    if (!c) return null;
    for (var i = 0; i < COUNTRIES.length; i++) {
      if (COUNTRIES[i][0] === c) return { code: COUNTRIES[i][0], fr: COUNTRIES[i][1], en: COUNTRIES[i][2] };
    }
    return null;
  }
  /* Drapeau : emoji régional pour les codes ISO (CA → 🇨🇦), fleur de
     lys ⚜ pour le Québec (QC) en version texte seulement, rien pour
     un code inconnu. La version affichée au profil utilise
     flagHtmlForCountry (image SVG pour le Québec). */
  function flagForCountry(code) {
    var c = String(code == null ? "" : code).trim().toUpperCase();
    if (c === "QC") return "⚜";
    if (!/^[A-Z]{2}$/.test(c) || !countryEntry(c)) return "";
    return String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65,
      0x1F1E6 + c.charCodeAt(1) - 65);
  }
  /* Drapeau personnalisé du Québec (8 déc. 2026, Steve) : le fleurdelisé
     en SVG (assets/img/flag-quebec.svg), créé à partir de l'image
     envoyée par Steve. Ce n'est PAS un emoji Unicode officiel —
     Unicode ne reconnaît pas le Québec, donc aucun emoji drapeau
     Unicode officiel n'existe pour lui. Pour les autres pays, l'emoji
     régional ; rien pour un code inconnu. Retourne du HTML (balise
     <img> pour le Québec), à insérer avec innerHTML. */
  var FLAG_QUEBEC_URL = "assets/img/flag-quebec.svg";
  function flagHtmlForCountry(code) {
    var c = String(code == null ? "" : code).trim().toUpperCase();
    if (c === "QC") return "<img class=\"profile-country-flag-img\" src=\"" +
      FLAG_QUEBEC_URL + "\" alt=\"Drapeau du Québec\">";
    return flagForCountry(c);
  }
  function countryName(code, lang) {
    var e = countryEntry(code);
    if (!e) return "";
    return lang === "en" ? e.en : e.fr;
  }
  /* « 🇨🇦 Canada » / « ⚜ Québec » — vide si aucun pays choisi.
     Version texte seulement (tests, listes) ; l'affichage au profil
     utilise countryDisplayHtml. */
  function countryDisplay(code, lang) {
    var name = countryName(code, lang);
    if (!name) return "";
    var flag = flagForCountry(code);
    return flag ? flag + " " + name : name;
  }
  /* « 🇨🇦 Canada » / « [drapeau SVG] Québec » — vide si aucun pays
     choisi. Version HTML pour l'affichage au profil (innerHTML) : le
     Québec y montre son drapeau personnalisé, pas la fleur de lys. */
  function countryDisplayHtml(code, lang) {
    var name = countryName(code, lang);
    if (!name) return "";
    var flag = flagHtmlForCountry(code);
    return flag ? flag + " " + name : name;
  }

  function load(key) {
    /* Stockage IndexedDB (8 déc. 2026, Steve : xchange-indexeddb.js) :
       le profil est lu dans le cache du module quand il est chargé. */
    if (typeof window !== "undefined" && window.XchanGeDB) {
      try {
        var fromDb = window.XchanGeDB.profile(
          key === "xchange-creator-profile-v1" ? "creator" : "mine");
        if (fromDb) {
          var outDb = blankProfile();
          FIELDS.forEach(function (f) { if (typeof fromDb[f] === "string") outDb[f] = fromDb[f]; });
          if (Array.isArray(fromDb.social)) outDb.social = [fromDb.social[0] || "", fromDb.social[1] || "", fromDb.social[2] || ""];
          return outDb;
        }
      } catch (e) {}
    }
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      var p = JSON.parse(raw);
      if (!p || typeof p !== "object") return null;
      var out = blankProfile();
      FIELDS.forEach(function (f) { if (typeof p[f] === "string") out[f] = p[f]; });
      if (Array.isArray(p.social)) out.social = [p.social[0] || "", p.social[1] || "", p.social[2] || ""];
      return out;
    } catch (e) { return null; }
  }

  function save(key, profile) {
    try {
      profile.updatedAt = new Date().toISOString();
      /* Stockage IndexedDB (8 déc. 2026, Steve) : le profil part en
         IndexedDB, avec miroir localStorage dans le module. */
      if (typeof window !== "undefined" && window.XchanGeDB) {
        try {
          window.XchanGeDB.saveProfile(
            key === "xchange-creator-profile-v1" ? "creator" : "mine", profile);
          return true;
        } catch (e) {}
      }
      localStorage.setItem(key, JSON.stringify(profile));
      return true;
    } catch (e) { return false; }
  }

  function clearStored(key) {
    try { localStorage.removeItem(key); } catch (e) {}
  }

  function normalizeHandle(h) {
    return String(h == null ? "" : h).trim().replace(/^@/, "");
  }

  /* Validation de l'identifiant. `checker` = XchanGeHandles.checkHandle
     quand il est chargé, sinon une validation de base (longueur). */
  function validateHandle(handle, checker) {
    var h = normalizeHandle(handle);
    if (h.length < 3) return { ok: false, code: "too_short",
      message: "Identifiant trop court : choisissez au moins 3 caractères." };
    if (h.length > 30) return { ok: false, code: "too_long",
      message: "Identifiant trop long : 30 caractères maximum." };
    if (/^stevefame$/i.test(h) || /^stevepronovost$/i.test(h)) {
      return { ok: true, code: "reserved_owner",
        message: "Identifiant créateur — réservé à Steve." };
    }
    if (typeof checker === "function") {
      var r = checker(h, { isOwner: false });
      if (r && r.status === "ok") return { ok: true, code: r.code || "ok", message: r.message || "" };
      return { ok: false, code: (r && r.code) || "blocked",
        message: (r && r.message) || "Cet identifiant ne peut pas être utilisé. Pour demander la vérification / le déblocage, écrivez à famesoftwaresupport@gmail.com." };
    }
    return { ok: true, code: "ok_unchecked", message: "" };
  }

  function validUrl(v) {
    if (!v) return true;
    try { var u = new URL(v); return u.protocol === "http:" || u.protocol === "https:"; }
    catch (e) { return false; }
  }

  /* Texte affiché d'un lien : sans le protocole (8 déc. 2026, Steve) —
     « https://www.facebook.com/… » s'affiche « www.facebook.com/… ».
     Le href garde l'adresse complète, le lien reste cliquable. */
  function displayUrl(url) {
    return String(url || "").replace(/^https?:\/\//i, "");
  }

  function validPhone(v) {
    if (!v) return true;
    return /^[+()\-.\s\d]{7,25}$/.test(v.trim());
  }

  /* Valide tout le formulaire. Retourne { ok, errors: { champ: message } }. */
  function validateProfile(p, checker) {
    var errors = {};
    var hv = validateHandle(p.handle, checker);
    if (!hv.ok) errors.handle = hv.message;
    if (p.name && p.name.length > 60) errors.name = "Nom trop long : 60 caractères maximum.";
    if (p.bio && p.bio.length > 280) errors.bio = "Biographie trop longue : 280 caractères maximum.";
    if (p.city && p.city.length > 60) errors.city = "Ville trop longue : 60 caractères maximum.";
    if (p.country && !countryEntry(p.country)) errors.country = "Pays invalide : choisissez un pays dans la liste.";
    if (p.birthdate && !/^\d{4}-\d{2}-\d{2}$/.test(p.birthdate)) errors.birthdate = "Date de naissance invalide.";
    if (!validPhone(p.phone)) errors.phone = "Numéro de téléphone invalide.";
    if (!validUrl(p.website)) errors.website = "Site Web invalide : commencez par https://.";
    (p.social || []).forEach(function (s, i) {
      if (s && !validUrl(s)) errors["social" + i] = "Lien invalide : commencez par https://.";
    });
    if (p.photo && p.photo.length > 400000) errors.photo = "Photo trop lourde : choisissez une image plus petite.";
    if (p.cover && p.cover.length > 400000) errors.cover = "Photo de couverture trop lourde : choisissez une image plus petite.";
    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  /* Photo : fichier -> data URL JPEG (avatar 320 px max, couverture 1280 px max). */
  function fileToPhoto(file, done, maxPx) {
    if (!file) { done(null, null); return; }
    if (file.size > MAX_PHOTO_BYTES) { done(null, "Fichier trop lourd : 2 Mo maximum."); return; }
    if (!/^image\//.test(file.type || "")) { done(null, "Choisissez un fichier image."); return; }
    var limit = maxPx || MAX_PHOTO_PX;
    var reader = new FileReader();
    reader.onerror = function () { done(null, "Impossible de lire cette image."); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { done(null, "Impossible de lire cette image."); };
      img.onload = function () {
        try {
          var scale = Math.min(1, limit / Math.max(img.width, img.height));
          var c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.width * scale));
          c.height = Math.max(1, Math.round(img.height * scale));
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          done(c.toDataURL("image/jpeg", 0.85), null);
        } catch (e) { done(reader.result, null); }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function esc(s) { return String(s == null ? "" : s); }

  function lang() {
    return (typeof document !== "undefined" && document.documentElement.lang === "en") ? "en" : "fr";
  }
  function t(fr, en) { return lang() === "en" ? en : fr; }

  /* Pastille XG + badge sous l'identifiant (style capture, 8 déc. 2026).
     Les injecteurs (creator-account.js, badges.js) sautent les cartes de
     profil : c'est ce module, qui rend le profil, qui remplit
     l'emplacement dédié .profile-badge-slot, jamais à côté du nom. */
  function badgePillHtml(badge) {
    if (typeof window !== "undefined" && window.XchanGeBadges &&
        typeof window.XchanGeBadges.badgeHTML === "function") {
      return window.XchanGeBadges.badgeHTML(badge);
    }
    var labels = { diamond: t("Diamant", "Diamond"), gold: t("Or", "Gold"),
      silver: t("Argent", "Silver"), blue: t("Bleu", "Blue"),
      green: t("Vert", "Green"), white: t("Standard", "Standard") };
    return "<span class='badge badge-" + badge + "'><span class='badge-xg'>XG</span>" +
      "<span class='badge-label'>" + (labels[badge] || badge) + "</span></span>";
  }
  function badgeForHandle(handle) {
    if (typeof window !== "undefined" && window.XchanGeBadges &&
        typeof window.XchanGeBadges.getBadgeForHandle === "function") {
      return window.XchanGeBadges.getBadgeForHandle(handle);
    }
    return handle && String(handle).toLowerCase() === "stevefame" ? "diamond" : "white";
  }
  function renderBadgeSlot(slotId, handle) {
    var slot = document.getElementById(slotId);
    if (!slot) return;
    slot.innerHTML = handle ? badgePillHtml(badgeForHandle(handle)) : "";
  }

  /* Pays sur la page personnelle seulement (8 déc. 2026, Steve) :
     drapeau + nom sous le nom / identifiant / badge (ligne
     .profile-country, dans le bloc identité) et dans la liste des
     infos (ligne « Pays » après « Ville actuelle »). Jamais dans le
     fil, jamais sur les posts : bylineHtml n'y touche pas.
     Les éléments sont créés par ce module s'ils n'existent pas dans
     profils.html — le HTML partagé n'est pas touché. Sans pays choisi,
     la ligne d'identité est cachée et la case infos reste vide. */
  function ensureCountryStyle() {
    if (typeof document === "undefined") return;
    if (document.getElementById("xchange-country-style")) return;
    var head = document.head;
    if (!head) return;
    var s = document.createElement("style");
    s.id = "xchange-country-style";
    s.textContent = ".profile-country{margin:.2rem 0 0;font-size:1rem;line-height:1.4}" +
      ".profile-country-flag{font-size:1.3rem;margin-right:.35rem}" +
      ".profile-country-flag-img{width:1.5em;height:1em;vertical-align:-.12em;margin-right:.35rem;" +
      "border:1px solid rgba(255,255,255,.3);border-radius:2px}";
    head.appendChild(s);
  }
  function countryIds(prefix) {
    if (prefix === "creator") return { line: "creator-country", badge: "creator-badge",
      city: "creator-city", info: "creator-country-info" };
    return { line: "my-profile-country", badge: "my-profile-badge",
      city: "my-profile-city", info: "my-profile-country-info" };
  }
  function ensureCountryElements(prefix) {
    if (typeof document === "undefined") return null;
    ensureCountryStyle();
    var ids = countryIds(prefix);
    var line = document.getElementById(ids.line);
    if (!line) {
      var badge = document.getElementById(ids.badge);
      if (!badge || !badge.parentNode) return null;
      line = document.createElement("p");
      line.className = "profile-country";
      line.id = ids.line;
      badge.after(line);
    }
    var info = document.getElementById(ids.info);
    if (!info) {
      var cityDd = document.getElementById(ids.city);
      if (!cityDd || !cityDd.parentNode) return { line: line, info: null };
      var dt = document.createElement("dt");
      dt.setAttribute("data-fr", "Pays");
      dt.setAttribute("data-en", "Country");
      dt.textContent = t("Pays", "Country");
      info = document.createElement("dd");
      info.id = ids.info;
      cityDd.after(dt);
      dt.after(info);
    }
    return { line: line, info: info };
  }
  function renderCountry(prefix, code) {
    var els = ensureCountryElements(prefix);
    if (!els) return;
    var display = countryDisplayHtml(code, lang());
    if (els.line) {
      els.line.innerHTML = display;
      els.line.hidden = !display;
    }
    if (els.info) els.info.innerHTML = display;
  }

  /* Remplit la carte « Votre profil » avec le profil enregistré. */
  function renderMyProfile(p) {
    var card = document.getElementById("my-profile-card");
    if (!card) return;
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v || ""; };
    /* Le nom est dans un h3 avec data-fr : on retire ces attributs une
       fois le nom affiché, sinon la bascule FR/EN l'écraserait. */
    var nameEl = document.getElementById("my-profile-name");
    if (nameEl) {
      nameEl.textContent = p.name || t("Votre profil", "Your profile");
      nameEl.removeAttribute("data-fr");
      nameEl.removeAttribute("data-en");
    }
    set("my-profile-handle", p.handle ? "@" + p.handle : "");
    renderBadgeSlot("my-profile-badge", p.handle);
    set("my-profile-bio", p.bio);
    set("my-profile-city", p.city);
    renderCountry("my", p.country);
    set("my-profile-birthdate", p.birthdate);
    set("my-profile-phone", p.phone);
    var cover = document.getElementById("my-profile-cover");
    if (cover) { cover.src = p.cover || ""; cover.hidden = !p.cover; }
    var site = document.getElementById("my-profile-website");
    if (site) { site.textContent = p.website || ""; site.href = p.website || ""; }
    var social = document.getElementById("my-profile-social");
    if (social) {
      social.innerHTML = "";
      (p.social || []).filter(Boolean).forEach(function (url) {
        var a = document.createElement("a");
        /* Un lien par ligne, espacés (CSS .profile-social-link), texte
           sans « https:// » — le href garde l'adresse complète. */
        a.href = url; a.textContent = displayUrl(url); a.rel = "noopener";
        a.className = "profile-social-link";
        social.appendChild(a);
      });
    }
    var photo = document.getElementById("my-profile-photo");
    if (photo) { photo.src = p.photo || ""; photo.hidden = !p.photo; }
    var empty = document.getElementById("my-profile-empty");
    if (empty) empty.hidden = true;
    var filled = document.getElementById("my-profile-filled");
    if (filled) filled.hidden = false;
  }

  /* Applique les modifications de Steve à sa carte créateur (ce navigateur). */
  function renderCreatorOverrides(p) {
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v || ""; };
    set("creator-name", p.name || "Steve Fame");
    set("creator-handle", p.handle ? "@" + p.handle : "@SteveFame");
    renderBadgeSlot("creator-badge", p.handle || "SteveFame");
    set("creator-bio", p.bio);
    var photo = document.getElementById("creator-photo-img");
    if (photo && p.photo) photo.src = p.photo;
    var site = document.getElementById("creator-website");
    if (site) { site.textContent = p.website || ""; site.href = p.website || ""; if (!p.website) site.removeAttribute("href"); }
    var social = document.getElementById("creator-social");
    if (social) {
      social.innerHTML = "";
      (p.social || []).filter(Boolean).forEach(function (url) {
        var a = document.createElement("a");
        /* Un lien par ligne, espacés (CSS .profile-social-link), texte
           sans « https:// » — le href garde l'adresse complète. */
        a.href = url; a.textContent = displayUrl(url); a.rel = "noopener";
        a.className = "profile-social-link";
        social.appendChild(a);
      });
    }
    var city = document.getElementById("creator-city");
    if (city) city.textContent = p.city || "";
    renderCountry("creator", p.country);
    var phone = document.getElementById("creator-phone");
    if (phone) phone.textContent = p.phone || "";
    var cover = document.getElementById("creator-cover");
    if (cover) { cover.src = p.cover || ""; cover.hidden = !p.cover; }
  }

  /* « Mes publications » : les posts locaux de ce navigateur, sur le profil.
     Mêmes options que sur le fil (8 déc. 2026, Steve) : barre rouge
     v4.0.0 (J'aime / Je n'aime pas / Triste / Fâché, Republier ;
     Traduction en bouton texte rouge sous la barre, à droite ; pas de
     Commenter, pas de Copier / Partager), bouton du badge (Modifier /
     Effacer / Republier), texte en gros en haut, médias, réponses.
     Citer retiré partout le 8 déc. 2026 (Steve : bouton Citer
     retiré de la barre rouge, fil comme profil).
     Même clé locale que le fil : une modification ici se voit sur le fil. */
  var POSTS_KEY = "xchange-local-posts-v1";

  /* Version unique d'un post modifié (8 déc. 2026, Steve : seule la
     version modifiée doit apparaître, nulle part l'ancienne — ni sur
     le fil, ni sur le profil). Même règle que sur le fil (fame.js) :
     id stable par post, republications et citations pures liées à leur
     source (repostOf / quoteOf) et remises à jour à chaque modification. */
  var __postSeq = 0;
  function newPostId() {
    __postSeq += 1;
    return "p" + Date.now().toString(36) + __postSeq.toString(36) +
      Math.floor(Math.random() * 1296).toString(36);
  }
  function ensurePostIds(list) {
    var changed = false;
    list.forEach(function (p) {
      if (p && !p.id) { p.id = newPostId(); changed = true; }
    });
    return changed;
  }
  /* Statistiques du post (8 déc. 2026, Steve) : nombres de J'aime /
     Je n'aime pas / Triste / Fâché / Republier, affichés sous la barre
     rouge de chaque post. Même règle que sur le fil (fame.js) : local
     seulement, un seul vote par post et par navigateur. */
  function emptyCounts() { return { like: 0, dislike: 0, sad: 0, angry: 0, repost: 0, views: 0 }; }
  function ensurePostCounts(list) {
    var changed = false;
    list.forEach(function (p) {
      if (!p) return;
      if (!p.counts || typeof p.counts !== "object") {
        p.counts = emptyCounts();
        if (p.vote && p.counts.hasOwnProperty(p.vote)) p.counts[p.vote] = 1;
        else if (p.liked) p.counts.like = 1;
        changed = true;
      } else {
        ["like", "dislike", "sad", "angry", "repost", "views"].forEach(function (k) {
          if (typeof p.counts[k] !== "number" || p.counts[k] < 0) { p.counts[k] = 0; changed = true; }
        });
      }
    });
    return changed;
  }
  function countNum(v) { var x = parseInt(v, 10); return (isNaN(x) || x < 0) ? 0 : x; }
  function rebuildQuoteText(oldQuote, newSourceText) {
    var m = /^« ([\s\S]*) » — ([\s\S]*)$/.exec(oldQuote || "");
    var by = m ? m[2] : "";
    return by ? "« " + (newSourceText || "") + " » — " + by
      : "« " + (newSourceText || "") + " »";
  }
  function syncLinkedCopies(list) {
    var byId = {};
    list.forEach(function (p) { if (p && p.id) byId[p.id] = p; });
    var changed = false;
    list.forEach(function (q) {
      if (!q) return;
      var src = (q.repostOf && byId[q.repostOf]) ||
        (q.quoteOf && byId[q.quoteOf]) || null;
      if (!src) return;
      if (q.repostOf) {
        if (q.text !== src.text) { q.text = src.text; changed = true; }
        var qm = JSON.stringify(Array.isArray(q.media) ? q.media : []);
        var sm = JSON.stringify(Array.isArray(src.media) ? src.media : []);
        if (qm !== sm) { q.media = (src.media || []).slice(); changed = true; }
      } else if (q.quoteOf) {
        var newQt = q.quoteBy ? "« " + (src.text || "") + " » — " + q.quoteBy
          : rebuildQuoteText(q.text, src.text);
        if (q.quotePrefix && q.text.indexOf(q.quotePrefix) === 0) {
          var nt = newQt + q.text.slice(q.quotePrefix.length);
          if (nt !== q.text) { q.text = nt; changed = true; }
          if (q.quotePrefix !== newQt) { q.quotePrefix = newQt; changed = true; }
        } else if (!q.quotePrefix) {
          if (q.text !== newQt) { q.text = newQt; changed = true; }
        }
      }
    });
    return changed;
  }

  /* Doublons du profil (8 déc. 2026, Steve : un post, une seule
     apparition sur les pages de profil). Trois cas :
     1. même id deux fois (double enregistrement) — on garde la 1re ;
     2. même contenu exact deux fois (même auteur, même texte, mêmes
        médias, même date de création — copies d'avant les id stables)
        — on garde la 1re ; deux posts au texte identique mais publiés
        à des moments différents gardent des dates différentes et
        restent tous les deux affichés ;
     3. copie pure de republication (repostOf) dont la source est aussi
        dans la liste : la copie n'apporte rien, la source est déjà là
        (le compteur Republier de la source garde la trace) — on ne
        montre que la source. Si la source a été effacée, la copie
        reste : c'est la seule trace du post.
     Les citations (quoteOf + commentaire propre) ne sont pas des
     doublons : leur texte propre diffère de la source, elles restent
     affichées. dropReposts=false : règles 1 et 2 seulement (nettoyage
     du stockage, sans toucher aux republications) ; true : les trois
     règles (rendu du profil). */
  function postSignature(p) {
    var media = "";
    try { media = JSON.stringify(Array.isArray(p.media) ? p.media : []); } catch (e) { media = ""; }
    return (p.authorHandle || "vous") + "|" + (p.text || "") + "|" + media + "|" + (p.createdAt || p.date || "");
  }
  function dedupePosts(list, dropReposts) {
    var seenIds = {};
    var seenContent = {};
    var ids = {};
    list.forEach(function (p) { if (p && p.id) ids[p.id] = true; });
    var out = [];
    list.forEach(function (p) {
      if (!p) return;
      if (p.id) {
        if (seenIds[p.id]) return;
        seenIds[p.id] = true;
      }
      if (dropReposts && p.repostOf && ids[p.repostOf]) return;
      var sig = postSignature(p);
      if (seenContent[sig]) return;
      seenContent[sig] = true;
      out.push(p);
    });
    return out;
  }

  /* Ordre chronologique + épinglage (8 déc. 2026, Steve : seuls les
     posts s'affichent sous le profil, du plus récent au plus ancien,
     avec « Pin on top »). Un seul post épinglé à la fois : épingler un
     autre post désépingle le précédent ; désépingler remet le post à
     sa place chronologique. pinnedAt = date d'épinglage (ms) ; absent
     ou 0 = non épinglé. Local seulement (même clé que les posts) — la
     synchro serveur est à venir (Kit1). */
  function postTime(p) {
    if (!p) return 0;
    var c = Number(p.createdAt);
    if (isFinite(c) && c > 0) return c;
    var d = Date.parse(p.date || "");
    return isFinite(d) ? d : 0;
  }
  function isPinned(p) { return !!(p && p.pinnedAt); }
  function sortProfilePosts(entries) {
    return entries.slice().sort(function (a, b) {
      var pa = isPinned(a.post), pb = isPinned(b.post);
      if (pa !== pb) return pa ? -1 : 1;
      if (pa && pb) return (Number(b.post.pinnedAt) || 0) - (Number(a.post.pinnedAt) || 0);
      var time = postTime(b.post) - postTime(a.post);
      if (time !== 0) return time;
      return a.index - b.index;
    });
  }
  function togglePinPost(posts, index) {
    var cur = posts && posts[index];
    if (!cur) return false;
    if (isPinned(cur)) { delete cur.pinnedAt; return true; }
    posts.forEach(function (p) { if (p && p !== cur) delete p.pinnedAt; });
    cur.pinnedAt = Date.now();
    return true;
  }

  function loadPosts() {
    /* Stockage IndexedDB (8 déc. 2026, Steve) : lecture du cache. */
    var posts = null;
    if (typeof window !== "undefined" && window.XchanGeDB) {
      try { posts = window.XchanGeDB.posts(); } catch (e) { posts = null; }
    }
    if (!posts) {
      try {
        posts = JSON.parse(localStorage.getItem(POSTS_KEY) || "[]");
        if (!Array.isArray(posts)) return [];
      } catch (e) { return []; }
    }
    /* Toute lecture remet les copies liées à jour depuis leur source :
       l'ancienne version d'un post modifié ne s'affiche nulle part. */
    var __migrated = ensurePostIds(posts);
    __migrated = ensurePostCounts(posts) || __migrated;
    __migrated = syncLinkedCopies(posts) || __migrated;
    /* Doublons exacts effacés du stockage (règles 1 et 2) : un post,
       une seule apparition — aussi sur le fil, qui lit la même clé. */
    var __deduped = dedupePosts(posts, false);
    if (__deduped.length !== posts.length) {
      posts.length = 0;
      __deduped.forEach(function (p) { posts.push(p); });
      __migrated = true;
    }
    if (__migrated) savePosts(posts);
    return posts;
  }

  function savePosts(posts) {
    /* Stockage IndexedDB (8 déc. 2026, Steve) : persistance en
       IndexedDB, repli localStorage dans le module. */
    if (typeof window !== "undefined" && window.XchanGeDB) {
      try { window.XchanGeDB.savePosts(posts); return true; } catch (e) {}
    }
    try { localStorage.setItem(POSTS_KEY, JSON.stringify(posts)); return true; }
    catch (e) { return false; }
  }


  /* Photo + nom + identifiant de l'auteur en haut de chaque post
     (8 déc. 2026, Steve) : la photo de profil de l'auteur s'affiche
     à côté de son nom et de son identifiant, en haut du post — avant
     le texte. Résolu à l'affichage depuis le profil enregistré dans
     ce navigateur, donc changer sa photo met à jour tous ses posts.
     Repli : initiale dans un cercle quand l'auteur n'a pas de photo
     (autre identifiant, profil non enregistré ici). Un post peut
     aussi porter authorPhoto / authorName (données serveur à venir) :
     ces champs priment. */
  function readStoredProfile(key) {
    /* Stockage IndexedDB (8 déc. 2026, Steve) : lecture du cache. */
    if (typeof window !== "undefined" && window.XchanGeDB) {
      try {
        var fromDb = window.XchanGeDB.profile(
          key === "xchange-creator-profile-v1" ? "creator" : "mine");
        if (fromDb) return fromDb;
      } catch (e) {}
    }
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return (parsed && typeof parsed === "object") ? parsed : null;
    } catch (e) { return null; }
  }
  /* Page de profil d'un identifiant (8 déc. 2026, Steve : photo de
     profil cliquable partout sur XchanGe) : @SteveFame (ou
     @StevePronovost) -> sa carte créateur sur profils.html, votre
     propre identifiant (ou « vous », sans identifiant) -> votre carte,
     tout autre identifiant -> la page des profils (aucune carte dédiée
     pour lui pour l'instant — les pages par utilisateur sont à venir
     côté serveur, Kit1). Mêmes règles dans fame.js, xchange-ads.js,
     xchange-messagerie.js et xchange-search.js. */
  function ownHandle() {
    try {
      if (typeof localStorage === "undefined") return "";
      var raw = localStorage.getItem(KEY);
      if (!raw) return "";
      var p = JSON.parse(raw);
      return (p && p.handle) ? String(p.handle).replace(/^@/, "").toLowerCase() : "";
    } catch (e) { return ""; }
  }
  function profilePageUrl(handle) {
    var h = String(handle == null ? "" : handle).replace(/^@/, "").trim().toLowerCase();
    if (h === "stevefame" || h === "stevepronovost") return "profils.html#creator-profile";
    if (!h || h === "vous" || h === "you" || h === ownHandle()) return "profils.html#my-profile-card";
    return "profils.html";
  }

  function authorInfo(p) {
    var handle = String((p && p.authorHandle) || "vous").replace(/^@/, "");
    var key = handle.toLowerCase();
    var name = (p && p.authorName) ? String(p.authorName) : "";
    var displayHandle = "";
    var photo = (p && p.authorPhoto) ? String(p.authorPhoto) : "";
    if (key === "vous" || key === "") {
      var mine = readStoredProfile("xchange-my-profile-v1");
      if (mine) {
        if (!name && mine.name) name = String(mine.name);
        if (!photo && mine.photo) photo = String(mine.photo);
        if (mine.handle) displayHandle = "@" + String(mine.handle).replace(/^@/, "");
      }
      if (!name) name = t("vous", "you");
    } else if (key === "stevefame") {
      var creator = readStoredProfile("xchange-creator-profile-v1");
      if (creator) {
        if (!name && creator.name) name = String(creator.name);
        if (!photo && creator.photo) photo = String(creator.photo);
        if (creator.handle) displayHandle = "@" + String(creator.handle).replace(/^@/, "");
      }
      if (!name) name = "Steve Fame";
      if (!displayHandle) displayHandle = "@SteveFame";
      if (!photo) photo = "assets/img/stevefame-profile.jpg";
    } else {
      if (!name) {
        name = (typeof window !== "undefined" && window.XchanGeBadges && typeof window.XchanGeBadges.displayHandle === "function")
          ? window.XchanGeBadges.displayHandle(handle) : "@" + handle;
      }
      displayHandle = "@" + handle;
    }
    var initial = (name || "?").replace(/^@/, "").charAt(0).toUpperCase() || "?";
    return { name: name, handle: displayHandle, photo: photo, initial: initial };
  }
  function bylineHtml(p) {
    var a = authorInfo(p);
    /* Photo cliquable (8 déc. 2026, Steve) : un clic sur la photo de
       profil de l'auteur ouvre sa page (lien réel, pas un bouton). */
    var url = profilePageUrl(a.handle || (p && p.authorHandle) || "");
    var label = (t("Voir le profil de ", "View the profile of ") + a.name)
      .replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/"/g, "&quot;");
    var photoHtml = a.photo
      ? "<img class='post-byline-photo' src='" + esc(a.photo) + "' alt=''>"
      : "<span class='post-byline-photo post-byline-photo-fallback' aria-hidden='true'>" + esc(a.initial) + "</span>";
    photoHtml = "<a class='post-byline-photo-link' href='" + esc(url) + "' aria-label='" + label + "'>" + photoHtml + "</a>";
    /* Pastille du badge après l'identifiant seulement (8 déc. 2026,
       Steve, capture 6692_41_arjd.jpg) : jamais après le nom. Le
       badge Standard (blanc) n'a pas de pastille dans l'en-tête,
       comme sous le texte (bouton •••). */
    var badge = (p && p.badge) || "";
    if (!badge || badge === "white") badge = badgeForHandle(a.handle);
    var badgePill = (!badge || badge === "white") ? "" : badgePillHtml(badge);
    return "<div class='post-byline'>" + photoHtml +
      "<span class='post-byline-names'><span class='post-byline-name'>" + esc(a.name) + "</span>" +
      (a.handle ? "<span class='post-byline-handle'>" + esc(a.handle) + badgePill + "</span>" : "") + "</span></div>";
  }

  /* Lecteurs embarqués YouTube + Spotify (8 déc. 2026, Steve) : même
     règle que le fil — lien collé dans le texte ou entrée média de
     type "youtube" / "spotify" devient un lecteur dans le post
     (module xchange-embeds.js). Sans le module, lien cliquable. */
  function profileEmbedsApi() {
    return (typeof window !== "undefined") ? window.XchanGeEmbeds : null;
  }
  function profilePostTextHtml(p) {
    var E = profileEmbedsApi();
    if (E && typeof E.renderPostText === "function") {
      try { return "<p class='post-text profile-post-text'>" + E.renderPostText(p.text) + "</p>"; } catch (e) {}
    }
    return "<p class='post-text profile-post-text'>" + esc(p.text) + "</p>";
  }
  function profileMediaHtml(p) {
    var E = profileEmbedsApi();
    var media = Array.isArray(p.media) ? p.media : [];
    /* Post audio (8 déc. 2026, Steve) : jamais de vidéo sur le même
       post qu'un audio — même règle que le fil, l'audio gagne. */
    /* Extrait Spotify (8 déc. 2026, Steve) : un extrait est de la
       musique — il compte comme un audio : jamais de vidéo sur le
       même post qu'un extrait, comme pour un post audio. */
    if (media.some(function (m) { var ty = m && String(m.type || "").toLowerCase(); return ty === "audio" || ty === "spotify-excerpt"; })) {
      media = media.filter(function (m) { return !(m && String(m.type || "").toLowerCase() === "video"); });
    }
    var imgs = media.map(function (m) {
      if (!m || !m.src) return "";
      var mt = String(m.type || "").toLowerCase();
      if (mt === "youtube" || mt === "spotify" || mt === "spotify-excerpt") {
        if (E) return ""; /* rendu par les embeds ci-dessous */
        return "<p class='post-link-wrap'><a class='post-link' href='" + esc(m.src) + "' target='_blank' rel='noopener noreferrer'>" + esc(m.src) + "</a></p>";
      }
      if (mt === "video") return "<video class='post-media-video' src='" + esc(m.src) + "' controls preload='metadata'></video>";
      if (mt === "audio") return "<audio class='post-media-audio' src='" + esc(m.src) + "' controls preload='metadata'></audio>";
      return "<img class='post-media-img' src='" + esc(m.src) + "' alt=''>";
    }).join("");
    var embeds = "";
    if (E && typeof E.embedsHtmlForPost === "function") {
      try { embeds = E.embedsHtmlForPost(p); } catch (e) { embeds = ""; }
    }
    /* Aperçus de liens (8 déc. 2026, Steve) : chaque lien du post
       (hors YouTube / Spotify) affiche une carte d'aperçu — image,
       titre, contenu — et s'ouvre dans XchanGe quand c'est possible. */
    var previews = "";
    var LP = (typeof window !== "undefined") ? window.XchanGeLinkPreviews : null;
    if (LP && typeof LP.previewsHtmlForPost === "function") {
      try { previews = LP.previewsHtmlForPost(p); } catch (e) { previews = ""; }
    }
    if (!imgs && !embeds && !previews) return "";
    return (imgs ? "<div class='post-media'>" + imgs + "</div>" : "") + embeds + previews;
  }

  /* Barre rouge des options v4.0.0 (8 déc. 2026, modèle de Steve) :
     même que le fil (Citer retiré partout le 8 déc. 2026, Steve) —
     une seule ligne, rouge, en bas de l'image (ou du texte
     sans média) : J'aime / Je n'aime pas / Triste / Fâché, Republier.
     Traduction en bouton texte rouge sous la barre, à droite.
     Pas de Commenter, pas de Copier / Partager. */
  /* Statistiques du post (8 déc. 2026, Steve) : affichées sous la
     barre rouge — J'aime, Je n'aime pas, Triste, Fâché, Republier. */
  function profileStatsHtml(p) {
    var c = (p && p.counts) || emptyCounts();
    return "<p class='post-stats' aria-label='" + esc(t("Statistiques du post", "Post statistics")) + "'>" +
      "<span class='post-stat' data-stat='like'>👍 <b>" + countNum(c.like) + "</b></span>" +
      "<span class='post-stat' data-stat='dislike'>👎 <b>" + countNum(c.dislike) + "</b></span>" +
      "<span class='post-stat' data-stat='sad'>😢 <b>" + countNum(c.sad) + "</b></span>" +
      "<span class='post-stat' data-stat='angry'>😡 <b>" + countNum(c.angry) + "</b></span>" +
      "<span class='post-stat' data-stat='repost'>" + esc(t("Republier", "Repost")) + " <b>" + countNum(c.repost) + "</b></span>" +
      "<span class='post-stat' data-stat='views'>👁 " + esc(t("Vues", "Views")) + " <b>" + countNum(c.views) + "</b></span></p>";
  }

  function profileBarHtml(p) {
    var vote = p.vote || (p.liked ? "like" : null);
    var tr = (typeof window !== "undefined" && window.XchanGeAutoTranslate) || null;
    var target = tr && typeof tr.targetLang === "function" ? tr.targetLang() : (document.documentElement.lang === "en" ? "fr" : "en");
    var trBtnLabel = t("Traduire", "Translate") + " (" + (target === "en" ? "EN" : "FR") + ")";
    return "<div class='post-actions-bar' role='group' aria-label='" + esc(t("Actions du post", "Post actions")) + "'>" +
      "<button type='button' class='post-action-btn" + (vote === "like" ? " on" : "") + "' data-vote='like' aria-label='" + esc(t("J'aime", "Like")) + "' title='" + esc(t("J'aime", "Like")) + "'>👍</button>" +
      "<button type='button' class='post-action-btn" + (vote === "dislike" ? " on" : "") + "' data-vote='dislike' aria-label='" + esc(t("Je n'aime pas", "Dislike")) + "' title='" + esc(t("Je n'aime pas", "Dislike")) + "'>👎</button>" +
      "<button type='button' class='post-action-btn" + (vote === "sad" ? " on" : "") + "' data-vote='sad' aria-label='" + esc(t("Triste", "Sad")) + "' title='" + esc(t("Triste", "Sad")) + "'>😢</button>" +
      "<button type='button' class='post-action-btn" + (vote === "angry" ? " on" : "") + "' data-vote='angry' aria-label='" + esc(t("Fâché", "Angry")) + "' title='" + esc(t("Fâché", "Angry")) + "'>😡</button>" +
      "<button type='button' class='post-action-btn post-action-repost' data-act='repost' aria-label='" + esc(t("Republier", "Repost")) + "' title='" + esc(t("Republier", "Repost")) + "'>" + esc(t("Republier", "Repost")) + "</button></div>" + profileStatsHtml(p) +
      "<button type='button' class='post-translate-link' data-act='translate' aria-label='" + esc(trBtnLabel) + "' title='" + esc(trBtnLabel) + "'>" + esc(trBtnLabel) + "</button>";
  }

  /* --- CLASSEMENT D'ÂGE DES POSTS (8 déc. 2026, Steve) ---
     Chaque post affiche son classement (18+, 16+, 13+, 8+, Tous
     âges) ; les utilisateurs peuvent le contester dans le menu •••
     et proposer un autre classement, modifié automatiquement selon
     la pluralité des contestations (algorithme v1.4.2). L'âge du
     lecteur est calculé depuis SA propre date de naissance (déjà
     au profil) — jamais celle d'un autre. */
  function profilePostAgeRating(p) {
    var raw = (p && (p.ageRating || p.age_rating || p.ageClass)) || "all";
    if (typeof window !== "undefined" && window.XchanGeFeedAlgorithm &&
        typeof window.XchanGeFeedAlgorithm.normalizeAgeRating === "function") {
      try { return window.XchanGeFeedAlgorithm.normalizeAgeRating(raw); } catch (e) { return "all"; }
    }
    return (["all", "8+", "13+", "16+", "18+"].indexOf(String(raw)) !== -1) ? String(raw) : "all";
  }
  function profileEffectiveAgeRating(p) {
    if (typeof window !== "undefined" && window.XchanGeFeedAlgorithm &&
        typeof window.XchanGeFeedAlgorithm.effectiveAgeRating === "function") {
      try { return window.XchanGeFeedAlgorithm.effectiveAgeRating(p); } catch (e) {}
    }
    return profilePostAgeRating(p);
  }
  function profileAgeRatingLabel(rating) {
    if (typeof window !== "undefined" && window.XchanGeFeedAlgorithm &&
        typeof window.XchanGeFeedAlgorithm.ageRatingLabel === "function") {
      try { return window.XchanGeFeedAlgorithm.ageRatingLabel(rating, lang() === "en"); } catch (e) {}
    }
    if (String(rating) === "all") return t("Tous âges", "All ages");
    return String(rating);
  }
  function ageRatingHtml(p) {
    var rating = profileEffectiveAgeRating(p);
    var author = profilePostAgeRating(p);
    var label = profileAgeRatingLabel(rating);
    var title = t("Classement d'âge : ", "Age rating: ") + label;
    if (rating !== author) {
      title += t(" (contesté par les utilisateurs — l'auteur avait choisi ", " (contested by users — the author chose ") +
        profileAgeRatingLabel(author) + ")";
    }
    return "<span class='post-age-rating' title='" + esc(title) + "'>" + esc(label) + "</span>";
  }
  function profileContestRowHtml(p) {
    var counts = {};
    if (typeof window !== "undefined" && window.XchanGeFeedAlgorithm &&
        typeof window.XchanGeFeedAlgorithm.ageContestCounts === "function") {
      try { counts = window.XchanGeFeedAlgorithm.ageContestCounts(p); } catch (e) { counts = {}; }
    } else if (p && p.ageContests) {
      counts = p.ageContests;
    }
    var tallies = ["all", "8+", "13+", "16+", "18+"].map(function (k) {
      var n = Number(counts[k]) || 0;
      return n > 0 ? profileAgeRatingLabel(k) + " (" + n + ")" : "";
    }).filter(Boolean).join(" · ");
    var label = t("Proposer un autre classement :", "Suggest another age rating:") +
      (tallies ? " " + tallies : "");
    var buttons = ["all", "8+", "13+", "16+", "18+"].map(function (k) {
      return "<button type='button' data-contest-rating='" + k + "'>" + esc(profileAgeRatingLabel(k)) + "</button>";
    }).join("");
    return "<div class='post-contest' hidden><p class='post-contest-label'>" + esc(label) + "</p>" +
      "<div class='post-contest-buttons'>" + buttons + "</div></div>";
  }
  function profileRecordContest(p, rating) {
    if (typeof window !== "undefined" && window.XchanGeFeedAlgorithm &&
        typeof window.XchanGeFeedAlgorithm.recordAgeContest === "function") {
      try { return window.XchanGeFeedAlgorithm.recordAgeContest(p, rating, p.ageContestVote || ""); } catch (e) {}
    }
    if (!p.ageContests || typeof p.ageContests !== "object") p.ageContests = {};
    var prev = p.ageContestVote || "";
    if (prev && prev !== rating) {
      var had = Number(p.ageContests[prev]) || 0;
      if (had > 1) p.ageContests[prev] = had - 1;
      else delete p.ageContests[prev];
    }
    if (!prev || prev !== rating) p.ageContests[rating] = (Number(p.ageContests[rating]) || 0) + 1;
    return { ok: true };
  }
  /* Âge du lecteur (années révolues) depuis SA propre date de
     naissance, ou null si inconnue. */
  function getViewerAge(nowMs) {
    var prof = null;
    try { prof = load(KEY); } catch (e) { prof = null; }
    var bd = (prof && prof.birthdate) || "";
    if (!bd) return null;
    if (typeof window !== "undefined" && window.XchanGeFeedAlgorithm &&
        typeof window.XchanGeFeedAlgorithm.viewerAge === "function") {
      try { return window.XchanGeFeedAlgorithm.viewerAge({ birthdate: bd }, nowMs || Date.now()); } catch (e) {}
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

  function profileBadgeHtml(p) {
    var badge = p.badge || "white";
    var badgeLabel = { diamond: t("Diamant", "Diamond"), gold: t("Or", "Gold"), silver: t("Argent", "Silver"), blue: t("Bleu", "Blue"), green: t("Vert", "Green"), white: t("Standard", "Standard") }[badge] || badge;
    /* Pastille Standard (8 déc. 2026, Steve) : bouton ••• en haut à
       droite du post au lieu de la pastille « Standard » sous le texte. */
    var isStandard = badge === "white";
    var badgePill = "";
    if (!isStandard) {
      if (typeof window !== "undefined" && window.XchanGeBadges && typeof window.XchanGeBadges.badgeHTML === "function") {
        try { badgePill = window.XchanGeBadges.badgeHTML(badge); } catch (e) { badgePill = ""; }
      }
      if (!badgePill) {
        badgePill = "<span class='badge badge-" + esc(badge) + "'><span class='badge-xg'>XG</span><span class='badge-label'>" + esc(badgeLabel) + "</span></span>";
      }
    } else {
      badgePill = "•••";
    }
    return "<div class='post-badge-wrap" + (isStandard ? " post-badge-standard" : "") + "'><button type='button' class='post-badge-btn' aria-label='" + esc(t("Options du post", "Post options")) + "' aria-expanded='false' aria-haspopup='true'>" + badgePill + "</button>" +
      "<div class='post-menu' hidden>" +
      "<button type='button' data-menu-act='edit'>" + esc(t("Modifier", "Edit")) + "</button>" +
      "<button type='button' data-menu-act='delete'>" + esc(t("Effacer", "Delete")) + "</button>" +
      "<button type='button' data-menu-act='repost'>" + esc(t("Republier", "Repost")) + "</button>" +
      "<button type='button' data-menu-act='pin'>" + (isPinned(p) ? "📌 " + esc(t("Désépingler", "Unpin")) : "📌 Pin on top") + "</button>" +
      "<button type='button' data-menu-act='contest-age'>" + esc(t("Contester le classement d'âge", "Contest the age rating")) + "</button>" +
      profileContestRowHtml(p) + "</div></div>";
  }

  function profilePostDate() {
    return new Date().toLocaleString(document.documentElement.lang === "en" ? "en-CA" : "fr-CA");
  }

  function profileRepostCopy(p) {
    return { id: newPostId(), repostOf: p.id, text: p.text, date: profilePostDate(), createdAt: Date.now(),
      authorHandle: p.authorHandle || "vous", badge: p.badge || "white",
      ageRating: profilePostAgeRating(p),
      liked: false, reposted: false, replies: [], counts: emptyCounts(),
      media: Array.isArray(p.media) ? p.media.slice() : [] };
  }

  function renderProfilePost(p, index) {
    var art = document.createElement("article");
    art.className = "post profile-post-item";
    if ((p.badge || "white") === "white") art.classList.add("post-badge-corner");
    if (isPinned(p)) art.classList.add("post-pinned");
    art.setAttribute("data-post-index", String(index));
    if (!Array.isArray(p.replies)) p.replies = [];
    var tr = (typeof window !== "undefined" && window.XchanGeAutoTranslate) || null;
    var trBtnLabel = t("Traduire", "Translate") + " (" + ((tr && typeof tr.targetLang === "function" ? tr.targetLang() : (document.documentElement.lang === "en" ? "fr" : "en")) === "en" ? "EN" : "FR") + ")";
    art.innerHTML = "<div class='post-body'>" + bylineHtml(p) + ageRatingHtml(p) +
      (isPinned(p) ? "<p class='post-pinned-label'>📌 " + esc(t("Épinglé en haut du profil", "Pinned to top of profile")) + "</p>" : "") +
      (p.text ? profilePostTextHtml(p) : "") +
      profileBadgeHtml(p) + profileMediaHtml(p) + profileBarHtml(p) +
      "<time>" + esc(p.date || "") + "</time>" +
      "<div class='post-translation' hidden></div>" +
      "<div class='replies'>" + p.replies.map(function (r) { return "<p>↳ " + esc(typeof r === "string" ? r : (r && r.text) || "") + "</p>"; }).join("") + "</div></div>";
    /* Vote : un seul choix à la fois, clic = annuler (comme le fil). */
    art.querySelectorAll("[data-vote]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-vote");
        var posts = loadPosts();
        var cur = posts[index];
        if (!cur) return;
        var old = cur.vote || (cur.liked ? "like" : null);
        cur.vote = (cur.vote === v) ? null : v;
        cur.liked = cur.vote === "like";
        ensurePostCounts([cur]);
        if (old && cur.counts[old] > 0) cur.counts[old] -= 1;
        if (cur.vote) cur.counts[cur.vote] = (cur.counts[cur.vote] || 0) + 1;
        savePosts(posts); renderMyPosts();
      });
    });
    art.querySelector("[data-act='repost']").addEventListener("click", function () {
      var posts = loadPosts();
      var cur = posts[index];
      if (cur) { ensurePostCounts([cur]); cur.counts.repost = (cur.counts.repost || 0) + 1; }
      posts.unshift(profileRepostCopy(p));
      savePosts(posts); renderMyPosts();
    });
    art.querySelector("[data-act='translate']").addEventListener("click", function () {
      var box = art.querySelector(".post-translation");
      var btn = art.querySelector("[data-act='translate']");
      if (!box.hidden) { box.hidden = true; box.innerHTML = ""; btn.classList.remove("on"); btn.setAttribute("aria-label", trBtnLabel); btn.setAttribute("title", trBtnLabel); return; }
      var tgt = tr && typeof tr.targetLang === "function" ? tr.targetLang() : (document.documentElement.lang === "en" ? "fr" : "en");
      box.hidden = false;
      box.innerHTML = "<p class='post-translation-note'>" + esc(t("Traduction en cours…", "Translating…")) + "</p>";
      if (!tr || typeof tr.translate !== "function") {
        box.innerHTML = "<p class='post-translation-note'>" + esc(t("Traduction automatique indisponible pour le moment — le texte original reste affiché.", "Automatic translation unavailable right now — the original text stays shown.")) + "</p>";
        return;
      }
      tr.translate(p.text || "", tgt).then(function (translated) {
        box.innerHTML = "<p class='post-translation-label'>" + esc(t("Traduction automatique (", "Automatic translation (")) + (tgt === "en" ? "EN" : "FR") + ") :</p><p class='post-translation-text'>" + esc(translated) + "</p>" +
          "<button type='button' class='post-translation-hide'>" + esc(t("Masquer la traduction", "Hide translation")) + "</button>";
        btn.classList.add("on");
        btn.setAttribute("aria-label", t("Masquer la traduction", "Hide translation"));
        btn.setAttribute("title", t("Masquer la traduction", "Hide translation"));
        box.querySelector(".post-translation-hide").addEventListener("click", function () {
          box.hidden = true; box.innerHTML = ""; btn.classList.remove("on"); btn.setAttribute("aria-label", trBtnLabel); btn.setAttribute("title", trBtnLabel);
        });
      }).catch(function () {
        box.innerHTML = "<p class='post-translation-note'>" + esc(t("Traduction automatique indisponible pour le moment — le texte original reste affiché.", "Automatic translation unavailable right now — the original text stays shown.")) + "</p>";
      });
    });
    /* Bouton du badge : Modifier / Effacer / Republier (comme le fil). */
    (function () {
      var btn = art.querySelector(".post-badge-btn");
      var menu = art.querySelector(".post-menu");
      if (!btn || !menu) return;
      function closeMenu() { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); }
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = menu.hidden;
        document.querySelectorAll(".post-menu").forEach(function (m) { m.hidden = true; });
        document.querySelectorAll(".post-badge-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
        menu.hidden = !open;
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
      menu.addEventListener("click", function (e) {
        var contestRating = e.target && e.target.getAttribute && e.target.getAttribute("data-contest-rating");
        if (contestRating) {
          var posts0 = loadPosts();
          var cur0 = posts0[index];
          if (cur0) {
            var res0 = profileRecordContest(cur0, contestRating);
            if (res0 && res0.ok) cur0.ageContestVote = contestRating;
            savePosts(posts0); renderMyPosts();
          }
          return;
        }
        var act = e.target && e.target.getAttribute("data-menu-act");
        if (!act) return;
        if (act === "contest-age") {
          var row = art.querySelector(".post-contest");
          if (row) row.hidden = false;
          return;
        }
        closeMenu();
        var posts = loadPosts();
        var cur = posts[index];
        if (!cur) return;
        if (act === "delete") {
          if (window.confirm(t("Effacer ce post ?", "Delete this post?"))) {
            posts.splice(index, 1);
            savePosts(posts); renderMyPosts();
          }
        } else if (act === "repost") {
          ensurePostCounts([cur]);
          cur.counts.repost = (cur.counts.repost || 0) + 1;
          posts.unshift(profileRepostCopy(cur));
          savePosts(posts); renderMyPosts();
        } else if (act === "pin") {
          /* Pin on top (8 déc. 2026, Steve) : un seul épinglé à la
             fois ; désépingler remet le post à sa place chronologique. */
          if (togglePinPost(posts, index)) { savePosts(posts); renderMyPosts(); }
        } else if (act === "edit") {
          var textEl = art.querySelector(".post-text");
          if (!textEl) return;
          var ta = document.createElement("textarea");
          ta.className = "post-edit-text";
          ta.value = cur.text || "";
          ta.rows = 4;
          textEl.replaceWith(ta);
          var bar = document.createElement("div");
          bar.className = "post-edit-actions";
          bar.innerHTML = "<button type='button' class='btn' data-edit-save>" + esc(t("Enregistrer", "Save")) + "</button>" +
            "<button type='button' class='btn btn-ghost' data-edit-cancel>" + esc(t("Annuler", "Cancel")) + "</button>";
          ta.after(bar);
          ta.focus();
          bar.querySelector("[data-edit-save]").addEventListener("click", function () {
            if (!ta.value.trim() && !(Array.isArray(cur.media) && cur.media.length)) return;
            /* Modifier un repost / une citation : la copie devient son
               propre post (détachée de sa source) avec le nouveau texte. */
            delete cur.repostOf; delete cur.quoteOf; delete cur.quoteBy; delete cur.quotePrefix;
            cur.text = ta.value;
            /* Seule la version modifiée doit apparaître : toutes les
               copies liées à ce post suivent son nouveau texte. */
            syncLinkedCopies(posts);
            savePosts(posts); renderMyPosts();
          });
          bar.querySelector("[data-edit-cancel]").addEventListener("click", function () { renderMyPosts(); });
        }
      });
    })();
    /* Fermer le menu en cliquant ailleurs ou avec Échap (un seul écouteur). */
    if (typeof document !== "undefined" && !document.__xchangeProfileMenuCloser) {
      document.__xchangeProfileMenuCloser = true;
      document.addEventListener("click", function (e) {
        if (!e.target.closest || !e.target.closest(".post-menu, .post-badge-btn")) {
          document.querySelectorAll(".post-menu").forEach(function (m) { m.hidden = true; });
          document.querySelectorAll(".post-badge-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
        }
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
          document.querySelectorAll(".post-menu").forEach(function (m) { m.hidden = true; });
          document.querySelectorAll(".post-badge-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
        }
      });
    }
    return art;
  }

  /* Vues (8 déc. 2026, Steve) : comme sur le fil — 1 vue par lecture. */
  var __viewedInLoad = {};
  var __viewsAdded = false;

  function renderMyPosts() {
    var list = document.getElementById("my-profile-posts-list");
    if (!list) return;
    var empty = document.getElementById("my-profile-posts-empty");
    var posts = loadPosts();
    /* Un post, une seule apparition (8 déc. 2026, Steve) : la
       déduplication se fait AVANT le tri et le plafond de 20, pour
       qu'un doublon ne chasse jamais un vrai post de la liste. Puis
       tri chronologique (plus récents d'abord, épinglé en haut — 8 déc.
       2026, Steve). Les index rendus sont ceux du stockage, pour que
       Modifier / Effacer / Republier / Pin agissent sur le bon post. */
    var shown = sortProfilePosts(dedupePosts(posts, true).map(function (p) {
      return { post: p, index: posts.indexOf(p) };
    })).slice(0, 20);
    list.innerHTML = "";
    if (empty) empty.hidden = shown.length > 0;
    shown.forEach(function (entry) {
      var p = entry.post;
      var i = entry.index;
      if (p && p.id && !__viewedInLoad[p.id]) {
        __viewedInLoad[p.id] = true;
        ensurePostCounts([p]);
        p.counts.views = (p.counts.views || 0) + 1;
        __viewsAdded = true;
      }
      var art2 = renderProfilePost(p, i);
      list.appendChild(art2);
      /* Aperçus de liens (8 déc. 2026, Steve) : remplir les cartes
         d'aperçu de ce post. */
      try {
        var LP3 = (typeof window !== "undefined") ? window.XchanGeLinkPreviews : null;
        if (LP3 && typeof LP3.enhanceAll === "function") LP3.enhanceAll(art2);
      } catch (e) {}
    });
    if (__viewsAdded) { __viewsAdded = false; savePosts(posts); }
  }

  function fillForm(form, p) {
    var set = function (name, v) { var el = form.querySelector('[name="' + name + '"]'); if (el) el.value = v || ""; };
    set("name", p.name); set("handle", p.handle); set("bio", p.bio);
    set("photoUrl", p.photo && p.photo.indexOf("data:") !== 0 ? p.photo : "");
    set("coverUrl", p.cover && p.cover.indexOf("data:") !== 0 ? p.cover : "");
    set("city", p.city); set("birthdate", p.birthdate); set("phone", p.phone);
    set("website", p.website);
    set("country", p.country);
    ["social0", "social1", "social2"].forEach(function (n, i) { set(n, (p.social || [])[i]); });
    var preview = form.querySelector("[data-photo-preview]");
    if (preview) { preview.src = p.photo || ""; preview.hidden = !p.photo; }
    var coverPreview = form.querySelector("[data-cover-preview]");
    if (coverPreview) { coverPreview.src = p.cover || ""; coverPreview.hidden = !p.cover; }
  }

  function readForm(form) {
    var val = function (name) { var el = form.querySelector('[name="' + name + '"]'); return el ? el.value.trim() : ""; };
    var p = blankProfile();
    p.name = val("name"); p.handle = normalizeHandle(val("handle")); p.bio = val("bio");
    p.photo = val("photoUrl"); p.cover = val("coverUrl");
    p.city = val("city"); p.birthdate = val("birthdate");
    p.country = val("country");
    p.phone = val("phone"); p.website = val("website");
    p.social = [val("social0"), val("social1"), val("social2")];
    return p;
  }

  /* Champ Pays du formulaire (8 déc. 2026, Steve) : liste déroulante
     créée par ce module si profils.html ne la contient pas encore —
     insérée après la rangée Ville / Date de naissance, options
     reconstruites dans la langue courante (FR/EN), Québec en tête de
     liste, puis pays triés par nom dans la langue courante. La valeur
     choisie est conservée quand on change de langue. */
  function populateCountrySelect(form) {
    var sel = form.querySelector('[name="country"]');
    if (!sel) return;
    var current = "";
    try { current = sel.value || ""; } catch (e) { current = ""; }
    sel.innerHTML = "";
    var ph = document.createElement("option");
    ph.value = "";
    ph.textContent = t("Choisir un pays…", "Choose a country…");
    sel.appendChild(ph);
    var list = COUNTRIES.slice();
    var pinned = list.shift(); /* Québec en tête de liste */
    list.sort(function (a, b) {
      var an = lang() === "en" ? a[2] : a[1];
      var bn = lang() === "en" ? b[2] : b[1];
      return an.localeCompare(bn);
    });
    [pinned].concat(list).forEach(function (c) {
      var o = document.createElement("option");
      o.value = c[0];
      o.textContent = (lang() === "en" ? c[2] : c[1]);
      sel.appendChild(o);
    });
    if (current && countryEntry(current)) {
      try { sel.value = current; } catch (e) {}
    }
  }
  function ensureCountryField(form) {
    if (form.querySelector('[name="country"]')) { populateCountrySelect(form); return; }
    var row = document.createElement("div");
    row.className = "profile-edit-row";
    var cell = document.createElement("div");
    var label = document.createElement("label");
    label.setAttribute("for", "pe-country");
    label.setAttribute("data-fr", "Pays");
    label.setAttribute("data-en", "Country");
    label.textContent = t("Pays", "Country");
    var sel = document.createElement("select");
    sel.id = "pe-country";
    sel.setAttribute("name", "country");
    sel.setAttribute("autocomplete", "country-name");
    cell.appendChild(label);
    cell.appendChild(sel);
    row.appendChild(cell);
    var cityInput = form.querySelector('[name="city"]');
    var cityRow = cityInput && cityInput.parentNode && cityInput.parentNode.parentNode;
    if (cityRow && cityRow.parentNode && cityRow.parentNode.insertBefore) {
      cityRow.parentNode.insertBefore(row, cityRow.nextSibling || null);
    } else {
      var status = document.getElementById("profile-edit-status");
      if (status && status.parentNode) status.parentNode.insertBefore(row, status);
      else form.appendChild(row);
    }
    populateCountrySelect(form);
  }

  function init() {
    if (typeof document === "undefined") return;
    var form = document.getElementById("profile-edit-form");
    if (!form) return; /* pas sur profils.html : rien à faire */
    ensureCountryField(form);
    /* Bascule FR/EN : options du pays et drapeaux affichés suivent la
       langue — la valeur choisie est conservée. */
    if (typeof document !== "undefined" && document.addEventListener) {
      document.addEventListener("fame-lang-changed", function () {
        populateCountrySelect(form);
        var mine = load(KEY);
        if (mine) renderMyProfile(mine);
        var creator = load(CREATOR_KEY);
        if (creator) renderCreatorOverrides(creator);
      });
    }
    var status = document.getElementById("profile-edit-status");
    var scope = "mine";
    var say = function (msg, isError) {
      if (!status) return;
      status.textContent = msg;
      status.classList.toggle("profile-edit-error", !!isError);
      status.hidden = !msg;
    };

    var mine = load(KEY);
    if (mine) renderMyProfile(mine);
    var creator = load(CREATOR_KEY);
    if (creator) renderCreatorOverrides(creator);
    renderMyPosts();

    var openBtn = document.getElementById("edit-my-profile-btn");
    var creatorBtn = document.getElementById("edit-creator-profile-btn");
    var cancelBtn = document.getElementById("profile-edit-cancel");
    var clearBtn = document.getElementById("profile-edit-clear");
    var fileInput = form.querySelector('[name="photoFile"]');
    var coverInput = form.querySelector('[name="coverFile"]');
    var preview = form.querySelector("[data-photo-preview]");
    var coverPreview = form.querySelector("[data-cover-preview]");

    function openEditor(which) {
      scope = which;
      populateCountrySelect(form);
      var title = document.getElementById("profile-edit-title");
      if (title) title.textContent = which === "creator"
        ? t("Modifier le profil de Steve Fame", "Edit Steve Fame's profile")
        : t("Modifier mon profil", "Edit my profile");
      if (which === "creator") {
        var base = load(CREATOR_KEY) || { name: "Steve Fame", handle: "SteveFame", bio: "", photo: "", cover: "", city: "", birthdate: "", phone: "", website: "", social: ["", "", ""] };
        fillForm(form, base);
      } else {
        fillForm(form, load(KEY) || blankProfile());
      }
      form.hidden = false;
      form.scrollIntoView({ behavior: "smooth", block: "start" });
      var first = form.querySelector('[name="name"]');
      if (first) first.focus();
    }
    if (openBtn) openBtn.addEventListener("click", function () { openEditor("mine"); });
    if (creatorBtn) creatorBtn.addEventListener("click", function () { openEditor("creator"); });
    if (cancelBtn) cancelBtn.addEventListener("click", function () { form.hidden = true; say(""); });
    if (clearBtn) clearBtn.addEventListener("click", function () {
      clearStored(scope === "creator" ? CREATOR_KEY : KEY);
      fillForm(form, blankProfile());
      say(t("Profil effacé dans ce navigateur.", "Profile cleared in this browser."));
      if (scope === "mine") { var e = document.getElementById("my-profile-empty"); if (e) e.hidden = false; var f = document.getElementById("my-profile-filled"); if (f) f.hidden = true; }
    });
    /* Photo / couverture : ANALYSE puis COMPRESSION D'ABORD
       (8 déc. 2026, Steve) — l'image est analysée (type, taille,
       dimensions) puis réduite (WebP 512 px photo, 1600 px couverture)
       avant tout envoi : les photos de téléphone de 5-10 Mo passent, et
       l'original n'est jamais stocké sur XchanGe. Le gain s'affiche
       dans la ligne de statut. Sans compression (vieux navigateur),
       ancien chemin fileToPhoto (2 Mo max). */
    function blobToDataURL(blob, done) {
      if (!blob) { done(null); return; }
      var reader = new FileReader();
      reader.onerror = function () { done(null); };
      reader.onload = function () { done(reader.result); };
      reader.readAsDataURL(blob);
    }
    function prepareProfilePhoto(file, maxPx, kind, done) {
      var comp = (typeof window !== "undefined") ? window.XchanGeCompression : null;
      if (comp && comp.compress) {
        if (comp.analyzeFile) {
          comp.analyzeFile(file, { preset: kind }).then(function (a) {
            if (a && comp.analysisLine) say(comp.analysisLine(a));
          }).catch(function () {});
        }
        comp.compress(file, kind).then(function (c) {
          if (c && c.compressed && comp.gainLine) {
            say(t("Version réduite : " + comp.gainLine(c.originalBytes, c.compressedBytes) +
              ". L'original n'est jamais stocké.",
              "Reduced version: " + comp.gainLine(c.originalBytes, c.compressedBytes) +
              ". The original is never stored."));
          }
          blobToDataURL(c.blob || file, function (url) {
            if (url) { done(url, null); return; }
            fileToPhoto(file, done, maxPx);
          });
        }).catch(function () { fileToPhoto(file, done, maxPx); });
        return;
      }
      fileToPhoto(file, done, maxPx);
    }
    function storePhotoData(kind, dataUrl, done) {
      var storage = (typeof window !== "undefined") ? window.XchanGeStorage : null;
      if (!storage || !storage.probeStatus || !dataUrl) { done(dataUrl); return; }
      storage.probeStatus().then(function (st) {
        if (!st || !st.enabled) { done(dataUrl); return; }
        return storage.uploadDataUrl(dataUrl, kind === "cover" ? "couverture.jpg" : "photo.jpg", kind)
          .then(function (r) { done(r.ok ? r.url : dataUrl); });
      }).catch(function () { done(dataUrl); });
    }
    if (fileInput) fileInput.addEventListener("change", function () {
      var file = fileInput.files && fileInput.files[0];
      prepareProfilePhoto(file, 320, "photo", function (dataUrl, err) {
        if (err) { say(err, true); return; }
        storePhotoData("photo", dataUrl, function (finalUrl) {
          if (preview) { preview.src = finalUrl || ""; preview.hidden = !finalUrl; }
          var urlInput = form.querySelector('[name="photoUrl"]');
          if (urlInput && finalUrl) urlInput.value = "";
          form.dataset.photoData = finalUrl || "";
          say("");
        });
      });
    });
    if (coverInput) coverInput.addEventListener("change", function () {
      var file = coverInput.files && coverInput.files[0];
      prepareProfilePhoto(file, 1280, "cover", function (dataUrl, err) {
        if (err) { say(err, true); return; }
        storePhotoData("cover", dataUrl, function (finalUrl) {
          if (coverPreview) { coverPreview.src = finalUrl || ""; coverPreview.hidden = !finalUrl; }
          var urlInput = form.querySelector('[name="coverUrl"]');
          if (urlInput && finalUrl) urlInput.value = "";
          form.dataset.coverData = finalUrl || "";
          say("");
        });
      });
    });

    /* Panneau Google Drive (optionnel) dans le formulaire de profil. */
    try {
      var drivePanel = document.getElementById("drive-panel");
      if (drivePanel && typeof window !== "undefined" && window.XchanGeDrive) {
        window.XchanGeDrive.mountPanel(drivePanel);
      }
    } catch (e) {}
    /* Note sous la date de naissance (8 déc. 2026, Steve : classement
       d'âge) : la date de naissance règle quels posts s'affichent
       dans le fil selon l'âge — elle n'est visible que par son
       propriétaire, jamais par les autres utilisateurs. */
    try {
      var bdInput = document.getElementById("pe-birthdate");
      if (bdInput && !document.getElementById("pe-birthdate-age-note")) {
        var bdNote = document.createElement("p");
        bdNote.id = "pe-birthdate-age-note";
        bdNote.className = "profile-age-note";
        bdNote.setAttribute("data-fr", "Votre date de naissance règle les posts affichés dans votre fil selon votre âge (18+, 16+, 13+, 8+, Tous âges). Elle n'est visible que par vous.");
        bdNote.setAttribute("data-en", "Your date of birth sets which posts show in your feed by your age (18+, 16+, 13+, 8+, All ages). Only you can see it.");
        bdNote.textContent = t("Votre date de naissance règle les posts affichés dans votre fil selon votre âge (18+, 16+, 13+, 8+, Tous âges). Elle n'est visible que par vous.", "Your date of birth sets which posts show in your feed by your age (18+, 16+, 13+, 8+, All ages). Only you can see it.");
        if (bdInput.parentNode) bdInput.parentNode.insertBefore(bdNote, bdInput.nextSibling);
      }
    } catch (e) {}

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var p = readForm(form);
      if (form.dataset.photoData) p.photo = form.dataset.photoData;
      if (form.dataset.coverData) p.cover = form.dataset.coverData;
      var checker = (typeof window !== "undefined" && window.XchanGeHandles) ? window.XchanGeHandles.checkHandle : null;
      var v = validateProfile(p, checker);
      if (!v.ok) {
        var first = Object.keys(v.errors)[0];
        say(v.errors[first], true);
        var bad = form.querySelector('[name="' + first.replace(/^social/, "social") + '"]');
        if (bad) bad.focus();
        return;
      }
      var key = scope === "creator" ? CREATOR_KEY : KEY;
      if (!save(key, p)) { say(t("Impossible d'enregistrer : stockage indisponible.", "Could not save: storage unavailable."), true); return; }
      form.dataset.photoData = "";
      form.dataset.coverData = "";
      if (scope === "creator") renderCreatorOverrides(p); else renderMyProfile(p);
      renderMyPosts();
      form.hidden = true;
      say(t("Profil enregistré dans ce navigateur.", "Profile saved in this browser."));
    });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { blankProfile: blankProfile, validateHandle: validateHandle,
      validateProfile: validateProfile, validUrl: validUrl, validPhone: validPhone,
      normalizeHandle: normalizeHandle, COUNTRIES: COUNTRIES,
      countryEntry: countryEntry, flagForCountry: flagForCountry,
      flagHtmlForCountry: flagHtmlForCountry, FLAG_QUEBEC_URL: FLAG_QUEBEC_URL,
      countryName: countryName, countryDisplay: countryDisplay,
      countryDisplayHtml: countryDisplayHtml, profilePageUrl: profilePageUrl,
      postTime: postTime, isPinned: isPinned, sortProfilePosts: sortProfilePosts,
      togglePinPost: togglePinPost, dedupePosts: dedupePosts,
      getViewerAge: getViewerAge, ageRatingHtml: ageRatingHtml,
      profilePostAgeRating: profilePostAgeRating,
      profileEffectiveAgeRating: profileEffectiveAgeRating,
      profileRecordContest: profileRecordContest };
  }
  if (typeof window !== "undefined") window.XchanGeProfileEdit = { validateProfile: validateProfile,
    COUNTRIES: COUNTRIES, countryEntry: countryEntry, flagForCountry: flagForCountry,
    flagHtmlForCountry: flagHtmlForCountry, FLAG_QUEBEC_URL: FLAG_QUEBEC_URL,
    countryName: countryName, countryDisplay: countryDisplay,
    countryDisplayHtml: countryDisplayHtml, profilePageUrl: profilePageUrl,
    postTime: postTime, isPinned: isPinned, sortProfilePosts: sortProfilePosts,
    togglePinPost: togglePinPost, getViewerAge: getViewerAge, ageRatingHtml: ageRatingHtml };
})();
