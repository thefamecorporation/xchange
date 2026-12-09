/* XchanGe — « Mes statistiques » (8 déc. 2026, Steve).
   Statistiques personnelles de l'utilisateur CONNECTÉ seulement : ses
   posts (total, par jour, 7 derniers jours), ses vues totales, ses
   réactions reçues (J'aime / Je n'aime pas / Triste / Fâché), ses
   republications (reçues et faites), ses stories, ses messages
   (envoyés, reçus, notes à soi), ses publications avec média, ses
   contacts, ses abonnements. Chiffres réels, comptés depuis les
   données LOCALES de ce navigateur — 0 quand il n'y a pas de données,
   jamais inventés.
   - Confidentialité : sans session active, la page n'affiche RIEN —
     seulement une invitation à se connecter ; le lien « Statistiques »
     du Menu n'apparaît que quand une session est active
     (FamePin.isLoggedIn). La page ne montre jamais les statistiques
     d'un autre compte : tout est filtré sur le compte connecté.
   - Comptage réutilisé : `XchanGeChiffres.aggregatePosts` (même
     logique que « En chiffres », filtrée sur le compte connecté).
     Le repli local ci-dessous ne sert que si xchange-chiffres.js
     n'est pas chargé ; sur statistiques.html, il est chargé avant.
   - Abonnés : XchanGe ne connaît pas vos abonnés en local (aucune
     liste d'abonnés dans ce navigateur) — « Non mesuré », pas 0.
     Le total exige le serveur (Kit1 : /api/xchange/*).
   - Messages : enveloppes dédupliquées (from+to+ts) — l'envoi
     stocke 2 enveloppes (destinataire + copie pour soi) pour un seul
     message ; sans déduplication, les envoyés compteraient double.
   - Mon identifiant : « vous » pour les posts/stories créés ici,
     ou l'identifiant de mon profil (xchange-my-profile-v1), ou le
     préfixe de mon courriel de connexion.
   Aucun secret, aucun mot de passe, aucun PIN dans ce fichier. */
