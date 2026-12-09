/* ==========================================================================
   XchanGe — Stockage local IndexedDB v1.0.0 (8 déc. 2026, Steve)
   Le fil, les posts et les messages étaient stockés en localStorage,
   limite ~5 Mo par navigateur : le fil « infini » bloquait dès que les
   posts et leurs médias dépassaient le quota (une seule vidéo de 8 Mo
   dépassait déjà le quota). Ce module passe le stockage local à
   IndexedDB, beaucoup plus grand, gratuitement, côté client — en
   attendant le backend R2 de Kit1 (les routes /api/xchange/* des posts
   restent en 404 ; rien n'est simulé, aucun faux succès).
   - Bases/stores : posts, profils, messages, stories, médias
     (métadonnées), meta (drapeaux de migration, compteurs).
   - Migration automatique depuis localStorage, sans perte : au premier
     chargement, les 5 clés locales sont copiées en IndexedDB. Les clés
     localStorage sont GARDÉES comme miroirs (mises à jour à chaque
     écriture) tant qu'elles tiennent dans le quota : tous les lecteurs
     directs existants (publicités, âges, coffre chiffré) continuent de
     fonctionner sans modification. Quand un miroir déborde du quota
     localStorage, il est abandonné silencieusement — les données
     restent en IndexedDB et dans le cache mémoire, rien n'est perdu.
   - Repli localStorage : si IndexedDB est indisponible (navigateur
     ancien, mode privé, ouverture refusée), le module fonctionne
     exactement comme avant, sur localStorage seul.
   - Caches synchrones en mémoire : les lecteurs existants (fil,
     publication, statistiques) restent synchrones — ils lisent le
     cache, qui est amorcé depuis localStorage au chargement du script
     puis complété depuis IndexedDB dès qu'il est prêt.
   - Quotas et purge : plafonds par store (posts 5 000, messages
     10 000, stories 1 000, médias 500) ; au-delà, les plus anciens
     (createdAt) sont purgés en premier. usage() expose le quota du
     navigateur (navigator.storage.estimate) quand il existe.
   - Messages : les enveloppes chiffrées E2EE sont stockées TELLES
     QUELLES, opaques, jamais déchiffrées ici — les règles de
     chiffrement et de blocage ne changent pas. Seuls l'identifiant et
     le fil (thread) servent d'index.
   - Coffre chiffré (fame-compiled-data-e2ee.js) : le scellage agit
     sur le miroir localStorage comme avant. Pour sceller aussi la
     copie IndexedDB, envoyer l'évènement
     document « xchange-vault-sealed » avec { key } (clé localStorage
     scellée) — le module efface alors le store correspondant — ou
     appeler XchanGeDB.clearStore(store).
   - Aucun secret, aucun mot de passe, aucun PIN dans ce fichier.
   ========================================================================== */
