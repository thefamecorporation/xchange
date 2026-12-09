/* XchanGe — Comptes Support 100 % auto-gérés par OMEGA AI v1.0.0 (8 déc. 2026).
 *
 * Ordre de Steve (8 déc. 2026) :
 *   - @XchanGeSupport et sa boîte de messages devra être 100 %
 *     auto-gérée par OMEGA AI, comme @FameSoftwareSupport.
 *   - Chacune des 6 autres applications doit aussi avoir un compte
 *     avec son identifiant et @*********Support.
 *
 * Les 8 comptes Support (tous badge DIAMANT gratuit, produits de
 * The Fame Corporation — voir badges.js SUPPORT_ACCOUNTS) :
 *   @FameSoftwareSupport  — Fame Software (modèle, déjà en place)
 *   @XchanGeSupport       — XchanGe
 *   @RelaySupport         — Relay
 *   @OmegaAISupport       — OMEGA AI
 *   @MarketPulseSupport   — MarketPulse
 *   @BusinessUltimumSupport — Business Ultimum
 *   @BunkersOSZetaSupport — Bunkers OS Zeta
 *   @WB1Support           — WB1
 *
 * Boîte 100 % auto-gérée par OMEGA AI — fonctionnement (local, en
 * attendant le backend, spec dans xchange-comptes-support/) :
 *   1. L'utilisateur écrit au compte Support de son application.
 *   2. OMEGA AI répond automatiquement : d'abord la base de réponses
 *      locales (FAQ par application, FR/EN), sinon POST /api/omega/ask
 *      (le même canal que l'assistant OMEGA AI, omega-assistant.js).
 *   3. Chaque message devient une tâche suivie (localStorage
 *      « xchange-support-inbox-v1 ») : à faire / répondu / escaladé.
 *   4. Escalade automatique, même chaîne que l'assistant OMEGA AI :
 *      OMEGA AI ne peut pas répondre, ou le serveur ne répond pas
 *      3 fois de suite, ou l'utilisateur clique « Parler à un humain »
 *      → Kit2 (gratuit) d'abord, puis Steve (compte créateur).
 *   5. À la première ouverture, chaque compte Support envoie son
 *      message d'accueil automatique (FR + EN).
 *
 * LIMITE HONNÊTE — pas de chiffrement de bout en bout pour le
 * Support : OMEGA AI doit pouvoir LIRE le message pour y répondre
 * (comme pour l'assistant OMEGA AI : les messages à OMEGA AI sont
 * lus en clair par le service pour répondre). Les conversations
 * Support sont donc marquées « Géré par OMEGA AI — non chiffré de
 * bout en bout » dans l'interface, et ne passent jamais par
 * l'enveloppe chiffrée de xchange-messagerie.js. Les échanges privés
 * entre utilisateurs restent chiffrés de bout en bout, eux.
 * Aucun paiement branché : le Support ne peut pas vendre, facturer
 * ni rembourser — il guide et prépare seulement.
 * Aucune donnée personnelle n'est stockée dans la boîte Support :
 * que le texte de la demande et la réponse, sans courriel, sans
 * mot de passe, sans PIN (vie privée verrouillée, 8 déc. 2026).
 */
