/* XchanGe — Algorithme du fil d'actualité par badge v1.5.0 (8 déc. 2026).
 *
 * v1.5.0 — BADGES PLATINE (✪) ET + (Steve, 8 déc. 2026) :
 *   Platine, 34,99 $ CA / mois, disponible pour tous : visibilité
 *   accrue, entre Or et Diamant — abonnés + Pour vous et Tendances
 *   pour tout le monde, poids 85 (Or 70, Diamant 100), classé
 *   au-dessus de l'or dans chaque bloc. Badge +, 4,99 $ CA / mois,
 *   le badge payant le moins cher : visibilité au-dessus du blanc
 *   gratuit, en dessous de l'argent — poids 25 (Blanc 10, Argent 40),
 *   Pour vous pour les non-abonnés seulement si récent (< 48 h) ou
 *   partagé (engagement >= 10).
 *
 * v1.3.0 — DÉFILEMENT INFINI PAR BLOCS DE 25 (Steve, 8 déc. 2026) :
 *   le fil affiche d'abord les 25 posts les plus récents, classés
 *   par l'algorithme des badges ; quand on scroll down, il charge
 *   les 25 suivants plus anciens, puis les 25 suivants, ainsi de
 *   suite, sans doublon. rankFeed découpe donc les posts éligibles
 *   (les plus récents d'abord) en blocs de 25 (FEED_LIMIT) et classe
 *   chaque bloc par score (poids du badge + engagement + fraîcheur) :
 *   le badge décide de l'ordre DANS chaque bloc, la récence décide
 *   de l'ordre DES blocs — un vieux post, même diamant, ne chasse
 *   plus les posts récents du premier bloc. Sans limite explicite,
 *   rankFeed renvoie tous les blocs ; une limite explicite (nombre)
 *   plafonne le total renvoyé ; 0 ou Infinity = sans plafond.
 *   (v1.2.0 plafonnait le fil à 25 au total : remplacée par cette
 *   règle sur précision de Steve.)
 *
 * v1.4.0 — CLASSEMENT D'ÂGE DES POSTS (Steve, 8 déc. 2026) :
 *   chaque post porte un classement choisi manuellement à la
 *   publication : 18+, 16+, 13+, 8+ ou Tous âges. Le fil n'affiche
 *   que les posts appropriés à l'âge du lecteur (viewer.age, ou
 *   viewer.birthdate — la date de naissance de son profil XchanGe,
 *   aucune nouvelle donnée personnelle) : un post 18+ ne paraît
 *   jamais dans le fil d'un lecteur de moins de 18 ans. Âge inconnu
 *   (pas de date de naissance) : seuls les posts « Tous âges »
 *   passent — on ne devine jamais l'âge de quelqu'un. Ses propres
 *   posts restent toujours visibles pour leur auteur, quel que soit
 *   leur classement. Un post sans classement (ancien post, avant
 *   cette règle) compte comme « Tous âges » : on n'invente pas de
 *   restriction rétroactive. La saisie du classement est obligatoire
 *   à la publication (feuille Publier : bouton bloqué tant que rien
 *   n'est choisi) — c'est xchange-publier.js qui l'impose, ici on ne
 *   fait que classer et filtrer.
 *
 * v1.4.2 — RECLASSEMENT PAR PLURALITÉ (Steve, 8 déc. 2026) :
 *   le classement effectif d'un post contesté est AUTOMATIQUEMENT
 *   la catégorie qui a reçu le PLUS de votes des utilisateurs
 *   (pluralité, pas de majorité stricte, pas de minimum de votes) :
 *   si le plus de reclassements sont pour 18+, le post affiche 18+.
 *   Sans vote de contestation, le choix de l'auteur reste. En cas
 *   d'égalité en tête, le classement de l'auteur tranche.
 *
 * v1.4.1 — CHOIX DES CATÉGORIES D'ÂGE DU FIL (Steve, 8 déc. 2026) :
 *   nouvelle section du menu « Âges du fil » : chaque utilisateur
 *   choisit les catégories d'âge (18+, 16+, 13+, 8+, Tous âges)
 *   qu'il veut voir dans son fil (viewer.ageRatings, stockées sous
 *   la clé « xchange-feed-age-filter-v1 »). La préférence ne fait
 *   que RESTREINDRE : elle ne peut jamais élargir au-delà de l'âge
 *   du lecteur (un lecteur de 14 ans qui coche 18+ ne voit toujours
 *   pas les posts 18+) ; sans préférence enregistrée (ou sélection
 *   vide), toutes les catégories sont autorisées, sous réserve de
 *   l'âge. Ses propres posts restent toujours visibles.
 *
 * v1.1.0 — NOUVEAUX UTILISATEURS, PREMIER MOIS GRATUIT (Steve, 8 déc. 2026) :
 *   pendant le premier mois après son inscription (30 jours), les posts
 *   d'un nouvel utilisateur apparaissent sur TOUS les fils d'actualités
 *   gratuitement — visibilité maximale, comme un badge Diamant temporaire
 *   (Pour vous, Abonnements et Tendances, abonnés ou non). Après 30 jours,
 *   l'algorithme régulier par badge reprend. La date d'inscription vient
 *   du post (authorRegisteredAt, fourni par le serveur) ou, en démo locale,
 *   de window.XchanGeAccounts.getRegisteredAt(handle) ou de la clé
 *   localStorage « xchange-account-registered-at-v1 » (enregistrée par le
 *   gate à la création du compte, événement fame-pin:pins-set created).
 *   Sans date d'inscription connue : PAS de boost — on n'invente rien,
 *   l'algorithme régulier s'applique. Le plafond anti-noyade des diamants
 *   (max 3 dans le top 10) s'applique aussi aux nouveaux utilisateurs,
 *   pour qu'ils ne noient pas le fil.
 *
 * Modèle AUTO-STRUCTURÉ : le fil se reconstruit seul à chaque affichage,
 * à partir d'une seule table de règles (BADGE_REACH). Aucune curation
 * manuelle, aucune liste de comptes à maintenir : chaque compte hérite
 * automatiquement des règles de son badge, et changer la table change
 * tous les fils d'un coup. Le badge d'un compte est LU, jamais accordé
 * ici : il vient de assets/js/badges.js (XchanGeBadges.getBadgeForHandle)
 * en démo locale, et devra venir du serveur (GET /api/xchange/badges)
 * quand le backend (Kit1) livrera les routes /api/xchange/* — aujourd'hui
 * en 404. Ce module ne déverrouille rien, ne contourne pas la boîte de
 * connexion obligatoire, ne touche ni aux prix ni aux paiements (aucun
 * paiement branché, grille à valider par Steve).
 *
 * RÈGLES DE PORTÉE PAR BADGE (décidées par Steve, 7 déc. 2026) :
 *   Diamant ◆ (@SteveFame, créateur) : PARTOUT. Tous les fils, tous les
 *     utilisateurs, abonnés ou non — Pour vous, Abonnements, Tendances.
 *   Platine ✪ (34,99 $ / mois, disponible pour tous) : ACCRUE. Tous
 *     leurs abonnés, plus Pour vous et Tendances pour tout le monde,
 *     classé au-dessus de l'or (poids 85, Or 70, Diamant 100).
 *   Or ★ (compagnies + célébrités vérifiées) : LARGE. Tous leurs abonnés,
 *     plus Pour vous et Tendances pour tout le monde (découverte).
 *   Bleu ⬢ (gouvernements) : LARGE INSTITUTIONNEL. Tous leurs abonnés +
 *     Pour vous pour tout le monde ; Tendances seulement si le post est
 *     déjà très partagé (engagement >= 10).
 *   Vert ❖ (personnes historiques DÉCÉDÉES, badge gratuit) : ÉDUCATIF.
 *     Tous leurs abonnés + Pour vous pour tout le monde ; Tendances
 *     seulement si partagé (engagement >= 5). Réservé aux personnes
 *     décédées uniquement (ordre de Steve, 7 déc. 2026).
 *   Argent ✦ (utilisateurs vérifiés) : ABONNÉS + DÉCOUVERTE LIMITÉE.
 *     Tous leurs abonnés ; Pour vous pour les non-abonnés seulement si
 *     le post est récent (< 24 h) ou déjà un peu partagé (engagement >= 5).
 *   Badge + (4,99 $ / mois, le moins cher) : ABONNÉS + DÉCOUVERTE
 *     RÉDUITE. Tous leurs abonnés ; Pour vous pour les non-abonnés
 *     seulement si le post est récent (< 48 h) ou partagé
 *     (engagement >= 10) — au-dessus du blanc, en dessous de l'argent.
 *   Blanc ○ (comptes standards) : ABONNÉS SEULEMENT. Leurs abonnés
 *     uniquement (Pour vous, Abonnements, profil). Percée possible :
 *     un post blanc entre dans Pour vous pour tout le monde seulement
 *     s'il explose (engagement >= 20) — le mérite, pas le badge.
 *
 * SCORE (déterministe, pas de hasard, pas de boîte noire) :
 *   score = poids du badge + engagement x 2 + fraîcheur (0 à 20)
 *           + 15 si le lecteur suit l'auteur + 5 si c'est son propre post
 *   engagement = likes x 2 + reposts x 3 + réponses x 1,5
 *   fraîcheur = 20 x (48 h - âge) / 48 h, 0 après 48 h
 *   Tendances : vitesse = engagement / âge en heures (min. 1 h) x poids/50.
 * Un argent très partagé peut donc dépasser un or silencieux : le badge
 * ouvre la porte, l'engagement fait le reste.
 *
 * ANTI-SPAM / ANTI-NOYADE (auto-structuré, appliqué après le tri) :
 *   - Max 3 posts diamant et max 2 posts par autre auteur dans le top 10.
 *   - Jamais 3 posts d'affilée du même auteur (on intercale le suivant).
 *   - Même texte, même auteur, moins de 24 h : on ne garde que le plus récent.
 *   - Posts de plus de 7 jours : hors Pour vous et Tendances (restent
 *     visibles dans Abonnements et sur le profil de l'auteur).
 *
 * FORME DES DONNÉES :
 *   post = { id, authorHandle, badge?, text, createdAt (ms ou ISO),
 *            likes?, reposts?, replies? (nombre ou tableau),
 *            ageRating? ("all" | "8+" | "13+" | "16+" | "18+" —
 *            classement d'âge choisi à la publication ; absent = "all"),
 *            authorRegisteredAt? (ms ou ISO — date d'inscription de
 *            l'auteur, fournie par le serveur), authorIsNew? (bool) }
 *   viewer = { handle?, following?: [identifiants], isCreator?: bool,
 *            age?: (nombre d'années), birthdate?: "AAAA-MM-JJ" (date
 *            de naissance du lecteur, celle de son profil) }
 *   tab = "pour-vous" | "abonnements" | "tendances"
 * Exposé via window.XchanGeFeedAlgorithm (navigateur) et module.exports (Node).
 */
