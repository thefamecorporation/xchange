/* XchanGe — Section « En chiffres » (8 déc. 2026, Steve).
   Chiffres réels, comptés depuis les données LOCALES de ce navigateur
   (posts, stories, messages chiffrés, comptes par badge) — 0 quand il
   n'y a pas de données, jamais inventés. Local seulement : sans backend,
   chaque navigateur ne voit que ses propres données (Kit1 : routes
   /api/xchange/* pour les totaux globaux).
   - Utilisateurs en ligne : 1 si une session est active sur CET
     navigateur (verrou xchange-session-lock-v1, battement de coeur
     toutes les 60 s, frais < 5 min), sinon 0. Le total global des
     utilisateurs en ligne exige le serveur (présence, Kit1) — il
     n'est ni deviné ni affiché.
   - Pays : XchanGe ne collecte AUCUNE localisation (ni ville, ni
     pays, ni adresse IP) — aucun nombre de pays ne peut être compté.
     La carte affiche « Non mesuré » au lieu d'un 0 mensonger.
   - Identifiants bloqués : nombre réel de la liste locale
     (handles-reserves.js, BLOCKED_COUNT), carte masquée si la liste
     est absente.
   - Agrégation partagée : `aggregatePosts(posts, now, isMine)` et les
     aides (`helpers`) sont exposés pour « Mes statistiques »
     (xchange-statistiques.js, 8 déc. 2026) — même logique de comptage,
     filtrée sur le compte connecté, sans duplication.
   Aucun secret, aucun mot de passe, aucun PIN dans ce fichier. */