(function () {
  "use strict";

  var VERSION = "1.0.0";
  var DB_NAME = "xchange-db-v1";
  var DB_VERSION = 1;
  var LS_LIMIT_BYTES = 5 * 1024 * 1024; /* plafond localStorage (~5 Mo) */
  var LIMITS = { posts: 5000, messages: 10000, stories: 1000, media: 500 };
  var STORES = ["posts", "profiles", "messages", "stories", "media", "meta"];
  /* Clés localStorage migrées (les petites clés — filtre d'âge,
     inscription, identité E2EE, contacts, clés publiques, file
     d'envoi — restent en localStorage, inchangées). */
  var LS_KEYS = {
    posts: "xchange-local-posts-v1",
    stories: "xchange-local-stories-v1",
    messages: "xchange-messages-e2ee-v1",
    profileMine: "xchange-my-profile-v1",
    profileCreator: "xchange-creator-profile-v1"
  };
  var MIGRATED_FLAG = "migrated-v1";
  /* Correspondance clé localStorage -> store IndexedDB. */
  var KEY_TO_STORE = {};
  KEY_TO_STORE[LS_KEYS.posts] = "posts";
  KEY_TO_STORE[LS_KEYS.stories] = "stories";
  KEY_TO_STORE[LS_KEYS.messages] = "messages";
  KEY_TO_STORE[LS_KEYS.profileMine] = "profiles";
  KEY_TO_STORE[LS_KEYS.profileCreator] = "profiles";

  var root = (typeof window !== "undefined") ? window :
    (typeof globalThis !== "undefined" ? globalThis : this);

  /* ---------- accès localStorage (tolérant) ---------- */
  function ls() {
    try {
      if (typeof root.localStorage !== "undefined" && root.localStorage) return root.localStorage;
    } catch (e) {}
    try {
      if (typeof localStorage !== "undefined" && localStorage) return localStorage;
    } catch (e) {}
    return null;
  }
  function lsGet(key) {
    var s = ls();
    try { return s ? s.getItem(key) : null; } catch (e) { return null; }
  }
  function lsSet(key, value) {
    var s = ls();
    try { if (s) { s.setItem(key, value); return true; } } catch (e) { return false; }
    return false;
  }
  function lsDel(key) {
    var s = ls();
    try { if (s) s.removeItem(key); } catch (e) {}
  }
  function byteLen(s) {
    if (s == null) return 0;
    var str = String(s);
    try {
      if (typeof Blob !== "undefined") return new Blob([str]).size;
    } catch (e) {}
    try {
      if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(str).length;
    } catch (e) {}
    return str.length;
  }
  function parseArray(raw) {
    try {
      var v = JSON.parse(raw || "[]");
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function parseObj(raw) {
    try {
      var v = JSON.parse(raw || "null");
      return (v && typeof v === "object" && !Array.isArray(v)) ? v : null;
    } catch (e) { return null; }
  }
  function formatBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + " o";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " Ko";
    if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " Mo";
    return (n / (1024 * 1024 * 1024)).toFixed(2) + " Go";
  }
  var __idSeq = 0;
  function newId(prefix) {
    __idSeq += 1;
    return (prefix || "x") + Date.now().toString(36) + __idSeq.toString(36) +
      Math.floor(Math.random() * 1296).toString(36);
  }
  function ensureId(rec, prefix) {
    if (!rec || typeof rec !== "object") return null;
    if (!rec.id) rec.id = newId(prefix);
    return rec;
  }
  function clone(v) {
    try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; }
  }

  /* ---------- caches synchrones (source de vérité en mémoire) ---------- */
  var cache = { posts: [], stories: [], messages: [], profiles: {} };
  var mirrorDropped = {}; /* clé LS abandonnée (quota dépassé) */
  var knownIds = { posts: {}, stories: {}, messages: {}, profiles: {}, media: {} };
  var migration = { done: false, backend: "pending", counts: {}, failed: [] };

  function seedCacheFromLS() {
    cache.posts = parseArray(lsGet(LS_KEYS.posts));
    cache.stories = parseArray(lsGet(LS_KEYS.stories));
    cache.messages = parseArray(lsGet(LS_KEYS.messages));
    var mine = parseObj(lsGet(LS_KEYS.profileMine));
    var creator = parseObj(lsGet(LS_KEYS.profileCreator));
    cache.profiles = {};
    if (mine) cache.profiles.mine = mine;
    if (creator) cache.profiles.creator = creator;
    cache.posts.forEach(function (p) { if (p && p.id) knownIds.posts[p.id] = true; });
    cache.stories.forEach(function (s) { if (s && s.id) knownIds.stories[s.id] = true; });
    cache.messages.forEach(function (m, i) {
      ensureId(m, "m");
      if (m && m.id) knownIds.messages[m.id] = true;
    });
    cache.posts.forEach(function (p) { if (p && !p.id) p.id = newId("p"); });
    cache.stories.forEach(function (s) { if (s && !s.id) s.id = newId("s"); });
  }
  seedCacheFromLS();

  /* ---------- IndexedDB : ouverture et helpers ---------- */
  var db = null;
  var backend = "pending"; /* indexeddb | localstorage | memory */
  var _readyResolve = null;
  var _readyPromise = null;
  if (typeof Promise !== "undefined") {
    _readyPromise = new Promise(function (res) { _readyResolve = res; });
  }
  function idb() {
    try {
      if (typeof root.indexedDB !== "undefined" && root.indexedDB) return root.indexedDB;
    } catch (e) {}
    try {
      if (typeof indexedDB !== "undefined" && indexedDB) return indexedDB;
    } catch (e) {}
    return null;
  }
  function reqAsPromise(req) {
    return new Promise(function (resolve, reject) {
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error("IndexedDB error")); };
    });
  }
  function txDone(tx) {
    return new Promise(function (resolve, reject) {
      tx.oncomplete = function () { resolve(true); };
      tx.onerror = function () { reject(tx.error || new Error("IndexedDB tx error")); };
      tx.onabort = function () { reject(tx.error || new Error("IndexedDB tx aborted")); };
    });
  }
  function openDb() {
    var factory = idb();
    if (!factory) return Promise.reject(new Error("indexedDB indisponible"));
    return new Promise(function (resolve, reject) {
      var req;
      try { req = factory.open(DB_NAME, DB_VERSION); }
      catch (e) { reject(e); return; }
      req.onupgradeneeded = function () {
        var d = req.result;
        var posts, messages, stories, media, profiles, meta;
        if (!d.objectStoreNames.contains("posts")) {
          posts = d.createObjectStore("posts", { keyPath: "id" });
        } else posts = req.transaction.objectStore("posts");
        if (posts.indexNames && !posts.indexNames.contains("createdAt")) {
          try { posts.createIndex("createdAt", "createdAt", { unique: false }); } catch (e) {}
        }
        if (!d.objectStoreNames.contains("profiles")) {
          d.createObjectStore("profiles", { keyPath: "id" });
        }
        if (!d.objectStoreNames.contains("messages")) {
          messages = d.createObjectStore("messages", { keyPath: "id" });
        } else messages = req.transaction.objectStore("messages");
        if (messages.indexNames) {
          if (!messages.indexNames.contains("thread")) {
            try { messages.createIndex("thread", "thread", { unique: false }); } catch (e) {}
          }
          if (!messages.indexNames.contains("createdAt")) {
            try { messages.createIndex("createdAt", "createdAt", { unique: false }); } catch (e) {}
          }
        }
        if (!d.objectStoreNames.contains("stories")) {
          stories = d.createObjectStore("stories", { keyPath: "id" });
        } else stories = req.transaction.objectStore("stories");
        if (stories.indexNames && !stories.indexNames.contains("createdAt")) {
          try { stories.createIndex("createdAt", "createdAt", { unique: false }); } catch (e) {}
        }
        if (!d.objectStoreNames.contains("media")) {
          media = d.createObjectStore("media", { keyPath: "id" });
        } else media = req.transaction.objectStore("media");
        if (media.indexNames && !media.indexNames.contains("postId")) {
          try { media.createIndex("postId", "postId", { unique: false }); } catch (e) {}
        }
        if (!d.objectStoreNames.contains("meta")) {
          d.createObjectStore("meta", { keyPath: "key" });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error("open IndexedDB")); };
      req.onblocked = function () { reject(new Error("IndexedDB bloqué")); };
    });
  }
  function storeTx(storeName, mode) {
    var tx = db.transaction([storeName], mode || "readonly");
    return { tx: tx, store: tx.objectStore(storeName) };
  }
  function getAll(storeName) {
    var t = storeTx(storeName, "readonly");
    var req = t.store.getAll ? t.store.getAll() : null;
    if (req) return reqAsPromise(req);
    /* Repli curseur (getAll absent). */
    return new Promise(function (resolve, reject) {
      var out = [];
      var cur = t.store.openCursor();
      cur.onsuccess = function () {
        var c = cur.result;
        if (!c) { resolve(out); return; }
        out.push(c.value);
        c.continue();
      };
      cur.onerror = function () { reject(cur.error || new Error("cursor")); };
    });
  }
  function getOne(storeName, key) {
    var t = storeTx(storeName, "readonly");
    return reqAsPromise(t.store.get(key));
  }
  /* Remplace le contenu d'un store par les enregistrements donnés
     (upserts + suppression des ids disparus), en une transaction. */
  function replaceAll(storeName, records) {
    var t = storeTx(storeName, "readwrite");
    var store = t.store;
    var seen = {};
    records.forEach(function (r) {
      if (!r || r.id == null) return;
      seen[String(r.id)] = true;
      try { store.put(clone(r)); } catch (e) {}
    });
    Object.keys(knownIds[storeName] || {}).forEach(function (id) {
      if (!seen[id]) { try { store.delete(id); } catch (e) {} }
    });
    knownIds[storeName] = seen;
    return txDone(t.tx);
  }
  function putOne(storeName, record) {
    var t = storeTx(storeName, "readwrite");
    try { t.store.put(clone(record)); } catch (e) { return Promise.reject(e); }
    if (record && record.id != null) knownIds[storeName][String(record.id)] = true;
    return txDone(t.tx);
  }
  function deleteOne(storeName, id) {
    var t = storeTx(storeName, "readwrite");
    try { t.store.delete(id); } catch (e) { return Promise.reject(e); }
    delete knownIds[storeName][String(id)];
    return txDone(t.tx);
  }
  function countStore(storeName) {
    var t = storeTx(storeName, "readonly");
    if (t.store.count) return reqAsPromise(t.store.count());
    return getAll(storeName).then(function (all) { return all.length; });
  }
  /* Purge les plus anciens (createdAt croissant) jusqu'à targetCount. */
  function purgeOldest(storeName, targetCount) {
    if (backend !== "indexeddb" || !db) return Promise.resolve({ purged: 0 });
    var t = storeTx(storeName, "readwrite");
    var store = t.store;
    var idx = null;
    try { idx = store.index("createdAt"); } catch (e) { idx = null; }
    return countStore(storeName).then(function (n) {
      var excess = n - targetCount;
      if (excess <= 0) return { purged: 0 };
      return new Promise(function (resolve, reject) {
        var purged = 0;
        var source = idx || store;
        var curReq = source.openCursor(null, "next");
        curReq.onsuccess = function () {
          var c = curReq.result;
          if (!c || purged >= excess) { resolve({ purged: purged }); return; }
          var key = c.primaryKey != null ? c.primaryKey : c.key;
          var val = c.value;
          try { store.delete(key); } catch (e) {}
          if (val && val.id != null) delete knownIds[storeName][String(val.id)];
          /* Retirer aussi du cache mémoire. */
          if (storeName === "posts" || storeName === "stories" || storeName === "messages") {
            var arr = cache[storeName];
            for (var i = arr.length - 1; i >= 0; i--) {
              if (arr[i] && String(arr[i].id) === String(key)) arr.splice(i, 1);
            }
          }
          purged++;
          c.continue();
        };
        curReq.onerror = function () { reject(curReq.error || new Error("purge cursor")); };
      });
    }).catch(function () { return { purged: 0 }; });
  }
  function enforceLimits() {
    if (backend !== "indexeddb" || !db) return Promise.resolve();
    var jobs = [];
    Object.keys(LIMITS).forEach(function (storeName) {
      if (storeName === "media") return; /* pas de createdAt fiable partout */
      jobs.push(purgeOldest(storeName, LIMITS[storeName]));
    });
    return Promise.all(jobs).then(function () { return true; }).catch(function () { return false; });
  }

  /* ---------- migration localStorage -> IndexedDB ---------- */
  function migrateOne(key, storeName, records) {
    if (!records || !records.length) { migration.counts[key] = 0; return Promise.resolve(); }
    var t = storeTx(storeName, "readwrite");
    var store = t.store;
    records.forEach(function (r) {
      try { store.put(clone(r)); } catch (e) {}
      if (r && r.id != null) knownIds[storeName][String(r.id)] = true;
    });
    return txDone(t.tx).then(function () {
      migration.counts[key] = records.length;
    }).catch(function (e) {
      migration.failed.push(key + ": " + (e && e.message ? e.message : e));
    });
  }
  function migrate() {
    var jobs = [];
    jobs.push(migrateOne(LS_KEYS.posts, "posts", cache.posts));
    jobs.push(migrateOne(LS_KEYS.stories, "stories", cache.stories));
    jobs.push(migrateOne(LS_KEYS.messages, "messages", cache.messages));
    var profiles = [];
    if (cache.profiles.mine) {
      var m = clone(cache.profiles.mine); m.id = "mine"; profiles.push(m);
    }
    if (cache.profiles.creator) {
      var c = clone(cache.profiles.creator); c.id = "creator"; profiles.push(c);
    }
    jobs.push(migrateOne(LS_KEYS.profileMine, "profiles", profiles));
    return Promise.all(jobs).then(function () {
      migration.done = true;
      var t = storeTx("meta", "readwrite");
      try {
        t.store.put({ key: MIGRATED_FLAG, value: {
          at: new Date().toISOString(), counts: clone(migration.counts),
          failed: clone(migration.failed)
        } });
      } catch (e) {}
      return txDone(t.tx).catch(function () { return false; });
    });
  }
  /* Charge depuis IndexedDB quand le miroir localStorage est vide
     (2e visite : les données ne vivent plus qu'en IndexedDB). */
  function loadFromDb() {
    return Promise.all([
      getAll("posts").catch(function () { return []; }),
      getAll("stories").catch(function () { return []; }),
      getAll("messages").catch(function () { return []; }),
      getAll("profiles").catch(function () { return []; })
    ]).then(function (parts) {
      if (!lsGet(LS_KEYS.posts) && parts[0].length) {
        cache.posts = parts[0];
        cache.posts.forEach(function (p) { if (p && p.id) knownIds.posts[p.id] = true; });
      }
      if (!lsGet(LS_KEYS.stories) && parts[1].length) {
        cache.stories = parts[1];
        cache.stories.forEach(function (s) { if (s && s.id) knownIds.stories[s.id] = true; });
      }
      if (!lsGet(LS_KEYS.messages) && parts[2].length) {
        cache.messages = parts[2];
        cache.messages.forEach(function (m) { if (m && m.id) knownIds.messages[m.id] = true; });
      }
      parts[3].forEach(function (pr) {
        if (!pr || !pr.id) return;
        if (pr.id === "mine" && !cache.profiles.mine) cache.profiles.mine = pr;
        if (pr.id === "creator" && !cache.profiles.creator) cache.profiles.creator = pr;
        knownIds.profiles[pr.id] = true;
      });
      /* Tri des posts/stories/messages par date décroissante (le fil
         affiche les plus récents d'abord, en blocs de 25). */
      function byDateDesc(a, b) { return (b.createdAt || 0) - (a.createdAt || 0); }
      cache.posts.sort(byDateDesc);
      cache.stories.sort(byDateDesc);
      cache.messages.sort(byDateDesc);
      return true;
    });
  }

  /* ---------- miroir localStorage (meilleur effort) ---------- */
  function mirrorWrite(key, value) {
    if (mirrorDropped[key]) return;
    var ok = lsSet(key, value);
    if (!ok) {
      /* Quota dépassé (ou localStorage indisponible) : on abandonne
         le miroir de cette clé — les données restent en IndexedDB
         et dans le cache, rien n'est perdu. */
      mirrorDropped[key] = true;
      lsDel(key);
    }
  }

  /* ---------- métadonnées médias ---------- */
  function mediaMetaFromPosts(posts) {
    var out = [];
    (Array.isArray(posts) ? posts : []).forEach(function (p) {
      if (!p || !Array.isArray(p.media)) return;
      p.media.forEach(function (m, i) {
        if (!m || !m.src) return;
        var src = String(m.src);
        var isData = src.indexOf("data:") === 0;
        var isRemote = /^https?:\/\//i.test(src);
        out.push({
          id: String(p.id || "post") + "#" + i,
          postId: p.id || "",
          kind: m.type || "image",
          storage: isData ? "local" : (isRemote ? "r2" : "local"),
          bytes: isData ? Math.floor(src.length * 0.75) : 0,
          name: m.name || "",
          createdAt: p.createdAt || Date.now()
        });
      });
    });
    return out;
  }
  function syncMediaMetaFromPosts(posts) {
    if (backend !== "indexeddb" || !db) return;
    var metas = mediaMetaFromPosts(posts);
    if (!metas.length) return;
    var t = storeTx("media", "readwrite");
    metas.forEach(function (mm) {
      try { t.store.put(clone(mm)); } catch (e) {}
      knownIds.media[mm.id] = true;
    });
    txDone(t.tx).catch(function () {});
  }

  /* ---------- écritures (IndexedDB + miroir, repli localStorage) ---------- */
  function persistArray(storeName, lsKey, list) {
    if (backend === "indexeddb" && db) {
      return replaceAll(storeName, list).then(function () {
        mirrorWrite(lsKey, JSON.stringify(list));
        return true;
      }).catch(function () {
        backend = "localstorage";
        mirrorWrite(lsKey, JSON.stringify(list));
        return true;
      });
    }
    mirrorWrite(lsKey, JSON.stringify(list));
    return Promise.resolve(true);
  }
  function persistProfile(id, profile) {
    var lsKey = id === "creator" ? LS_KEYS.profileCreator : LS_KEYS.profileMine;
    var rec = clone(profile) || {};
    rec.id = id;
    if (backend === "indexeddb" && db) {
      return putOne("profiles", rec).then(function () {
        mirrorWrite(lsKey, JSON.stringify(profile));
        return true;
      }).catch(function () {
        backend = "localstorage";
        mirrorWrite(lsKey, JSON.stringify(profile));
        return true;
      });
    }
    mirrorWrite(lsKey, JSON.stringify(profile));
    return Promise.resolve(true);
  }

  /* ---------- API publique ---------- */
  function isReady() { return backend !== "pending"; }
  function ready() { return _readyPromise || Promise.resolve(api); }
  function posts() { return cache.posts.slice(); }
  function stories() { return cache.stories.slice(); }
  function messages() { return cache.messages.slice(); }
  function profile(id) {
    var p = cache.profiles[id === "creator" ? "creator" : "mine"];
    return p ? clone(p) : null;
  }
  /* Lecture compatible avec les anciennes clés (statistiques,
     « En chiffres ») : retourne une copie du cache, ou null si la clé
     n'est pas gérée ici (le lecteur retombe alors sur localStorage). */
  function readArray(key) {
    if (key === LS_KEYS.posts) return posts();
    if (key === LS_KEYS.stories) return stories();
    if (key === LS_KEYS.messages) return messages();
    return null;
  }
  function savePosts(list) {
    cache.posts = Array.isArray(list) ? list.slice() : [];
    cache.posts.forEach(function (p) { ensureId(p, "p"); });
    syncMediaMetaFromPosts(cache.posts);
    var p = persistArray("posts", LS_KEYS.posts, cache.posts);
    enforceLimits();
    return p;
  }
  function addPost(post) {
    if (!post || typeof post !== "object") return Promise.resolve(false);
    ensureId(post, "p");
    cache.posts.unshift(post);
    syncMediaMetaFromPosts([post]);
    var p = persistArray("posts", LS_KEYS.posts, cache.posts);
    enforceLimits();
    return p.then(function () { return true; });
  }
  function putPost(post) {
    if (!post || typeof post !== "object") return Promise.resolve(false);
    ensureId(post, "p");
    var found = false;
    for (var i = 0; i < cache.posts.length; i++) {
      if (cache.posts[i] && String(cache.posts[i].id) === String(post.id)) {
        cache.posts[i] = post; found = true; break;
      }
    }
    if (!found) cache.posts.unshift(post);
    syncMediaMetaFromPosts([post]);
    return persistArray("posts", LS_KEYS.posts, cache.posts).then(function () { return true; });
  }
  function deletePost(id) {
    for (var i = cache.posts.length - 1; i >= 0; i--) {
      if (cache.posts[i] && String(cache.posts[i].id) === String(id)) cache.posts.splice(i, 1);
    }
    if (backend === "indexeddb" && db) {
      return deleteOne("posts", id).then(function () {
        mirrorWrite(LS_KEYS.posts, JSON.stringify(cache.posts));
        return true;
      }).catch(function () { return false; });
    }
    mirrorWrite(LS_KEYS.posts, JSON.stringify(cache.posts));
    return Promise.resolve(true);
  }
  function saveStories(list) {
    cache.stories = Array.isArray(list) ? list.slice() : [];
    cache.stories.forEach(function (s) { ensureId(s, "s"); });
    return persistArray("stories", LS_KEYS.stories, cache.stories);
  }
  function saveMessages(list) {
    cache.messages = Array.isArray(list) ? list.slice() : [];
    cache.messages.forEach(function (m, i) { ensureId(m, "m"); });
    return persistArray("messages", LS_KEYS.messages, cache.messages);
  }
  function addMessage(env) {
    if (!env || typeof env !== "object") return Promise.resolve(false);
    ensureId(env, "m");
    cache.messages.push(env);
    return persistArray("messages", LS_KEYS.messages, cache.messages)
      .then(function () { return true; });
  }
  function saveProfile(id, prof) {
    var key = id === "creator" ? "creator" : "mine";
    cache.profiles[key] = clone(prof) || {};
    return persistProfile(key, cache.profiles[key]);
  }
  function putMediaMeta(meta) {
    if (!meta || typeof meta !== "object") return Promise.resolve(false);
    ensureId(meta, "media");
    if (backend === "indexeddb" && db) {
      return putOne("media", meta).then(function () { return true; })
        .catch(function () { return false; });
    }
    return Promise.resolve(true);
  }
  function getMediaMeta(id) {
    if (backend === "indexeddb" && db) {
      return getOne("media", id).catch(function () { return undefined; });
    }
    return Promise.resolve(undefined);
  }
  function deleteMediaMeta(id) {
    if (backend === "indexeddb" && db) {
      return deleteOne("media", id).then(function () { return true; })
        .catch(function () { return false; });
    }
    return Promise.resolve(true);
  }
  /* Page du fil : posts par blocs (25 par défaut), plus récents
     d'abord, lus par curseur sur l'index createdAt quand IndexedDB
     est là, sinon depuis le cache. */
  function getPostsPage(offset, limit) {
    offset = Math.max(0, offset | 0);
    limit = Math.max(1, limit | 0);
    if (backend === "indexeddb" && db) {
      var t = storeTx("posts", "readonly");
      var idx = null;
      try { idx = t.store.index("createdAt"); } catch (e) { idx = null; }
      return new Promise(function (resolve) {
        var out = [];
        var skipped = 0;
        var source = idx || t.store;
        var curReq = source.openCursor(null, "prev");
        curReq.onsuccess = function () {
          var c = curReq.result;
          if (!c || out.length >= limit) { resolve(out); return; }
          if (skipped < offset) { skipped++; c.continue(); return; }
          out.push(c.value);
          c.continue();
        };
        curReq.onerror = function () { resolve(cache.posts.slice(offset, offset + limit)); };
      });
    }
    return Promise.resolve(cache.posts.slice(offset, offset + limit));
  }
  function getMessagesPage(thread, offset, limit) {
    offset = Math.max(0, offset | 0);
    limit = Math.max(1, limit | 0);
    var list = cache.messages.filter(function (m) {
      return !thread || String(m.thread || m.to || m.from || "") === String(thread);
    }).sort(function (a, b) { return (b.createdAt || b.ts || 0) - (a.createdAt || a.ts || 0); });
    return Promise.resolve(list.slice(offset, offset + limit));
  }
  function localBytes() {
    var n = 0;
    [LS_KEYS.posts, LS_KEYS.stories, LS_KEYS.messages,
     LS_KEYS.profileMine, LS_KEYS.profileCreator].forEach(function (k) {
      n += byteLen(lsGet(k));
    });
    return n;
  }
  /* Estimation synchrone (caches) : utilisée par la page Statistiques. */
  function usageSync() {
    var n = 0;
    [cache.posts, cache.stories, cache.messages].forEach(function (arr) {
      try { n += byteLen(JSON.stringify(arr)); } catch (e) {}
    });
    Object.keys(cache.profiles).forEach(function (k) {
      try { n += byteLen(JSON.stringify(cache.profiles[k])); } catch (e) {}
    });
    return { backend: backend, usageBytes: n, quotaBytes: 0,
      localBytes: localBytes(), lsLimitBytes: LS_LIMIT_BYTES,
      counts: { posts: cache.posts.length, stories: cache.stories.length,
        messages: cache.messages.length } };
  }
  function usage() {
    var base = usageSync();
    try {
      if (typeof navigator !== "undefined" && navigator.storage &&
          typeof navigator.storage.estimate === "function") {
        return navigator.storage.estimate().then(function (est) {
          base.usageBytes = (est && est.usage) || base.usageBytes;
          base.quotaBytes = (est && est.quota) || 0;
          return base;
        }).catch(function () { return base; });
      }
    } catch (e) {}
    return Promise.resolve(base);
  }
  function clearStore(storeName) {
    if (STORES.indexOf(storeName) === -1) return Promise.resolve(false);
    if (storeName === "posts") cache.posts = [];
    if (storeName === "stories") cache.stories = [];
    if (storeName === "messages") cache.messages = [];
    if (storeName === "profiles") cache.profiles = {};
    if (storeName === "media") { /* métadonnées seulement */ }
    knownIds[storeName] = {};
    if (backend === "indexeddb" && db) {
      var t = storeTx(storeName, "readwrite");
      try { t.store.clear(); } catch (e) { return Promise.resolve(false); }
      return txDone(t.tx).then(function () { return true; })
        .catch(function () { return false; });
    }
    return Promise.resolve(true);
  }
  function dispatchReady() {
    try {
      if (typeof document !== "undefined" && document.dispatchEvent) {
        var ev = null;
        if (typeof CustomEvent !== "undefined") {
          ev = new CustomEvent("xchange-db-ready",
            { detail: { backend: backend, migrated: clone(migration) } });
        } else if (document.createEvent) {
          ev = document.createEvent("Event");
          ev.initEvent("xchange-db-ready", false, false);
          ev.detail = { backend: backend, migrated: clone(migration) };
        }
        if (ev) document.dispatchEvent(ev);
      }
    } catch (e) {}
  }

  var api = {
    VERSION: VERSION,
    DB_NAME: DB_NAME,
    LS_KEYS: LS_KEYS,
    LIMITS: LIMITS,
    LS_LIMIT_BYTES: LS_LIMIT_BYTES,
    backend: function () { return backend; },
    isReady: isReady,
    ready: ready,
    migrated: function () { return clone(migration); },
    posts: posts,
    stories: stories,
    messages: messages,
    profile: profile,
    readArray: readArray,
    savePosts: savePosts,
    addPost: addPost,
    putPost: putPost,
    deletePost: deletePost,
    saveStories: saveStories,
    saveMessages: saveMessages,
    addMessage: addMessage,
    saveProfile: saveProfile,
    putMediaMeta: putMediaMeta,
    getMediaMeta: getMediaMeta,
    deleteMediaMeta: deleteMediaMeta,
    getPostsPage: getPostsPage,
    getMessagesPage: getMessagesPage,
    usage: usage,
    usageSync: usageSync,
    purgeOldest: purgeOldest,
    enforceLimits: enforceLimits,
    syncMediaMetaFromPosts: syncMediaMetaFromPosts,
    clearStore: clearStore,
    formatBytes: formatBytes
  };

  /* ---------- démarrage : ouverture, migration, chargement ---------- */
  function boot() {
    var factory = idb();
    if (!factory) {
      /* Pas d'IndexedDB : repli localStorage (ou mémoire seule). */
      backend = ls() ? "localstorage" : "memory";
      migration.backend = backend;
      if (_readyResolve) _readyResolve(api);
      dispatchReady();
      return;
    }
    openDb().then(function (d) {
      db = d;
      backend = "indexeddb";
      migration.backend = backend;
      return getOne("meta", MIGRATED_FLAG).catch(function () { return undefined; });
    }).then(function (flag) {
      if (flag && flag.value) {
        migration.done = true;
        migration.counts = flag.value.counts || {};
        migration.failed = flag.value.failed || [];
        return loadFromDb();
      }
      return migrate().then(function () { return loadFromDb(); });
    }).then(function () {
      return enforceLimits();
    }).then(function () {
      /* Métadonnées des médias locaux déjà publiés (data URL) : le
         store « media » reflète les posts migrés, sans leur contenu. */
      try { syncMediaMetaFromPosts(cache.posts); } catch (e) {}
    }).catch(function () {
      /* Ouverture ou migration en échec : repli localStorage, sans
         perte — les caches (amorcés depuis localStorage) restent la
         source de vérité. */
      backend = ls() ? "localstorage" : "memory";
      migration.backend = backend;
      db = null;
    }).then(function () {
      if (_readyResolve) _readyResolve(api);
      dispatchReady();
    });
  }
  /* Scellage du coffre : efface aussi la copie IndexedDB du store
     correspondant à la clé localStorage scellée. */
  try {
    if (typeof document !== "undefined" && document.addEventListener) {
      document.addEventListener("xchange-vault-sealed", function (ev) {
        var key = ev && ev.detail && ev.detail.key;
        var store = key && KEY_TO_STORE[key];
        if (store) clearStore(store);
        if (key) { mirrorDropped[key] = true; lsDel(key); }
      });
    }
  } catch (e) {}

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.XchanGeDB = api;
  if (typeof self !== "undefined" && typeof window === "undefined") self.XchanGeDB = api;
  boot();
})();