(function () {
  "use strict";

  var POSTS_KEY = "xchange-local-posts-v1";
  var STORIES_KEY = "xchange-local-stories-v1";
  var MSGS_KEY = "xchange-messages-e2ee-v1";
  var CONTACTS_KEY = "xchange-e2ee-contacts-v1";
  var FOLLOW_KEY = "xchange-following-v1";
  var MY_PROFILE_KEY = "xchange-my-profile-v1";
  var REGISTERED_KEY = "xchange-account-registered-at-v1";
  var SELF_HANDLE = "__self__";
  var PER_DAY_DAYS = 7;

  /* ---- aides (les mêmes que xchange-chiffres.js) ---- */
  function readArray(storage, key) {
    /* Stockage IndexedDB (8 déc. 2026, Steve : xchange-indexeddb.js) :
       les posts, stories et messages se lisent dans le cache du module
       quand il est chargé — les chiffres restent exacts après la
       migration, même si le miroir localStorage a été abandonné. */
    try {
      if (typeof window !== "undefined" && window.XchanGeDB) {
        var cached = window.XchanGeDB.readArray(key);
        if (cached) return cached;
      }
    } catch (e) {}
    try {
      var raw = storage.getItem(key);
      if (!raw) return [];
      var v = JSON.parse(raw);
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function readObj(storage, key) {
    try {
      var raw = storage.getItem(key);
      if (!raw) return null;
      var v = JSON.parse(raw);
      return (v && typeof v === "object") ? v : null;
    } catch (e) { return null; }
  }
  function norm(h) {
    return String(h == null ? "" : h).replace(/^@/, "").trim().toLowerCase();
  }
  function dayKey(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" + m : m) + "-" + (day < 10 ? "0" + day : day);
  }
  function postDate(post) {
    if (!post || typeof post !== "object") return null;
    if (typeof post.createdAt === "number" && post.createdAt > 0) {
      var d = new Date(post.createdAt);
      if (!isNaN(d.getTime())) return d;
    }
    if (typeof post.date === "string") {
      var t = Date.parse(post.date);
      if (!isNaN(t)) return new Date(t);
    }
    return null;
  }
  function dayLabel(d, lang) {
    try {
      return d.toLocaleDateString(lang === "en" ? "en-CA" : "fr-CA",
        { weekday: "short", day: "numeric", month: "short" });
    } catch (e) { return dayKey(d); }
  }

  /* ---- agrégation des posts : partagée, repli local sinon ---- */
  function aggregatePostsLocal(posts, now, isMine) {
    now = now || new Date();
    var todayKey = dayKey(now);
    var y = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    var yesterdayKey = dayKey(y);
    var perDayMap = {};
    var out = { total: 0, today: 0, yesterday: 0, perDay: [], avg7: 0,
      withMedia: 0, photo: 0, video: 0, audio: 0,
      views: 0, repostsReceived: 0, repostsMade: 0,
      reactions: { like: 0, dislike: 0, sad: 0, angry: 0 }, reactionsTotal: 0 };
    (Array.isArray(posts) ? posts : []).forEach(function (p) {
      if (isMine && !isMine(p)) return;
      out.total++;
      if (!p || typeof p !== "object") return;
      var d = postDate(p);
      if (d) {
        var k = dayKey(d);
        perDayMap[k] = (perDayMap[k] || 0) + 1;
        if (k === todayKey) out.today++;
        if (k === yesterdayKey) out.yesterday++;
      }
      if (p.repostOf) out.repostsMade++;
      var media = Array.isArray(p.media) ? p.media : [];
      if (media.length) {
        out.withMedia++;
        media.forEach(function (m) {
          if (m && m.type === "video") out.video++;
          else if (m && m.type === "audio") out.audio++;
          else out.photo++;
        });
      }
      var c = (p.counts && typeof p.counts === "object") ? p.counts : {};
      if (typeof c.views === "number" && c.views > 0) out.views += c.views;
      if (typeof c.repost === "number" && c.repost > 0) out.repostsReceived += c.repost;
      ["like", "dislike", "sad", "angry"].forEach(function (k) {
        if (typeof c[k] === "number" && c[k] > 0) out.reactions[k] += c[k];
      });
    });
    out.reactionsTotal = out.reactions.like + out.reactions.dislike +
      out.reactions.sad + out.reactions.angry;
    var last7Total = 0;
    for (var i = 0; i < PER_DAY_DAYS; i++) {
      var dd = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      var kk = dayKey(dd);
      var n = perDayMap[kk] || 0;
      last7Total += n;
      out.perDay.push({ key: kk, count: n, isToday: i === 0 });
    }
    out.avg7 = Math.round((last7Total / PER_DAY_DAYS) * 10) / 10;
    return out;
  }
  var sharedAggregate = null;
  try {
    var s = (typeof window !== "undefined") ? window.XchanGeChiffres : null;
    if (s && typeof s.aggregatePosts === "function") sharedAggregate = s.aggregatePosts;
  } catch (e) { sharedAggregate = null; }
  var aggregatePosts = sharedAggregate || aggregatePostsLocal;

  /* ---- session : qui est connecté ? ---- */
  function resolveSession(win) {
    var pin = null;
    try { pin = (win && win.FamePin) || null; } catch (e) {}
    var loggedIn = false, email = "";
    try { if (pin && typeof pin.isLoggedIn === "function") loggedIn = !!pin.isLoggedIn(); } catch (e) {}
    try { if (pin && typeof pin.getEmail === "function") email = pin.getEmail() || ""; } catch (e) {}
    return { loggedIn: loggedIn, email: email, handle: "" };
  }

  var BADGE_LABELS = {
    diamond: ["Diamant", "Diamond"], gold: ["Or", "Gold"],
    silver: ["Argent", "Silver"], blue: ["Bleu", "Blue"],
    green: ["Vert", "Green"], white: ["Standard", "Standard"]
  };

  /* ---- calcul : null sans session (rien à afficher) ---- */
  function computeStats(storage, session, now, badges) {
    if (!session || !session.loggedIn) return null;
    now = now || new Date();
    var profile = readObj(storage, MY_PROFILE_KEY);
    var profileHandle = norm(profile && profile.handle);
    var emailHandle = norm(session.email ? String(session.email).split("@")[0] : "");
    var sessionHandle = norm(session.handle);
    var myHandles = {};
    ["vous", profileHandle, emailHandle, sessionHandle].forEach(function (h) {
      if (h) myHandles[h] = true;
    });
    function isMineHandle(h) { return !!myHandles[norm(h)]; }
    function isMinePost(p) {
      return !!p && typeof p === "object" && !!p.authorHandle && isMineHandle(p.authorHandle);
    }

    /* Mes publications (agrégation partagée, filtrée sur mon compte). */
    var posts = readArray(storage, POSTS_KEY);
    var agg = aggregatePosts(posts, now, isMinePost);

    /* Mes stories. */
    var stories = readArray(storage, STORIES_KEY).filter(function (st) {
      return !!st && typeof st === "object" && !!st.authorHandle && isMineHandle(st.authorHandle);
    });

    /* Mes messages : identifiant de messagerie = préfixe du courriel
       (comme xchange-messagerie.js : myHandle), repli "@moi". */
    var myMsgNorm = emailHandle || "moi";
    var envelopes = readArray(storage, MSGS_KEY);
    var seenMsg = {};
    var sent = 0, received = 0, selfNotes = 0;
    envelopes.forEach(function (env) {
      if (!env || typeof env !== "object") return;
      var from = norm(env.from), to = norm(env.to);
      var ts = (typeof env.ts === "number") ? env.ts : 0;
      var key = from + "|" + to + "|" + ts;
      if (seenMsg[key]) return; /* copie pour soi : même message, 2 enveloppes */
      seenMsg[key] = true;
      if (to === norm(SELF_HANDLE) && from === myMsgNorm) { selfNotes++; return; }
      if (from === myMsgNorm && to !== myMsgNorm) sent++;
      else if (to === myMsgNorm && from !== myMsgNorm) received++;
    });

    /* Mes contacts (sans « Mes notes chiffrées », qui n'est pas un contact). */
    var contacts = readArray(storage, CONTACTS_KEY).filter(function (c) {
      var h = "";
      if (typeof c === "string") h = norm(c);
      else if (c && typeof c === "object") h = norm(c.handle || c.normalizedHandle || "");
      return h !== "" && h !== norm(SELF_HANDLE);
    });
    var following = readArray(storage, FOLLOW_KEY);

    /* Membre depuis (date d'inscription enregistrée par le gate). */
    var memberSince = null;
    try {
      var raw = storage.getItem(REGISTERED_KEY);
      var n = (raw == null) ? NaN : Number(raw);
      if (!isNaN(n) && n > 0) memberSince = n;
    } catch (e) {}

    /* Mon badge (si le module des badges est chargé). */
    var badge = null;
    var badgeHandle = profileHandle || sessionHandle || emailHandle;
    if (badges && typeof badges.getBadgeForHandle === "function" && badgeHandle) {
      try { var b = badges.getBadgeForHandle(badgeHandle); if (b) badge = b; } catch (e) {}
    }

    return {
      handle: badgeHandle, email: session.email || "",
      badge: badge, memberSince: memberSince,
      postsTotal: agg.total, postsToday: agg.today, postsYesterday: agg.yesterday,
      perDay: agg.perDay, postsPerDayAvg7: agg.avg7,
      postsWithMedia: agg.withMedia, postsWithPhoto: agg.photo,
      postsWithVideo: agg.video, postsWithAudio: agg.audio,
      viewsTotal: agg.views,
      repostsReceived: agg.repostsReceived, repostsMade: agg.repostsMade,
      reactions: agg.reactions, reactionsTotal: agg.reactionsTotal,
      storiesTotal: stories.length,
      messagesSent: sent, messagesReceived: received, messagesSelf: selfNotes,
      messagesTotal: sent + received + selfNotes,
      contactsTotal: contacts.length,
      followingTotal: following.length,
      followersTotal: null, /* non mesuré : aucune liste d'abonnés en local */
      generatedAt: now.getTime()
    };
  }

  /* ---- rendu ---- */
  function setNum(doc, id, value) {
    var el = doc.getElementById(id);
    if (el) el.textContent = String(value);
  }
  function setText(doc, id, value) {
    var el = doc.getElementById(id);
    if (el) el.textContent = String(value);
  }
  function renderStats(doc, data, lang) {
    if (!doc || !data) return;
    setNum(doc, "stats-posts", data.postsTotal);
    setNum(doc, "stats-posts-today", data.postsToday);
    setNum(doc, "stats-posts-yesterday", data.postsYesterday);
    setNum(doc, "stats-posts-avg", data.postsPerDayAvg7);
    setNum(doc, "stats-views", data.viewsTotal);
    setNum(doc, "stats-reactions", data.reactionsTotal);
    setNum(doc, "stats-reactions-like", data.reactions.like);
    setNum(doc, "stats-reactions-dislike", data.reactions.dislike);
    setNum(doc, "stats-reactions-sad", data.reactions.sad);
    setNum(doc, "stats-reactions-angry", data.reactions.angry);
    setNum(doc, "stats-reposts-received", data.repostsReceived);
    setNum(doc, "stats-reposts-made", data.repostsMade);
    setNum(doc, "stats-posts-media", data.postsWithMedia);
    setNum(doc, "stats-posts-photo", data.postsWithPhoto);
    setNum(doc, "stats-posts-video", data.postsWithVideo);
    setNum(doc, "stats-posts-audio", data.postsWithAudio);
    setNum(doc, "stats-stories", data.storiesTotal);
    setNum(doc, "stats-messages", data.messagesTotal);
    setNum(doc, "stats-messages-sent", data.messagesSent);
    setNum(doc, "stats-messages-received", data.messagesReceived);
    setNum(doc, "stats-messages-self", data.messagesSelf);
    setNum(doc, "stats-contacts", data.contactsTotal);
    setNum(doc, "stats-following", data.followingTotal);
    setText(doc, "stats-followers", "—");
    var accountEl = doc.getElementById("stats-account");
    if (accountEl) {
      var parts = [];
      if (data.handle) parts.push("@" + data.handle);
      if (data.badge && BADGE_LABELS[data.badge]) {
        var bl = BADGE_LABELS[data.badge][lang === "en" ? 1 : 0];
        parts.push((lang === "en" ? "Badge " : "Badge ") + bl);
      }
      if (data.memberSince) {
        try {
          var d = new Date(data.memberSince).toLocaleDateString(
            lang === "en" ? "en-CA" : "fr-CA",
            { day: "numeric", month: "long", year: "numeric" });
          parts.push((lang === "en" ? "Member since " : "Membre depuis le ") + d);
        } catch (e) {}
      }
      accountEl.textContent = parts.join(" · ");
      if (!parts.length && accountEl.style) accountEl.style.display = "none";
    }
    var perDayEl = doc.getElementById("stats-per-day");
    if (perDayEl) {
      var rows = "";
      data.perDay.forEach(function (row) {
        var d = new Date(row.key + "T12:00:00");
        rows += "<tr" + (row.isToday ? " class=\"chiffres-today\"" : "") + "><td>" +
          dayLabel(d, lang) + "</td><td>" + row.count + "</td></tr>";
      });
      perDayEl.innerHTML = rows;
    }
    var updatedEl = doc.getElementById("stats-updated");
    if (updatedEl) {
      try {
        updatedEl.textContent = new Date(data.generatedAt).toLocaleString(
          lang === "en" ? "en-CA" : "fr-CA");
      } catch (e) { updatedEl.textContent = ""; }
    }
  }

  /* ---- lien du Menu : visible seulement avec une session active ---- */
  function updateMenuLinks(doc, loggedIn) {
    if (!doc || !doc.querySelectorAll) return 0;
    var links = doc.querySelectorAll("[data-statistiques-link]");
    var n = 0;
    for (var i = 0; i < links.length; i++) {
      var el = links[i];
      if (!el) continue;
      n++;
      if (loggedIn) {
        if (el.removeAttribute) el.removeAttribute("hidden");
        el.hidden = false;
      } else {
        if (el.setAttribute) el.setAttribute("hidden", "");
        el.hidden = true;
      }
    }
    return n;
  }

  function docLang(doc) {
    try {
      return ((doc.documentElement && doc.documentElement.lang) || "fr").slice(0, 2) === "en" ? "en" : "fr";
    } catch (e) { return "fr"; }
  }

  /* Ligne « Stockage local » (8 déc. 2026, Steve : IndexedDB) :
     capacité utilisée dans ce navigateur — IndexedDB lève le plafond
     localStorage de 5 Mo. Remplie quand l'élément existe. */
  function renderStorageLine() {
    if (typeof document === "undefined") return;
    var el = document.getElementById("stats-stockage");
    if (!el) return;
    try {
      if (typeof window !== "undefined" && window.XchanGeDB) {
        var u = window.XchanGeDB.usageSync();
        var lang = docLang(document);
        var used = window.XchanGeDB.formatBytes(u.usageBytes);
        var backend = u.backend === "indexeddb" ? "IndexedDB"
          : (u.backend === "localstorage" ? "localStorage" : "mémoire");
        var quota = u.quotaBytes
          ? (lang === "en" ? " of " : " sur ") + window.XchanGeDB.formatBytes(u.quotaBytes)
          : (lang === "en" ? " (localStorage cap: 5 MB)" : " (plafond localStorage : 5 Mo)");
        el.textContent = (lang === "en" ? "Local storage: " : "Stockage local : ") +
          backend + " — " + used + quota + " — " +
          u.counts.posts + (lang === "en" ? " posts, " : " posts, ") +
          u.counts.messages + (lang === "en" ? " messages, " : " messages, ") +
          u.counts.stories + (lang === "en" ? " stories" : " stories");
        return;
      }
    } catch (e) {}
    el.textContent = "";
  }

  function refresh() {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    var session = resolveSession(window);
    updateMenuLinks(document, session.loggedIn);
    if (!document.getElementById("stats-posts")) return; /* pas la page Statistiques */
    var data = computeStats(window.localStorage, session, new Date(),
      window.XchanGeBadges || null);
    var section = document.getElementById("statistiques");
    var prompt = document.getElementById("statistiques-connexion");
    if (data) {
      if (section) section.hidden = false;
      if (prompt) prompt.hidden = true;
      renderStats(document, data, docLang(document));
      renderStorageLine();
    } else {
      if (section) section.hidden = true;
      if (prompt) prompt.hidden = false;
    }
    /* 2e visite : les données ne vivent plus qu'en IndexedDB — on
       réaffiche quand le module a fini de charger la base. */
    try {
      if (typeof window !== "undefined" && window.XchanGeDB && !window.XchanGeDB.isReady()) {
        window.XchanGeDB.ready().then(function () { refresh(); });
      }
    } catch (e) {}
  }

  function init() {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    refresh();
    if (document.addEventListener) {
      /* Connexion / déconnexion sans rechargement : on réaffiche. */
      document.addEventListener("fame-pin:login", refresh);
      document.addEventListener("fame-pin:logout", refresh);
    }
  }

  var api = { compute: computeStats, render: renderStats,
    resolveSession: resolveSession, updateMenuLinks: updateMenuLinks,
    refresh: refresh, init: init, aggregatePosts: aggregatePosts };
  if (typeof window !== "undefined") window.XchanGeStatistiques = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init);
    } else init();
  }
})();