(function () {
  "use strict";

  var VERSION = "1.5.0";

  /* Défilement infini par blocs de 25 (Steve, 8 déc. 2026) : bloc 1 =
     les 25 posts éligibles les plus récents, bloc 2 = les 25 suivants
     plus anciens, ainsi de suite. Taille d'un bloc du fil. */
  var FEED_LIMIT = 25;
  var FEED_BLOCK_SIZE = 25;

  /* --- CLASSEMENT D'ÂGE DES POSTS (Steve, 8 déc. 2026) ---
     Chaque post porte un classement choisi manuellement à la
     publication : 18+, 16+, 13+, 8+ ou Tous âges. Le fil n'affiche
     que les posts appropriés à l'âge du lecteur : un post 18+ ne
     paraît jamais dans le fil d'un lecteur de moins de 18 ans.
     L'âge du lecteur vient de viewer.age (nombre) ou de sa date de
     naissance viewer.birthdate (AAAA-MM-JJ, celle de son profil
     XchanGe — aucune nouvelle donnée personnelle : la date de
     naissance existe déjà au profil). Âge inconnu (pas de date de
     naissance) : seuls les posts « Tous âges » passent — on ne
     devine jamais l'âge de quelqu'un. Ses propres posts restent
     toujours visibles pour leur auteur. Un post sans classement
     (ancien post, avant cette règle) compte comme « Tous âges » :
     on n'invente pas de restriction rétroactive. */
  var AGE_RATINGS = [
    { key: "all", minAge: 0, labelFr: "Tous âges", labelEn: "All ages" },
    { key: "8+", minAge: 8, labelFr: "8+", labelEn: "8+" },
    { key: "13+", minAge: 13, labelFr: "13+", labelEn: "13+" },
    { key: "16+", minAge: 16, labelFr: "16+", labelEn: "16+" },
    { key: "18+", minAge: 18, labelFr: "18+", labelEn: "18+" }
  ];
  var VALID_AGE_RATINGS = ["all", "8+", "13+", "16+", "18+"];

  /* Normalise un classement : "18", "18 ans", "18+" -> "18+" ;
     "tous", "tous ages", "0", vide, inconnu -> "all". */
  function normalizeAgeRating(value) {
    if (value === undefined || value === null) return "all";
    var v = String(value).trim().toLowerCase().replace(/[\s_]+/g, " ");
    if (v === "" || v === "all" || v === "tous" || v === "tous ages" ||
        v === "tous-ages" || v === "0" || v === "0+") return "all";
    if (v === "8+" || v === "8" || v === "8 ans" || v === "8ans") return "8+";
    if (v === "13+" || v === "13" || v === "13 ans" || v === "13ans") return "13+";
    if (v === "16+" || v === "16" || v === "16 ans" || v === "16ans") return "16+";
    if (v === "18+" || v === "18" || v === "18 ans" || v === "18ans") return "18+";
    return "all";
  }

  function minAgeForRating(rating) {
    var key = normalizeAgeRating(rating);
    for (var i = 0; i < AGE_RATINGS.length; i++) {
      if (AGE_RATINGS[i].key === key) return AGE_RATINGS[i].minAge;
    }
    return 0;
  }

  function ageRatingLabel(rating, langEn) {
    var key = normalizeAgeRating(rating);
    for (var i = 0; i < AGE_RATINGS.length; i++) {
      if (AGE_RATINGS[i].key === key) return langEn ? AGE_RATINGS[i].labelEn : AGE_RATINGS[i].labelFr;
    }
    return langEn ? "All ages" : "Tous âges";
  }

  function postAgeRating(post) {
    if (!post) return "all";
    return normalizeAgeRating(post.ageRating || post.age_rating || post.ageClass);
  }

  /* Âge du lecteur en années révolues, ou null si inconnu. Ordre :
     1) viewer.age (nombre, 0 à 150) ; 2) viewer.birthdate (ou
     birthDate / dateOfBirth, AAAA-MM-JJ ou ISO) calculé à « now »,
     anniversaire pris en compte. Date future ou invalide : null. */
  function viewerAge(viewer, now) {
    if (!viewer) return null;
    if (viewer.age !== "" && viewer.age !== null && viewer.age !== undefined) {
      var age = Number(viewer.age);
      if (isFinite(age) && age >= 0 && age <= 150) return Math.floor(age);
    }
    var raw = viewer.birthdate || viewer.birthDate || viewer.dateOfBirth || viewer.dateNaissance;
    if (!raw) return null;
    var ms = parseMs(raw);
    if (!ms) return null;
    now = now || Date.now();
    if (ms > now) return null;
    var born = new Date(ms);
    var at = new Date(now);
    var years = at.getUTCFullYear() - born.getUTCFullYear();
    if (at.getUTCMonth() < born.getUTCMonth() ||
        (at.getUTCMonth() === born.getUTCMonth() && at.getUTCDate() < born.getUTCDate())) years--;
    return (years >= 0 && years <= 150) ? years : null;
  }

  /* Le post convient-il à l'âge du lecteur ? Ses propres posts :
     toujours oui. Âge inconnu : seuls les « Tous âges ». Le
     classement utilisé est le classement EFFECTIF (voir contestation
     ci-dessous) : un post reclassé 18+ par les utilisateurs est
     filtré comme un 18+. */
  function isAgeAppropriate(post, viewer, now) {
    if (!post) return true;
    if (isOwnPost(post, viewer)) return true;
    var need = minAgeForRating(effectiveAgeRating(post));
    if (need === 0) return true;
    var age = viewerAge(viewer, now);
    if (age === null) return false;
    return age >= need;
  }

  /* --- CHOIX DES CATÉGORIES D'ÂGE DU FIL (Steve, 8 déc. 2026) ---
     Nouvelle section du menu « Âges du fil » : chaque utilisateur
     choisit les catégories d'âge qu'il veut voir dans son fil.
     La préférence est stockée localement sous
     AGE_FILTER_STORAGE_KEY (tableau de classements, ex.
     ["all", "8+", "13+"]) et lue dans viewer.ageRatings (ou
     viewer.allowedAgeRatings / viewer.ageFilter). RÈGLE : la
     préférence ne fait que RESTREINDRE le fil — elle ne peut jamais
     élargir au-delà de l'âge du lecteur : un lecteur de 14 ans qui
     coche 18+ ne voit toujours pas les posts 18+ (le garde-fou
     d'âge isAgeAppropriate reste appliqué avant). Sans préférence
     enregistrée (ou sélection vide) : toutes les catégories sont
     autorisées, sous réserve de l'âge. Ses propres posts restent
     toujours visibles. */
  var AGE_FILTER_STORAGE_KEY = "xchange-feed-age-filter-v1";
  function normalizeAgeRatings(list) {
    if (!list) return [];
    var arr = Array.isArray(list) ? list : String(list).split(",");
    var out = [];
    arr.forEach(function (raw) {
      var k = normalizeAgeRating(raw);
      if (out.indexOf(k) === -1) out.push(k);
    });
    /* Tri dans l'ordre canonique Tous âges, 8+, 13+, 16+, 18+. */
    var order = { "all": 0, "8+": 1, "13+": 2, "16+": 3, "18+": 4 };
    out.sort(function (a, b) { return order[a] - order[b]; });
    return out;
  }
  function viewerAllowedAgeRatings(viewer) {
    var raw = viewer && (viewer.ageRatings || viewer.allowedAgeRatings || viewer.ageFilter);
    if (raw === undefined || raw === null || raw === "") return null;
    var norm = normalizeAgeRatings(raw);
    if (!norm.length) return null;
    return norm;
  }
  function isAgePreferred(post, viewer) {
    if (!post) return true;
    if (isOwnPost(post, viewer)) return true;
    var allowed = viewerAllowedAgeRatings(viewer);
    if (!allowed) return true;
    return allowed.indexOf(effectiveAgeRating(post)) !== -1;
  }

  /* --- CONTESTATION DU CLASSEMENT D'ÂGE (Steve, 8 déc. 2026) ---
     Chaque post peut être contesté : un utilisateur propose un autre
     classement d'âge, et le classement du post est modifié
     AUTOMATIQUEMENT selon les décisions des utilisateurs. Règle de
     PLURALITÉ (v1.4.2) : le classement effectif est la catégorie qui
     a reçu le PLUS de votes — pas de majorité stricte, pas de
     minimum de votes. Dès qu'une catégorie mène, elle s'applique :
     si le plus de reclassements sont pour 18+, le post affiche 18+.
     Sans vote de contestation, le choix de l'auteur reste. En cas
     d'égalité en tête, le classement de l'auteur tranche. Les votes
     sont comptés dans post.ageContests = { "18+": n, "16+": n, ... } ;
     un navigateur ne vote qu'une fois par post (post.ageContestVote),
     mais il peut changer son vote (l'ancien est retiré, le nouveau
     compté). Local seulement pour l'instant — le serveur (Kit1)
     devra agréger les votes de tous les utilisateurs. */

  function ageContestCounts(post) {
    var counts = { "all": 0, "8+": 0, "13+": 0, "16+": 0, "18+": 0 };
    var src = post && post.ageContests;
    if (src && typeof src === "object") {
      Object.keys(counts).forEach(function (k) {
        var n = Number(src[k]);
        if (isFinite(n) && n > 0) counts[k] = Math.floor(n);
      });
    }
    return counts;
  }

  function ageContestTotal(post) {
    var counts = ageContestCounts(post);
    var total = 0;
    Object.keys(counts).forEach(function (k) { total += counts[k]; });
    return total;
  }

  /* Classement décidé par les utilisateurs (pluralité), ou null si
     aucun vote de contestation. Le plus voté gagne ; en cas d'égalité
     en tête, le classement de l'auteur tranche. */
  function contestedAgeRating(post) {
    var counts = ageContestCounts(post);
    var total = ageContestTotal(post);
    if (total === 0) return null;
    var bestN = 0, tied = [];
    Object.keys(counts).forEach(function (k) {
      if (counts[k] > bestN) { bestN = counts[k]; tied = [k]; }
      else if (counts[k] === bestN && bestN > 0) { tied.push(k); }
    });
    if (bestN === 0) return null;
    /* Un seul vainqueur : il gagne. Égalité en tête : aucun
       vainqueur — le classement de l'auteur reste. */
    if (tied.length === 1) return tied[0];
    return null;
  }

  /* Classement effectif d'un post : celui décidé par les utilisateurs
     (pluralité des contestations), sinon celui choisi par l'auteur. */
  function effectiveAgeRating(post) {
    return contestedAgeRating(post) || postAgeRating(post);
  }

  /* Enregistre (ou déplace) le vote de contestation de CE navigateur
     sur un post. previousVote = classement déjà voté ici ("" si
     aucun). Retourne { ok, counts, total, effective, contested }.
     Ne change jamais le classement choisi par l'auteur (post.ageRating)
     : c'est effectiveAgeRating qui tranche à l'affichage. */
  function recordAgeContest(post, suggestedRating, previousVote) {
    if (!post) return { ok: false };
    var rating = normalizeAgeRating(suggestedRating);
    if (!post.ageContests || typeof post.ageContests !== "object") post.ageContests = {};
    var prev = (previousVote === undefined || previousVote === null || previousVote === "")
      ? "" : normalizeAgeRating(previousVote);
    if (prev && prev !== rating) {
      var had = Number(post.ageContests[prev]) || 0;
      if (had > 1) post.ageContests[prev] = had - 1;
      else delete post.ageContests[prev];
    }
    if (!prev || prev !== rating) {
      post.ageContests[rating] = (Number(post.ageContests[rating]) || 0) + 1;
    }
    var counts = ageContestCounts(post);
    return { ok: true, counts: counts, total: ageContestTotal(post),
      effective: effectiveAgeRating(post), contested: contestedAgeRating(post) };
  }

  /* Nouveaux utilisateurs (Steve, 8 déc. 2026) : visibilité maximale
     gratuite pendant le premier mois après l'inscription. */
  var NEW_USER_DAYS = 30;
  var NEW_USER_WINDOW_MS = NEW_USER_DAYS * 24 * 3600000;
  var NEW_USER_STORAGE_KEY = "xchange-account-registered-at-v1";

  /* --- Table des règles : UNE seule source de vérité --- */
  var BADGE_REACH = {
    diamond: {
      key: "diamond", symbol: "◆",
      labelFr: "Créateur — Diamant", labelEn: "Creator — Diamond",
      weight: 100, boost: 3, maxPerTop10: 3,
      discovery: "everywhere",
      reachFr: "Partout : tous les fils, tous les utilisateurs, abonnés ou non.",
      reachEn: "Everywhere: every feed, every user, followers or not.",
      followers: true, nonFollowers: true,
      pourVous: true, abonnements: true, tendances: true,
      discoveryNeedsEngagement: 0, discoveryMaxAgeHours: null
    },
    gold: {
      key: "gold", symbol: "★",
      labelFr: "Vérifié — Or", labelEn: "Verified — Gold",
      weight: 70, boost: 2, maxPerTop10: 2,
      discovery: "broad",
      reachFr: "Large : tous leurs abonnés, plus Pour vous et Tendances pour tout le monde.",
      reachEn: "Broad: all their followers, plus For you and Trending for everyone.",
      followers: true, nonFollowers: true,
      pourVous: true, abonnements: true, tendances: true,
      discoveryNeedsEngagement: 0, discoveryMaxAgeHours: null
    },
    platinum: {
      key: "platinum", symbol: "✪",
      labelFr: "Platine", labelEn: "Platinum",
      weight: 85, boost: 2, maxPerTop10: 2,
      discovery: "enhanced",
      reachFr: "Accrue : tous leurs abonnés, plus Pour vous et Tendances pour tout le monde, classé au-dessus de l'or.",
      reachEn: "Increased: all their followers, plus For you and Trending for everyone, ranked above Gold.",
      followers: true, nonFollowers: true,
      pourVous: true, abonnements: true, tendances: true,
      discoveryNeedsEngagement: 0, discoveryMaxAgeHours: null
    },
    blue: {
      key: "blue", symbol: "⬢",
      labelFr: "Gouvernement — Bleu", labelEn: "Government — Blue",
      weight: 60, boost: 2, maxPerTop10: 2,
      discovery: "institutional",
      reachFr: "Large institutionnel : tous leurs abonnés + Pour vous pour tout le monde ; Tendances seulement si très partagé.",
      reachEn: "Broad institutional: all their followers + For you for everyone; Trending only if widely shared.",
      followers: true, nonFollowers: true,
      pourVous: true, abonnements: true, tendances: false,
      discoveryNeedsEngagement: 0, discoveryMaxAgeHours: null,
      tendancesNeedsEngagement: 10
    },
    green: {
      key: "green", symbol: "❖",
      labelFr: "Personne historique — Vert", labelEn: "Historical person — Green",
      weight: 55, boost: 2, maxPerTop10: 2,
      discovery: "historical",
      reachFr: "Éducatif : tous leurs abonnés + Pour vous pour tout le monde ; Tendances seulement si partagé (engagement >= 5). Badge vert gratuit, réservé aux personnes historiques décédées.",
      reachEn: "Educational: all their followers + For you for everyone; Trending only if shared (engagement >= 5). Free green badge, reserved for deceased historical persons.",
      followers: true, nonFollowers: true,
      pourVous: true, abonnements: true, tendances: false,
      discoveryNeedsEngagement: 0, discoveryMaxAgeHours: null,
      tendancesNeedsEngagement: 5
    },
    silver: {
      key: "silver", symbol: "✦",
      labelFr: "Vérifié — Argent", labelEn: "Verified — Silver",
      weight: 40, boost: 1, maxPerTop10: 2,
      discovery: "limited",
      reachFr: "Abonnés + découverte limitée : Pour vous pour les non-abonnés seulement si récent (< 24 h) ou partagé (engagement >= 5).",
      reachEn: "Followers + limited discovery: For you for non-followers only if recent (< 24 h) or shared (engagement >= 5).",
      followers: true, nonFollowers: false,
      pourVous: true, abonnements: true, tendances: true,
      discoveryNeedsEngagement: 5, discoveryMaxAgeHours: 24,
      tendancesNeedsEngagement: 5
    },
    plus: {
      key: "plus", symbol: "+",
      labelFr: "Plus", labelEn: "Plus",
      weight: 25, boost: 1, maxPerTop10: 2,
      discovery: "plus",
      reachFr: "Abonnés + découverte réduite : Pour vous pour les non-abonnés seulement si récent (< 48 h) ou partagé (engagement >= 10). Au-dessus du blanc, en dessous de l'argent.",
      reachEn: "Followers + reduced discovery: For you for non-followers only if recent (< 48 h) or shared (engagement >= 10). Above white, below silver.",
      followers: true, nonFollowers: false,
      pourVous: true, abonnements: true, tendances: true,
      discoveryNeedsEngagement: 10, discoveryMaxAgeHours: 48,
      tendancesNeedsEngagement: 10
    },
    white: {
      key: "white", symbol: "○",
      labelFr: "Standard", labelEn: "Standard",
      weight: 10, boost: 1, maxPerTop10: 2,
      discovery: "followers-only",
      reachFr: "Abonnés seulement. Percée dans Pour vous pour tout le monde seulement si le post explose (engagement >= 20).",
      reachEn: "Followers only. Breakout into For you for everyone only if the post takes off (engagement >= 20).",
      followers: true, nonFollowers: false,
      pourVous: true, abonnements: true, tendances: true,
      discoveryNeedsEngagement: 20, discoveryMaxAgeHours: null,
      tendancesNeedsEngagement: 20
    }
  };

  var BREAKOUT_ENGAGEMENT = 20;   /* seuil de percée d'un post blanc */
  var MAX_AGE_DAYS_DISCOVERY = 7; /* hors Pour vous / Tendances après 7 jours */
  var MAX_CONSECUTIVE_SAME_AUTHOR = 2;

  var VALID_BADGES = ["diamond", "platinum", "gold", "blue", "green", "silver", "plus", "white"];
  var VALID_TABS = ["pour-vous", "abonnements", "tendances"];

  function normalizeHandle(handle) {
    if (!handle) return "";
    return String(handle).trim().replace(/^@/, "").toLowerCase();
  }

  /* Badge d'un post : celui du post s'il est valide, sinon celui résolu
     pour l'identifiant (badges.js en démo, serveur à venir), sinon blanc. */
  function getBadge(post) {
    if (post && VALID_BADGES.indexOf(post.badge) !== -1) return post.badge;
    var handle = post && (post.authorHandle || post.author || post.handle);
    if (typeof window !== "undefined" && window.XchanGeBadges &&
        typeof window.XchanGeBadges.getBadgeForHandle === "function") {
      try {
        var b = window.XchanGeBadges.getBadgeForHandle(handle);
        if (VALID_BADGES.indexOf(b) !== -1) return b;
      } catch (e) { /* résolution indisponible : on retombe sur blanc */ }
    }
    return "white";
  }

  /* Date d'inscription de l'auteur d'un post (ms depuis l'époque).
     Ordre des sources : 1) champ du post (authorRegisteredAt, fourni
     par le serveur — Kit1 : accounts.created_at) et ses alias ;
     2) registre des comptes window.XchanGeAccounts.getRegisteredAt ;
     3) en démo locale, la date enregistrée par le gate à la création
     du compte de CE navigateur (« vous »). 0 = inconnue : sans date,
     pas de boost nouveau compte — on n'invente rien. */
  function parseMs(value) {
    if (value === undefined || value === null || value === "") return 0;
    var ms = (typeof value === "number") ? value : Date.parse(value);
    return isNaN(ms) ? 0 : ms;
  }

  function authorRegisteredAt(post) {
    if (!post) return 0;
    var ms = parseMs(post.authorRegisteredAt) || parseMs(post.authorJoinedAt) ||
      parseMs(post.authorCreatedAt);
    if (ms) return ms;
    var handle = post.authorHandle || post.author || post.handle;
    if (typeof window !== "undefined" && window.XchanGeAccounts &&
        typeof window.XchanGeAccounts.getRegisteredAt === "function") {
      try { ms = parseMs(window.XchanGeAccounts.getRegisteredAt(handle)); if (ms) return ms; } catch (e) {}
    }
    if (typeof window !== "undefined" && normalizeHandle(handle) === "vous") {
      try {
        var stored = window.localStorage && window.localStorage.getItem(NEW_USER_STORAGE_KEY);
        ms = parseMs(stored);
        if (ms) return ms;
      } catch (e) { /* stockage indisponible : pas de date locale */ }
    }
    return 0;
  }

  /* Nouvel utilisateur : inscrit depuis moins de 30 jours (premier
     mois, gratuit). Un drapeau explicite authorIsNew sur le post prime
     (le serveur peut le poser) ; sinon c'est la date qui décide. */
  function isNewUser(post, now) {
    if (!post) return false;
    if (post.authorIsNew === true) return true;
    if (post.authorIsNew === false) return false;
    now = now || Date.now();
    var registered = authorRegisteredAt(post);
    if (!registered) return false;
    var age = now - registered;
    return age >= 0 && age < NEW_USER_WINDOW_MS;
  }

  /* Jours restants de visibilité gratuite (0 si le mois est fini). */
  function newUserDaysLeft(post, now) {
    if (!post) return 0;
    if (post.authorIsNew === true && !authorRegisteredAt(post)) return NEW_USER_DAYS;
    now = now || Date.now();
    var registered = authorRegisteredAt(post);
    if (!registered) return 0;
    var left = Math.ceil((registered + NEW_USER_WINDOW_MS - now) / 86400000);
    return left > 0 ? left : 0;
  }

  /* Badge effectif : diamant temporaire pour un nouvel utilisateur,
     sinon le badge réel du compte. */
  function effectiveBadge(post, now) {
    return isNewUser(post, now) ? "diamond" : getBadge(post);
  }

  function replyCount(post) {
    if (!post) return 0;
    if (Array.isArray(post.replies)) return post.replies.length;
    return Number(post.replies) || 0;
  }

  function engagement(post) {
    if (!post) return 0;
    return (Number(post.likes) || 0) * 2 +
      (Number(post.reposts) || 0) * 3 +
      replyCount(post) * 1.5;
  }

  function createdMs(post) {
    if (!post || post.createdAt === undefined || post.createdAt === null) return 0;
    var ms = (typeof post.createdAt === "number")
      ? post.createdAt
      : Date.parse(post.createdAt);
    return isNaN(ms) ? 0 : ms;
  }

  function ageHours(post, now) {
    var age = (now - createdMs(post)) / 3600000;
    return age < 0 ? 0 : age;
  }

  function isFollowing(viewer, authorHandle) {
    if (!viewer || !Array.isArray(viewer.following)) return false;
    var norm = normalizeHandle(authorHandle);
    for (var i = 0; i < viewer.following.length; i++) {
      if (normalizeHandle(viewer.following[i]) === norm) return true;
    }
    return false;
  }

  function isOwnPost(post, viewer) {
    if (!viewer || !viewer.handle || !post) return false;
    return normalizeHandle(viewer.handle) === normalizeHandle(post.authorHandle || post.author || post.handle);
  }

  /* Score déterministe d'un post pour un lecteur donné. */
  function scorePost(post, viewer, now) {
    now = now || Date.now();
    var badge = effectiveBadge(post, now);
    var rule = BADGE_REACH[badge];
    var eng = engagement(post);
    var age = ageHours(post, now);
    var freshness = age >= 48 ? 0 : 20 * (48 - age) / 48;
    var score = rule.weight + eng * 2 + freshness;
    if (isFollowing(viewer, post.authorHandle || post.author || post.handle)) score += 15;
    if (isOwnPost(post, viewer)) score += 5;
    var velocity = eng / Math.max(1, age);
    var trend = velocity * (rule.weight / 50);
    return { badge: badge, isNew: isNewUser(post, now), score: score, trend: trend, engagement: eng, ageHours: age, freshness: freshness };
  }

  /* Portée d'un post pour un lecteur : où il a le droit d'apparaître. */
  function audienceFor(post, viewer, now) {
    now = now || Date.now();
    var badge = getBadge(post);
    var rule = BADGE_REACH[badge];
    var eng = engagement(post);
    var age = ageHours(post, now);
    var following = isFollowing(viewer, post.authorHandle || post.author || post.handle);
    var own = isOwnPost(post, viewer);
    var reasons = [];

    /* Ses propres posts : toujours visibles pour leur auteur. */
    if (own) {
      return { badge: badge, pourVous: true, abonnements: true, tendances: true,
        reason: "own", reasonFr: "Votre propre publication.",
        reasonEn: "Your own post." };
    }

    /* NOUVEAU COMPTE, PREMIER MOIS GRATUIT (Steve, 8 déc. 2026) :
       visibilité maximale sur tous les fils, comme un diamant
       temporaire — abonnés ou non, Pour vous, Abonnements, Tendances.
       Après 30 jours, l'algorithme régulier par badge reprend. */
    if (isNewUser(post, now)) {
      var daysLeft = newUserDaysLeft(post, now);
      return { badge: "diamond", isNew: true, newUserDaysLeft: daysLeft,
        pourVous: true, abonnements: true, tendances: true, discovery: true,
        reason: "new-user",
        reasonFr: "Nouveau compte — visibilité gratuite pendant le premier mois" +
          (daysLeft > 0 ? " (" + daysLeft + " jour" + (daysLeft > 1 ? "s" : "") + " restant" + (daysLeft > 1 ? "s" : "") + ")." : "."),
        reasonEn: "New account — free visibility during the first month" +
          (daysLeft > 0 ? " (" + daysLeft + " day" + (daysLeft > 1 ? "s" : "") + " left)." : ".") };
    }

    /* Abonnements : suivi, ou diamant (partout, même sans abonnement). */
    var inAbonnements = following || badge === "diamond";

    /* Pour vous : suivi, ou découverte selon le badge. */
    var inPourVous = false;
    var discovery = false;
    if (following) { inPourVous = true; reasons.push("following"); }
    else if (rule.nonFollowers) { inPourVous = true; discovery = true; reasons.push("discovery-" + rule.discovery); }
    else if (rule.discoveryNeedsEngagement > 0 && eng >= rule.discoveryNeedsEngagement) {
      inPourVous = true; discovery = true; reasons.push("breakout");
    } else if (rule.discoveryMaxAgeHours !== null && age <= rule.discoveryMaxAgeHours) {
      inPourVous = true; discovery = true; reasons.push("recent");
    }

    /* Tendances : vitesse d'engagement + porte du badge. */
    var trendNeed = rule.tendancesNeedsEngagement || 0;
    var inTendances = false;
    if (rule.tendances && eng >= trendNeed) inTendances = true;
    else if (!rule.tendances && eng >= trendNeed && trendNeed > 0) inTendances = true;
    if (badge === "blue" && eng < 10) inTendances = false;
    if (badge === "diamond" || badge === "platinum" || badge === "gold") inTendances = true;

    return { badge: badge, pourVous: inPourVous, abonnements: inAbonnements,
      tendances: inTendances, discovery: discovery,
      reason: reasons.join("+") || "followers-only",
      reasonFr: following ? "Vous suivez cet auteur."
        : discovery ? "Découverte — badge " + rule.labelFr + "."
        : "Abonnés seulement — badge " + rule.labelFr + ".",
      reasonEn: following ? "You follow this author."
        : discovery ? "Discovery — " + rule.labelEn + " badge."
        : "Followers only — " + rule.labelEn + " badge." };
  }

  function eligible(post, viewer, tab, now) {
    if (VALID_TABS.indexOf(tab) === -1) tab = "pour-vous";
    now = now || Date.now();
    /* CLASSEMENT D'ÂGE (Steve, 8 déc. 2026) : le fil n'affiche que
       les posts appropriés à l'âge du lecteur — un post 18+ ne
       paraît jamais dans le fil d'un lecteur de moins de 18 ans.
       Âge inconnu : seuls les « Tous âges ». Ses propres posts
       restent toujours visibles (isAgeAppropriate). */
    if (!isAgeAppropriate(post, viewer, now)) return false;
    /* Préférence du lecteur (section « Âges du fil » du menu) : le
       fil ne montre que les catégories d'âge choisies — elle ne fait
       que restreindre, jamais élargir au-delà de l'âge. */
    if (!isAgePreferred(post, viewer)) return false;
    /* Vieux posts : hors découverte, jamais hors Abonnements / profil. */
    if ((tab === "pour-vous" || tab === "tendances") &&
        ageHours(post, now) > MAX_AGE_DAYS_DISCOVERY * 24 &&
        !isOwnPost(post, viewer)) return false;
    var aud = audienceFor(post, viewer, now);
    if (tab === "pour-vous") return aud.pourVous;
    if (tab === "abonnements") return aud.abonnements;
    if (tab === "tendances") return aud.tendances && engagement(post) > 0;
    return false;
  }

  /* Explication lisible : pourquoi ce post apparaît dans ce fil. */
  function explainPost(post, viewer, tab, now) {
    now = now || Date.now();
    var s = scorePost(post, viewer, now);
    var aud = audienceFor(post, viewer, now);
    var langEn = false;
    try { langEn = typeof document !== "undefined" && document.documentElement && document.documentElement.lang === "en"; } catch (e) {}
    /* Libellé du VRAI badge du compte (pas du diamant temporaire) :
       un nouveau compte blanc reste blanc, avec visibilité Diamant
       temporaire pendant son premier mois gratuit. */
    var realBadge = getBadge(post);
    var badgeLabel = langEn ? BADGE_REACH[realBadge].labelEn : BADGE_REACH[realBadge].labelFr;
    var why = langEn ? aud.reasonEn : aud.reasonFr;
    var ageRating = postAgeRating(post);
    var ageLabel = ageRatingLabel(ageRating, langEn);
    var effective = effectiveAgeRating(post);
    var text = (langEn ? "Shown because: " : "Affiché parce que : ") + why +
      " — " + badgeLabel + " · " + ageRatingLabel(effective, langEn) + " · score " + Math.round(s.score) +
      " · engagement " + s.engagement;
    if (effective !== ageRating) text += langEn ? " · age rating contested by users, now " + ageRatingLabel(effective, true) + " (author chose " + ageLabel + ")" : " · classement contesté par les utilisateurs, maintenant " + ageRatingLabel(effective, false) + " (l'auteur avait choisi " + ageLabel + ")";
    if (s.isNew) text += langEn ? " · new account, first month free (temporary Diamond visibility)" : " · nouveau compte, premier mois gratuit (visibilité Diamant temporaire)";
    return { badge: s.badge, isNew: s.isNew, score: s.score, trend: s.trend, engagement: s.engagement, ageRating: effective, authorAgeRating: ageRating, text: text };
  }

  /* Déduplication : même auteur + même texte à moins de 24 h -> plus récent. */
  function dedupe(posts, now) {
    now = now || Date.now();
    var seen = {};
    var out = [];
    var sorted = posts.slice().sort(function (a, b) { return createdMs(b) - createdMs(a); });
    sorted.forEach(function (p) {
      var key = normalizeHandle(p.authorHandle || p.author || p.handle) + "||" + String(p.text || "").trim().toLowerCase();
      if (seen[key] && (now - createdMs(p)) < 24 * 3600000) return;
      seen[key] = true;
      out.push(p);
    });
    return out;
  }

  /* Anti-noyade : plafonds par auteur dans le top 10 + jamais 3 d'affilée. */
  /* Plafond top 10 : on remplit la fenêtre des 10 premiers avec le reste
     du fil AVANT les posts différés — sinon un diamant différé remonterait
     dans le top 10 qu'on vient de dégager. */
  function interleaveHeap(list) {
    var byAuthor = {};
    var authorOrder = [];
    list.forEach(function (p) {
      var a = normalizeHandle(p.authorHandle || p.author || p.handle);
      if (!byAuthor[a]) { byAuthor[a] = []; authorOrder.push(a); }
      byAuthor[a].push(p);
    });
    var out = [];
    var runAuthor = "";
    var runCount = 0;
    var remaining = list.length;
    while (remaining > 0) {
      var best = null;
      var bestCount = -1;
      for (var k = 0; k < authorOrder.length; k++) {
        var a = authorOrder[k];
        var q = byAuthor[a];
        if (!q.length) continue;
        if (a === runAuthor && runCount >= MAX_CONSECUTIVE_SAME_AUTHOR) continue;
        if (q.length > bestCount) { best = a; bestCount = q.length; }
      }
      if (best === null) best = authorOrder.filter(function (a) { return byAuthor[a].length; })[0];
      var next = byAuthor[best].shift();
      remaining--;
      if (best === runAuthor) runCount++;
      else { runAuthor = best; runCount = 1; }
      out.push(next);
    }
    return out;
  }

  function applyAntiSpam(ranked, now) {
    var top = ranked.slice(0, 10);
    var rest = ranked.slice(10);
    var counts = {};
    var kept = [];
    var deferred = [];
    top.forEach(function (p) {
      var badge = effectiveBadge(p, now);
      var max = BADGE_REACH[badge].maxPerTop10;
      var author = normalizeHandle(p.authorHandle || p.author || p.handle);
      counts[author] = counts[author] || 0;
      if (counts[author] < max) { counts[author]++; kept.push(p); }
      else deferred.push(p);
    });
    /* 1) Entrelacement global (jamais 3 d'affilée du même auteur).
       2) Réparation du plafond top 10 : un auteur en trop dans les 10
       premiers est échangé avec le premier post d'un autre auteur situé
       au-delà de la 10e place. S'il n'y a pas de candidat au-delà
       (fil trop court), le plafond ne peut pas être respecté — on garde
       l'ordre entrelacé tel quel, c'est inévitable. */
    var ordered = interleaveHeap(kept.concat(rest, deferred));
    for (var pass = 0; pass < 20; pass++) {
      var seen = {};
      var excessIdx = -1;
      for (var i = 0; i < Math.min(10, ordered.length); i++) {
        var a = normalizeHandle(ordered[i].authorHandle || ordered[i].author || ordered[i].handle);
        seen[a] = (seen[a] || 0) + 1;
        if (seen[a] > BADGE_REACH[effectiveBadge(ordered[i], now)].maxPerTop10) { excessIdx = i; break; }
      }
      if (excessIdx === -1) break;
      var excessAuthor = normalizeHandle(ordered[excessIdx].authorHandle || ordered[excessIdx].author || ordered[excessIdx].handle);
      var swapIdx = -1;
      for (var j = 10; j < ordered.length; j++) {
        var aj = normalizeHandle(ordered[j].authorHandle || ordered[j].author || ordered[j].handle);
        if (aj !== excessAuthor) { swapIdx = j; break; }
      }
      if (swapIdx === -1) break;
      var tmp = ordered[excessIdx];
      ordered[excessIdx] = ordered[swapIdx];
      ordered[swapIdx] = tmp;
    }
    return ordered;
  }

  /* Fil classé pour un onglet et un lecteur. Auto-structuré : tout découle
     de BADGE_REACH + engagement + fraîcheur, sans curation manuelle.
     Blocs de 25 (Steve, 8 déc. 2026) : les posts éligibles sont triés
     du plus récent au plus ancien, découpés en blocs de 25, et chaque
     bloc est classé par score — le badge ordonne chaque bloc, la
     récence ordonne les blocs. Sans limite explicite, tous les blocs
     sont renvoyés ; une limite (nombre) plafonne le total ; 0 ou
     Infinity = sans plafond (les stories l'utilisent). */
  function rankFeed(posts, viewer, tab, now, limit) {
    if (!Array.isArray(posts)) return [];
    if (VALID_TABS.indexOf(tab) === -1) tab = "pour-vous";
    now = now || Date.now();
    var clean = dedupe(posts, now);
    var eligiblePosts = [];
    clean.forEach(function (p) {
      if (eligible(p, viewer, tab, now)) eligiblePosts.push(p);
    });
    /* Les plus récents d'abord, puis découpe en blocs de 25. */
    eligiblePosts.sort(function (a, b) { return createdMs(b) - createdMs(a); });
    var ranked = [];
    for (var start = 0; start < eligiblePosts.length; start += FEED_BLOCK_SIZE) {
      var block = eligiblePosts.slice(start, start + FEED_BLOCK_SIZE);
      var scored = [];
      block.forEach(function (p) {
        var s = scorePost(p, viewer, now);
        scored.push({ post: p, score: s.score, trend: s.trend, created: createdMs(p) });
      });
      scored.sort(function (a, b) {
        var by = tab === "tendances" ? (b.trend - a.trend) : (b.score - a.score);
        if (by !== 0) return by;
        return b.created - a.created;
      });
      var rankedBlock = scored.map(function (x) { return x.post; });
      if (tab !== "tendances") rankedBlock = applyAntiSpam(rankedBlock, now);
      ranked = ranked.concat(rankedBlock);
    }
    if (limit) ranked = ranked.slice(0, limit);
    return ranked;
  }

  /* Raccourci : portée d'un post pour TOUT le monde (vue créateur / admin). */
  function reachSummary(post, now) {
    now = now || Date.now();
    var badge = getBadge(post);
    var isNew = isNewUser(post, now);
    var rule = BADGE_REACH[isNew ? "diamond" : badge];
    var eng = engagement(post);
    var age = ageHours(post, now);
    var discovery = isNew || rule.nonFollowers ||
      (rule.discoveryNeedsEngagement > 0 && eng >= rule.discoveryNeedsEngagement) ||
      (rule.discoveryMaxAgeHours !== null && age <= rule.discoveryMaxAgeHours);
    var ageRating = postAgeRating(post);
    return {
      badge: badge,
      isNew: isNew,
      newUserDaysLeft: isNew ? newUserDaysLeft(post, now) : 0,
      ageRating: effectiveAgeRating(post),
      authorAgeRating: ageRating,
      contestedAgeRating: contestedAgeRating(post),
      minAge: minAgeForRating(effectiveAgeRating(post)),
      followers: true,
      nonFollowersDiscovery: discovery,
      pourVous: true,
      tendances: (badge === "diamond" || badge === "platinum" || badge === "gold" || isNew) ? true : eng >= (rule.tendancesNeedsEngagement || 0),
      reachFr: isNew ? "Nouveau compte — visible partout gratuitement pendant le premier mois, puis algorithme régulier." : rule.reachFr,
      reachEn: isNew ? "New account — visible everywhere free during the first month, then the regular algorithm." : rule.reachEn
    };
  }

  var api = {
    VERSION: VERSION,
    FEED_LIMIT: FEED_LIMIT,
    FEED_BLOCK_SIZE: FEED_BLOCK_SIZE,
    AGE_RATINGS: AGE_RATINGS,
    VALID_AGE_RATINGS: VALID_AGE_RATINGS,
    BADGE_REACH: BADGE_REACH,
    BREAKOUT_ENGAGEMENT: BREAKOUT_ENGAGEMENT,
    MAX_AGE_DAYS_DISCOVERY: MAX_AGE_DAYS_DISCOVERY,
    NEW_USER_DAYS: NEW_USER_DAYS,
    NEW_USER_WINDOW_MS: NEW_USER_WINDOW_MS,
    NEW_USER_STORAGE_KEY: NEW_USER_STORAGE_KEY,
    normalizeAgeRating: normalizeAgeRating,
    minAgeForRating: minAgeForRating,
    ageRatingLabel: ageRatingLabel,
    postAgeRating: postAgeRating,
    viewerAge: viewerAge,
    isAgeAppropriate: isAgeAppropriate,
    AGE_FILTER_STORAGE_KEY: AGE_FILTER_STORAGE_KEY,
    normalizeAgeRatings: normalizeAgeRatings,
    viewerAllowedAgeRatings: viewerAllowedAgeRatings,
    isAgePreferred: isAgePreferred,
    ageContestCounts: ageContestCounts,
    ageContestTotal: ageContestTotal,
    contestedAgeRating: contestedAgeRating,
    effectiveAgeRating: effectiveAgeRating,
    recordAgeContest: recordAgeContest,
    getBadge: getBadge,
    authorRegisteredAt: authorRegisteredAt,
    isNewUser: isNewUser,
    newUserDaysLeft: newUserDaysLeft,
    effectiveBadge: effectiveBadge,
    engagement: engagement,
    ageHours: ageHours,
    scorePost: scorePost,
    audienceFor: audienceFor,
    eligible: eligible,
    explainPost: explainPost,
    dedupe: dedupe,
    applyAntiSpam: applyAntiSpam,
    rankFeed: rankFeed,
    reachSummary: reachSummary,
    normalizeHandle: normalizeHandle
  };

  if (typeof window !== "undefined") window.XchanGeFeedAlgorithm = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  /* Branchement automatique au fil local (fame.js) : quand la page est
     chargée, on expose l'algorithme ; fame.js l'utilise dans render()
     s'il est présent, sinon il garde son tri chronologique. */
  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", function () {
      try {
        var note = document.getElementById("feed-algorithm-note");
        if (note) note.hidden = false;
      } catch (e) {}
    });
  }
})();