(function () {
  "use strict";

  var POSTS_KEY = "xchange-local-posts-v1";
  var STORIES_KEY = "xchange-local-stories-v1";
  var MSGS_KEY = "xchange-messages-e2ee-v1";
  var CONTACTS_KEY = "xchange-e2ee-contacts-v1";
  var FOLLOW_KEY = "xchange-following-v1";
  var MY_PROFILE_KEY = "xchange-my-profile-v1";
  var CREATOR_PROFILE_KEY = "xchange-creator-profile-v1";
  var LOCK_KEY = "xchange-session-lock-v1";
  var ONLINE_FRESH_MS = 5 * 60 * 1000; // battement de coeur toutes les 60 s
  var PER_DAY_DAYS = 7;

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

  /* Agrégation des publications (partagée avec « Mes statistiques » :
     xchange-statistiques.js réutilise cette fonction en filtrant sur le
     compte connecté, au lieu de dupliquer la logique). `isMine` :
     fonction de filtre facultative (null = toutes les publications).
     `repostsMade` = copies de republication (champ `repostOf`) ;
     `repostsReceived` = somme des compteurs `counts.repost`. */
  function aggregatePosts(posts, now, isMine) {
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

  function computeChiffres(storage, badges, handles, now) {
    now = now || new Date();

    /* --- Comptes par badge (listes réelles, dédupliquées) --- */
    var byBadge = { diamond: 0, gold: 0, silver: 0, blue: 0, green: 0, white: 0 };
    var seen = {};
    function add(handlesList, badge) {
      if (!Array.isArray(handlesList)) return 0;
      var n = 0;
      handlesList.forEach(function (a) {
        var h = norm(a && (a.handle || a.normalizedHandle || a));
        if (!h || seen[h]) return;
        seen[h] = badge;
        byBadge[badge]++;
        n++;
      });
      return n;
    }
    if (badges) {
      // Diamant : produits de Steve + comptes compagnies (même cercle).
      add(badges.STEVE_PRODUCTS || [], "diamond");
      add(badges.COMPANY_ACCOUNTS || [], "diamond");
      if (typeof badges.getWorldOrganizationAccounts === "function")
        add(badges.getWorldOrganizationAccounts(), "blue");
      if (typeof badges.getGovernmentAccounts === "function")
        add(badges.getGovernmentAccounts(), "blue");
      if (typeof badges.getHistoricalAccounts === "function")
        add(badges.getHistoricalAccounts(), "green");
      if (typeof badges.getVerifiedCelebrities === "function")
        add(badges.getVerifiedCelebrities(), "gold");
      if (typeof badges.getVerifiedUsers === "function")
        add(badges.getVerifiedUsers(), "silver");
      if (typeof badges.getStandardAccounts === "function")
        add(badges.getStandardAccounts(), "white");
    }
    // Profils locaux : mon profil + profil créateur (dédupliqués).
    [readObj(storage, MY_PROFILE_KEY), readObj(storage, CREATOR_PROFILE_KEY)].forEach(function (p) {
      if (!p) return;
      var h = norm(p.handle);
      if (!h || seen[h]) return;
      var b = "white";
      if (badges && typeof badges.getBadgeForHandle === "function") {
        var got = badges.getBadgeForHandle(h);
        if (got && byBadge.hasOwnProperty(got)) b = got;
      }
      seen[h] = b;
      byBadge[b]++;
    });
    var totalUsers = Object.keys(seen).length;

    /* --- Publications (toutes, via l'agrégation partagée) --- */
    var posts = readArray(storage, POSTS_KEY);
    var agg = aggregatePosts(posts, now, null);

    /* --- Stories, messagerie, abonnements --- */
    var stories = readArray(storage, STORIES_KEY);
    var messages = readArray(storage, MSGS_KEY);
    var contacts = readArray(storage, CONTACTS_KEY);
    var following = readArray(storage, FOLLOW_KEY);

    /* --- Utilisateurs en ligne (ce navigateur seulement) --- */
    var onlineNow = 0;
    var lock = readObj(storage, LOCK_KEY);
    if (lock && typeof lock.hb === "number" && (now.getTime() - lock.hb) < ONLINE_FRESH_MS) onlineNow = 1;

    /* --- Identifiants bloqués (liste locale, si présente) --- */
    var blockedCount = null;
    if (handles && typeof handles.BLOCKED_COUNT === "number") blockedCount = handles.BLOCKED_COUNT;

    return {
      totalUsers: totalUsers, byBadge: byBadge,
      postsTotal: agg.total, postsToday: agg.today, postsYesterday: agg.yesterday,
      perDay: agg.perDay, postsPerDayAvg7: agg.avg7,
      postsWithMedia: agg.withMedia, postsWithPhoto: agg.photo,
      postsWithVideo: agg.video, postsWithAudio: agg.audio,
      storiesTotal: stories.length,
      repostsTotal: agg.repostsReceived, reactions: agg.reactions, reactionsTotal: agg.reactionsTotal,
      viewsTotal: agg.views,
      messagesTotal: messages.length, contactsTotal: contacts.length,
      followingTotal: following.length,
      onlineNow: onlineNow, blockedCount: blockedCount,
      generatedAt: now.getTime()
    };
  }

  function setNum(doc, id, value) {
    var el = doc.getElementById(id);
    if (el) el.textContent = String(value);
  }
  function renderChiffres(doc, data, lang) {
    if (!doc || !data) return;
    setNum(doc, "chiffres-total", data.totalUsers);
    setNum(doc, "chiffres-online", data.onlineNow);
    setNum(doc, "chiffres-diamond", data.byBadge.diamond);
    setNum(doc, "chiffres-gold", data.byBadge.gold);
    setNum(doc, "chiffres-silver", data.byBadge.silver);
    setNum(doc, "chiffres-blue", data.byBadge.blue);
    setNum(doc, "chiffres-green", data.byBadge.green);
    setNum(doc, "chiffres-white", data.byBadge.white);
    setNum(doc, "chiffres-posts", data.postsTotal);
    setNum(doc, "chiffres-posts-today", data.postsToday);
    setNum(doc, "chiffres-posts-yesterday", data.postsYesterday);
    setNum(doc, "chiffres-posts-avg", data.postsPerDayAvg7);
    setNum(doc, "chiffres-posts-media", data.postsWithMedia);
    setNum(doc, "chiffres-posts-photo", data.postsWithPhoto);
    setNum(doc, "chiffres-posts-video", data.postsWithVideo);
    setNum(doc, "chiffres-posts-audio", data.postsWithAudio);
    setNum(doc, "chiffres-stories", data.storiesTotal);
    setNum(doc, "chiffres-reposts", data.repostsTotal);
    setNum(doc, "chiffres-reactions", data.reactionsTotal);
    setNum(doc, "chiffres-reactions-like", data.reactions.like);
    setNum(doc, "chiffres-reactions-dislike", data.reactions.dislike);
    setNum(doc, "chiffres-reactions-sad", data.reactions.sad);
    setNum(doc, "chiffres-reactions-angry", data.reactions.angry);
    setNum(doc, "chiffres-views", data.viewsTotal);
    setNum(doc, "chiffres-messages", data.messagesTotal);
    setNum(doc, "chiffres-contacts", data.contactsTotal);
    setNum(doc, "chiffres-following", data.followingTotal);
    var blockedEl = doc.getElementById("chiffres-blocked");
    if (blockedEl) {
      if (data.blockedCount === null || data.blockedCount === undefined) {
        var card = blockedEl.closest ? blockedEl.closest(".chiffre-card") : null;
        if (card && card.style) card.style.display = "none";
      } else blockedEl.textContent = String(data.blockedCount);
    }
    var perDayEl = doc.getElementById("chiffres-per-day");
    if (perDayEl) {
      var rows = "";
      data.perDay.forEach(function (row) {
        var d = new Date(row.key + "T12:00:00");
        rows += "<tr" + (row.isToday ? " class=\"chiffres-today\"" : "") + "><td>" +
          dayLabel(d, lang) + "</td><td>" + row.count + "</td></tr>";
      });
      perDayEl.innerHTML = rows;
    }
    var updatedEl = doc.getElementById("chiffres-updated");
    if (updatedEl) {
      try {
        updatedEl.textContent = new Date(data.generatedAt).toLocaleString(
          lang === "en" ? "en-CA" : "fr-CA");
      } catch (e) { updatedEl.textContent = ""; }
    }
  }

  function init() {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    if (!document.getElementById("chiffres-total")) return;
    var lang = (document.documentElement.lang || "fr").slice(0, 2) === "en" ? "en" : "fr";
    var data = computeChiffres(window.localStorage, window.XchanGeBadges || null,
      window.XchanGeHandles || null, new Date());
    renderChiffres(document, data, lang);
    /* 2e visite : les données ne vivent plus qu'en IndexedDB — on
       réaffiche quand le module a fini de charger la base. */
    try {
      if (typeof window !== "undefined" && window.XchanGeDB && !window.XchanGeDB.isReady()) {
        window.XchanGeDB.ready().then(function () { init(); });
      }
    } catch (e) {}
  }

  var api = { compute: computeChiffres, render: renderChiffres, init: init,
    aggregatePosts: aggregatePosts,
    helpers: { readArray: readArray, readObj: readObj, norm: norm,
      dayKey: dayKey, postDate: postDate, dayLabel: dayLabel } };
  if (typeof window !== "undefined") window.XchanGeChiffres = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init);
    } else init();
  }
})();