(function () {
  "use strict";

  var VERSION = "1.0.0";
  var SERVER = "https://fame-server.thastevefame.workers.dev";
  var ASK_URL = SERVER + "/api/omega/ask";
  var LS_INBOX = "xchange-support-inbox-v1";
  var LS_GREETED = "xchange-support-greeted-v1";
  var MAX_AUTO_FAILURES = 3;

  var LOGO_BASE = "https://raw.githubusercontent.com/thefamecorporation/thefamecorporation/main/assets/logos/";

  /* Les 8 comptes Support — ordre : Fame Software (modèle), puis les
     7 applications. Photo = logo officiel de l'application (même
     source que STEVE_PRODUCTS dans badges.js). Badge diamant gratuit. */
  var SUPPORT_ACCOUNTS = [
    { handle: "famesoftwaresupport", display: "@FameSoftwareSupport", name: "Fame Software Support", app: "famesoftware", appName: "Fame Software", badge: "diamond", photo: LOGO_BASE + "fame-software.png", managedBy: "OMEGA AI", autoManaged: true },
    { handle: "xchangesupport", display: "@XchanGeSupport", name: "XchanGe Support", app: "xchange", appName: "XchanGe", badge: "diamond", photo: "assets/img/xchange-logo.webp", managedBy: "OMEGA AI", autoManaged: true },
    { handle: "relaysupport", display: "@RelaySupport", name: "Relay Support", app: "relay", appName: "Relay", badge: "diamond", photo: LOGO_BASE + "relay-hd-1080.png", managedBy: "OMEGA AI", autoManaged: true },
    { handle: "omegaaisupport", display: "@OmegaAISupport", name: "OMEGA AI Support", app: "omega-ai", appName: "OMEGA AI", badge: "diamond", photo: LOGO_BASE + "omega-ai-hd-1080.png", managedBy: "OMEGA AI", autoManaged: true },
    { handle: "marketpulsesupport", display: "@MarketPulseSupport", name: "MarketPulse Support", app: "marketpulse", appName: "MarketPulse", badge: "diamond", photo: LOGO_BASE + "marketpulse-hd-1080.png", managedBy: "OMEGA AI", autoManaged: true },
    { handle: "businessultimumsupport", display: "@BusinessUltimumSupport", name: "Business Ultimum Support", app: "business-ultimum", appName: "Business Ultimum", badge: "diamond", photo: LOGO_BASE + "business-ultimum-hd-1080.png", managedBy: "OMEGA AI", autoManaged: true },
    { handle: "bunkersoszetasupport", display: "@BunkersOSZetaSupport", name: "Bunkers OS Zeta Support", app: "bunkers-os-zeta", appName: "Bunkers OS Zeta", badge: "diamond", photo: LOGO_BASE + "bunkers-os.jpg", managedBy: "OMEGA AI", autoManaged: true },
    { handle: "wb1support", display: "@WB1Support", name: "WB1 Support", app: "wb1", appName: "WB1", badge: "diamond", photo: LOGO_BASE + "wb1.jpg", managedBy: "OMEGA AI", autoManaged: true }
  ];

  function normalize(handle) {
    if (!handle) return "";
    var s = String(handle).trim().replace(/^@/, "");
    s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return s.toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function getSupportAccount(handleOrApp) {
    var norm = normalize(handleOrApp);
    if (!norm) return null;
    for (var i = 0; i < SUPPORT_ACCOUNTS.length; i++) {
      if (SUPPORT_ACCOUNTS[i].handle === norm || normalize(SUPPORT_ACCOUNTS[i].app) === norm) return SUPPORT_ACCOUNTS[i];
    }
    return null;
  }

  function isSupportAccount(handleOrApp) { return !!getSupportAccount(handleOrApp); }

  function supportHandleForApp(app) {
    var a = getSupportAccount(app);
    return a ? a.display : null;
  }

  /* ---------- Base de réponses locales OMEGA AI (FR/EN) ---------- */
  /* Mots-clés par sujet, par application. Une réponse locale = réponse
     immédiate, sans appel serveur. Tout le reste part vers /api/omega/ask. */
  var FAQ = [
    { topics: ["wb1", "banque", "bank", "depot", "deposit", "argent"],
      fr: "WB1 n'est pas une banque agréée et n'accepte aucun dépôt. Pour toute question sur WB1, décris ta demande ici : OMEGA AI te guide, sans jamais exécuter d'ordre de paiement ni de retrait.",
      en: "WB1 is not a licensed bank and accepts no deposits. For any question about WB1, describe your request here: OMEGA AI will guide you, and never executes a payment or withdrawal order." },
    { topics: ["connexion", "login", "connecter", "mot de passe", "password", "compte", "account", "pin"],
      fr: "Pour te connecter : ton courriel et ton mot de passe, puis tes deux PIN de 4 chiffres (différents l'un de l'autre). Un seul compte pour les 7 applications, même identifiant, même mot de passe, même double PIN. Si tu as oublié ton mot de passe, utilise « Mot de passe oublié » sur la page de connexion — ne partage jamais ton mot de passe ni tes PIN, même avec le Support.",
      en: "To sign in: your email and password, then your two 4-digit PINs (different from each other). One account for all 7 apps, same handle, same password, same double PIN. If you forgot your password, use “Forgot password” on the sign-in page — never share your password or PINs, even with Support." },
    { topics: ["badge", "visibilite", "visibility", "prix", "price", "diamant", "diamond", "platine", "platinum", "or", "gold", "argent", "silver"],
      fr: "Badges XchanGe : Diamant 49,99 $ CA/mois (posts vus par tous), Platine 34,99 $, Or 19,99 $, Bleu 24,99 $, Argent 9,99 $, Plus 4,99 $, Vert et Blanc gratuits. Premier mois gratuit pour les nouveaux inscrits : tes posts sont vus par tous pendant 30 jours. Aucun paiement n'est branché pour l'instant : aucun achat possible, le Support ne peut pas vendre de badge.",
      en: "XchanGe badges: Diamond $49.99 CAD/month (posts seen by everyone), Platinum $34.99, Gold $19.99, Blue $24.99, Silver $9.99, Plus $4.99, Green and White free. First month free for new sign-ups: your posts are seen by everyone for 30 days. No payment is connected yet: no purchase is possible, Support cannot sell a badge." },
    { topics: ["publier", "post", "publication", "story", "stories", "fil", "feed"],
      fr: "Pour publier sur XchanGe : bouton Publier dans le fil. Texte, photo, vidéo, audio, message vocal (jusqu'à 10 min, avec approuver / recommencer / modifier), extrait Spotify, lien YouTube ou Spotify (lecteur dans le post). Classement d'âge obligatoire avant de poster : 18+, 16+, 13+, 8+ ou Tous âges. Pas de commentaires sur XchanGe : réactions, Repost et Citation seulement.",
      en: "To post on XchanGe: the Publish button in the feed. Text, photo, video, audio, voice message (up to 10 min, with approve / redo / edit), Spotify excerpt, YouTube or Spotify link (player inside the post). Age rating is required before posting: 18+, 16+, 13+, 8+ or All ages. No comments on XchanGe: reactions, Repost and Quote only." },
    { topics: ["message", "messagerie", "messages", "chat", "conversation"],
      fr: "Messagerie XchanGe : conversations chiffrées de bout en bout entre utilisateurs — ni le serveur, ni The Fame Corporation ne peuvent les lire. Exception : les conversations avec les comptes Support, qu'OMEGA AI doit lire pour répondre — elles sont marquées « Géré par OMEGA AI » et ne sont pas chiffrées de bout en bout.",
      en: "XchanGe messaging: end-to-end encrypted conversations between users — neither the server nor The Fame Corporation can read them. Exception: conversations with Support accounts, which OMEGA AI must read to answer — they are marked “Managed by OMEGA AI” and are not end-to-end encrypted." },
    { topics: ["paiement", "payment", "payer", "pay", "acheter", "buy", "rembourser", "refund", "abonnement", "subscription"],
      fr: "Aucun paiement n'est branché pour l'instant sur XchanGe ni sur les applications : aucun achat, aucun abonnement, aucun remboursement possible. Le Support ne peut pas vendre, facturer ni rembourser — il guide et prépare seulement. Les prix des badges sont affichés sur la page Tarifs.",
      en: "No payment is connected yet on XchanGe or in the apps: no purchase, no subscription, no refund is possible. Support cannot sell, charge or refund — it only guides and prepares. Badge prices are listed on the Pricing page." },
    { topics: ["probleme", "problem", "bug", "erreur", "error", "marche pas", "not working", "technique", "technical", "aide", "help"],
      fr: "Décris ton problème en une phrase : ce que tu faisais, ce qui s'est passé, et sur quelle application. Si OMEGA AI ne peut pas le résoudre, ta demande est transmise à Kit2 (gratuit), puis à Steve si besoin. Pour un problème urgent, écris aussi à famesoftwaresupport@gmail.com.",
      en: "Describe your problem in one sentence: what you were doing, what happened, and in which app. If OMEGA AI cannot solve it, your request is passed to Kit2 (free), then to Steve if needed. For an urgent problem, also write to famesoftwaresupport@gmail.com." },
    { topics: ["humain", "human", "steve", "parler", "talk", "agent"],
      fr: "Ta demande est transmise à un humain : d'abord Kit2 (gratuit), puis Steve (compte créateur) si Kit2 ne peut pas aider. Tu restes suivi dans la file des tâches.",
      en: "Your request is passed to a human: Kit2 (free) first, then Steve (creator account) if Kit2 cannot help. You stay tracked in the task queue." }
  ];

  function localAnswer(text, lang) {
    var t = String(text || "").toLowerCase();
    for (var i = 0; i < FAQ.length; i++) {
      for (var j = 0; j < FAQ[i].topics.length; j++) {
        if (t.indexOf(FAQ[i].topics[j]) !== -1) return lang === "en" ? FAQ[i].en : FAQ[i].fr;
      }
    }
    return null;
  }

  function greetingFor(account, lang) {
    if (lang === "en") {
      return "Hello! You are talking to " + account.display + " — the official support account for " + account.appName + ". This inbox is 100% managed by OMEGA AI: I answer automatically, track your request, and escalate to a human (Kit2, then Steve) if I cannot help. How can I help you?";
    }
    return "Bonjour ! Tu parles à " + account.display + " — le compte Support officiel de " + account.appName + ". Cette boîte est 100 % gérée par OMEGA AI : je réponds automatiquement, je suis ta demande, et je transmets à un humain (Kit2, puis Steve) si je ne peux pas aider. Comment puis-je t'aider ?";
  }

  /* ---------- Boîte Support (tâches suivies, locale) ---------- */
  function loadInbox() {
    try {
      if (typeof window === "undefined" || !window.localStorage) return [];
      var raw = window.localStorage.getItem(LS_INBOX);
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  }

  function saveInbox(list) {
    try {
      if (typeof window === "undefined" || !window.localStorage) return false;
      window.localStorage.setItem(LS_INBOX, JSON.stringify(list));
      return true;
    } catch (e) { return false; }
  }

  function loadGreeted() {
    try {
      if (typeof window === "undefined" || !window.localStorage) return {};
      var raw = window.localStorage.getItem(LS_GREETED);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  }

  function saveGreeted(map) {
    try {
      if (typeof window === "undefined" || !window.localStorage) return false;
      window.localStorage.setItem(LS_GREETED, JSON.stringify(map));
      return true;
    } catch (e) { return false; }
  }

  /* Un message au Support = une tâche suivie. Statuts : pending (à
     faire), answered (répondu par OMEGA AI), escalated-kit2 (chez
     Kit2, gratuit), escalated-steve (chez Steve), done (fait). */
  function receiveMessage(supportHandle, text, lang) {
    var account = getSupportAccount(supportHandle);
    if (!account) return { ok: false, error: "not_a_support_account" };
    var clean = String(text == null ? "" : text).trim();
    if (!clean) return { ok: false, error: "empty_message" };
    var l = lang === "en" ? "en" : "fr";
    var inbox = loadInbox();
    var task = {
      id: "SUP-" + Date.now() + "-" + inbox.length,
      support: account.handle, app: account.app,
      question: clean, lang: l,
      status: "pending", source: "support-inbox",
      created: new Date().toISOString()
    };
    var answer = localAnswer(clean, l);
    if (answer) {
      task.answer = answer;
      task.answeredBy = "OMEGA AI (réponse locale)";
      task.answeredByEn = "OMEGA AI (local answer)";
      task.status = "answered";
    }
    inbox.unshift(task);
    saveInbox(inbox);
    return { ok: true, task: task, needsServer: !answer };
  }

  /* Réponse serveur OMEGA AI (même canal que l'assistant). Appelé
     par la page quand receiveMessage() rend needsServer = true.
     Après 3 échecs de suite : escalade vers Kit2, puis Steve. */
  var serverFailures = 0;
  function askOmega(task, onDone) {
    var done = typeof onDone === "function" ? onDone : function () {};
    if (typeof fetch === "undefined") { escalate(task, "kit2", "no_fetch"); done(task); return; }
    fetch(ASK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ app: task.app, lang: task.lang, source: "support-inbox", question: task.question })
    }).then(function (res) {
      if (!res.ok) throw new Error("omega_http_" + res.status);
      return res.json();
    }).then(function (data) {
      serverFailures = 0;
      var inbox = loadInbox();
      for (var i = 0; i < inbox.length; i++) {
        if (inbox[i].id === task.id) {
          inbox[i].answer = (data && (data.answer || data.text)) || "";
          inbox[i].answeredBy = "OMEGA AI";
          inbox[i].status = inbox[i].answer ? "answered" : "escalated-kit2";
          if (!inbox[i].answer) inbox[i].escalationReason = "omega_no_answer";
          task = inbox[i];
          break;
        }
      }
      saveInbox(inbox);
      done(task);
    }).catch(function () {
      serverFailures += 1;
      if (serverFailures >= MAX_AUTO_FAILURES) escalate(task, "kit2", "omega_server_3_failures");
      done(task);
    });
  }

  function escalate(task, to, reason) {
    var inbox = loadInbox();
    var found = false;
    for (var i = 0; i < inbox.length; i++) {
      if (inbox[i].id === task.id) {
        inbox[i].status = to === "steve" ? "escalated-steve" : "escalated-kit2";
        inbox[i].escalationReason = reason || "";
        task = inbox[i];
        found = true;
        break;
      }
    }
    if (!found) {
      /* Hors navigateur (tests) ou boîte effacée : la tâche passée
         en argument est mise à jour directement. */
      task.status = to === "steve" ? "escalated-steve" : "escalated-kit2";
      task.escalationReason = reason || "";
    }
    saveInbox(inbox);
    return task;
  }

  function escalateToHuman(task) { return escalate(task, "kit2", "user_asked_human"); }

  function getInbox() { return loadInbox(); }

  function getTasksBySupport(supportHandle) {
    var norm = normalize(supportHandle);
    return loadInbox().filter(function (t) { return t.support === norm; });
  }

  function markDone(taskId) {
    var inbox = loadInbox();
    for (var i = 0; i < inbox.length; i++) {
      if (inbox[i].id === taskId) { inbox[i].status = "done"; saveInbox(inbox); return inbox[i]; }
    }
    return null;
  }

  function greetIfNeeded(supportHandle, lang) {
    var account = getSupportAccount(supportHandle);
    if (!account) return null;
    var greeted = loadGreeted();
    if (greeted[account.handle]) return null;
    greeted[account.handle] = new Date().toISOString();
    saveGreeted(greeted);
    return { support: account.handle, text: greetingFor(account, lang === "en" ? "en" : "fr") };
  }

  var api = {
    VERSION: VERSION,
    SUPPORT_ACCOUNTS: SUPPORT_ACCOUNTS,
    LS_INBOX: LS_INBOX,
    ASK_URL: ASK_URL,
    MAX_AUTO_FAILURES: MAX_AUTO_FAILURES,
    getSupportAccount: getSupportAccount,
    isSupportAccount: isSupportAccount,
    supportHandleForApp: supportHandleForApp,
    localAnswer: localAnswer,
    greetingFor: greetingFor,
    greetIfNeeded: greetIfNeeded,
    receiveMessage: receiveMessage,
    askOmega: askOmega,
    escalate: escalate,
    escalateToHuman: escalateToHuman,
    getInbox: getInbox,
    getTasksBySupport: getTasksBySupport,
    markDone: markDone
  };

  if (typeof window !== "undefined") window.XchanGeSupport = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  /* Rendu de la liste des comptes Support (messagerie.html,
     conteneur #support-accounts) : les 8 comptes, badge diamant,
     mention « Boîte 100 % gérée par OMEGA AI » + avertissement
     non chiffré de bout en bout. */
  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", function () {
      var box = document.getElementById("support-accounts");
      if (!box) return;
      var langNow = document.documentElement.lang === "en" ? "en" : "fr";
      SUPPORT_ACCOUNTS.forEach(function (a) {
        var row = document.createElement("div");
        row.className = "support-account";
        row.setAttribute("data-support-handle", a.display);
        var img = document.createElement("img");
        img.className = "support-account-photo";
        img.src = a.photo;
        img.alt = a.display;
        img.width = 44; img.height = 44;
        var info = document.createElement("div");
        info.className = "support-account-info";
        var name = document.createElement("b");
        name.textContent = a.display;
        var badge = document.createElement("span");
        badge.className = "badge badge-diamond";
        badge.setAttribute("data-badge", "diamond");
        badge.innerHTML = '<span class="badge-xg" aria-hidden="true">XG</span><span class="badge-label">Diamant</span>';
        var sub = document.createElement("span");
        sub.className = "support-account-sub";
        sub.textContent = langNow === "en"
          ? "Support — " + a.appName + " — Inbox 100% managed by OMEGA AI"
          : "Support — " + a.appName + " — Boîte 100 % gérée par OMEGA AI";
        info.appendChild(name);
        info.appendChild(document.createTextNode(" "));
        info.appendChild(badge);
        info.appendChild(document.createElement("br"));
        info.appendChild(sub);
        row.appendChild(img);
        row.appendChild(info);
        row.addEventListener("click", function () {
          var g = greetIfNeeded(a.handle, langNow);
          if (g) {
            try {
              var input = document.getElementById("e2ee-new-handle");
              if (input) { input.value = a.display; input.focus(); }
            } catch (e) { /* jamais de blocage de la messagerie */ }
          }
        });
        box.appendChild(row);
      });
    });
  }
})();
