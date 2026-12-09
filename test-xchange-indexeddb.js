#!/usr/bin/env node
/* XchanGe — Stockage local IndexedDB : tests (8 déc. 2026, Steve).
   localStorage ~5 Mo -> IndexedDB, beaucoup plus grand, gratuit, côté
   client, en attendant le backend R2 de Kit1 (routes /api/xchange/*
   encore en 404 — rien n'est simulé ici).
   Usage : node tests/test-xchange-indexeddb.js
   - migration automatique depuis localStorage, sans perte ;
   - lecture/écriture, fil par blocs de 25 (curseur createdAt) ;
   - repli localStorage si IndexedDB indisponible ;
   - volumes > 5 Mo (le miroir localStorage est abandonné sans perte) ;
   - quotas et purge des plus anciens ;
   - enveloppes E2EE stockées opaques, jamais déchiffrées ;
   - branchements : fil, publication, messagerie, stories, profil,
     statistiques, « En chiffres », pages HTML. */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const PAGES = path.join(ROOT, "..", "xchange-pages", "pages");
const JS = path.join(PAGES, "assets/js");

let n = 0;
function ok(cond, msg) { n++; assert(cond, msg); }
function eq(a, b, msg) { n++; assert.strictEqual(a, b, msg); }
function deepEq(a, b, msg) { n++; assert.deepStrictEqual(a, b, msg); }

/* ---------- faux localStorage : quota de 5 Mo appliqué ---------- */
const LS_LIMIT = 5 * 1024 * 1024;
function makeFakeLS() {
  const data = new Map();
  function total() {
    let t = 0;
    for (const [k, v] of data) t += k.length + v.length;
    return t;
  }
  return {
    _data: data,
    getItem(k) { const v = data.get(String(k)); return v === undefined ? null : v; },
    setItem(k, v) {
      k = String(k); v = String(v);
      const old = data.has(k) ? k.length + data.get(k).length : 0;
      if (total() - old + k.length + v.length > LS_LIMIT) {
        const err = new Error("QuotaExceededError");
        err.name = "QuotaExceededError";
        throw err;
      }
      data.set(k, v);
    },
    removeItem(k) { data.delete(String(k)); },
    clear() { data.clear(); },
    _total: total
  };
}

/* ---------- faux IndexedDB (en mémoire, persistant entre chargements) ---------- */
function makeFakeIDB() {
  const dbs = {};
  function fire(req, fn) { setTimeout(function () { try { fn(); } catch (e) { if (req.onerror) req.onerror({ target: req }); } }, 0); }
  function makeReq() { return { result: undefined, error: null, onsuccess: null, onerror: null }; }
  function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  class FakeIndex {
    constructor(store, name, keyPath) { this.store = store; this.name = name; this.keyPath = keyPath; }
    openCursor(range, direction) {
      const req = makeReq();
      let rows = Array.from(this.store.records.values());
      if (range && range.__only !== undefined) {
        rows = rows.filter(function (r) { return r[this.keyPath] === range.__only; }.bind(this));
      }
      rows.sort(function (a, b) {
        const av = a[this.keyPath], bv = b[this.keyPath];
        if (av === bv) return 0;
        return av < bv ? -1 : 1;
      }.bind(this));
      if (direction === "prev") rows.reverse();
      let i = 0;
      const self = this;
      function next() {
        if (i >= rows.length) { req.result = null; if (req.onsuccess) req.onsuccess(); return; }
        const value = rows[i++];
        req.result = {
          value: clone(value), key: value[self.keyPath],
          primaryKey: value[self.store.keyPath],
          continue: function () { fire(req, next); }
        };
        if (req.onsuccess) req.onsuccess();
      }
      fire(req, next);
      return req;
    }
  }
  class FakeStore {
    constructor(name, keyPath) {
      this.name = name; this.keyPath = keyPath;
      this.records = new Map(); this.indexes = {};
      this.indexNames = { contains: (n) => !!this.indexes[n] };
    }
    createIndex(name, keyPath) {
      const idx = new FakeIndex(this, name, keyPath);
      this.indexes[name] = idx; return idx;
    }
    index(name) {
      if (!this.indexes[name]) throw new Error("no index " + name);
      return this.indexes[name];
    }
    put(value) {
      const req = makeReq();
      const key = value[this.keyPath];
      this.records.set(key, clone(value));
      req.result = key;
      fire(req, function () { if (req.onsuccess) req.onsuccess(); });
      return req;
    }
    get(key) {
      const req = makeReq();
      req.result = clone(this.records.get(key));
      fire(req, function () { if (req.onsuccess) req.onsuccess(); });
      return req;
    }
    getAll() {
      const req = makeReq();
      req.result = Array.from(this.records.values()).map(clone);
      fire(req, function () { if (req.onsuccess) req.onsuccess(); });
      return req;
    }
    delete(key) {
      const req = makeReq();
      this.records.delete(key);
      fire(req, function () { if (req.onsuccess) req.onsuccess(); });
      return req;
    }
    clear() {
      const req = makeReq();
      this.records.clear();
      fire(req, function () { if (req.onsuccess) req.onsuccess(); });
      return req;
    }
    count() {
      const req = makeReq();
      req.result = this.records.size;
      fire(req, function () { if (req.onsuccess) req.onsuccess(); });
      return req;
    }
    openCursor(range, direction) {
      const req = makeReq();
      const rows = Array.from(this.records.values());
      if (direction === "prev") rows.reverse();
      let i = 0;
      const self = this;
      function next() {
        if (i >= rows.length) { req.result = null; if (req.onsuccess) req.onsuccess(); return; }
        const value = rows[i++];
        req.result = {
          value: clone(value), key: value[self.keyPath], primaryKey: value[self.keyPath],
          continue: function () { fire(req, next); }
        };
        if (req.onsuccess) req.onsuccess();
      }
      fire(req, next);
      return req;
    }
  }
  class FakeDB {
    constructor(name) {
      this.name = name; this.stores = {};
      this.objectStoreNames = { contains: (n) => !!this.stores[n] };
    }
    createObjectStore(name, opts) {
      const s = new FakeStore(name, (opts && opts.keyPath) || "id");
      this.stores[name] = s;
      return s;
    }
    transaction(names, mode) {
      const self = this;
      const tx = {
        mode: mode || "readonly",
        objectStore: function (n) { return self.stores[n]; },
        oncomplete: null, onerror: null, onabort: null, error: null
      };
      fire(tx, function () { if (tx.oncomplete) tx.oncomplete(); });
      return tx;
    }
  }
  return {
    _dbs: dbs,
    open: function (name, version) {
      const req = makeReq();
      fire(req, function () {
        let db = dbs[name];
        if (!db) {
          db = new FakeDB(name);
          dbs[name] = db;
          req.result = db;
          req.transaction = db.transaction(["posts", "profiles", "messages", "stories", "media", "meta"], "versionchange");
          if (req.onupgradeneeded) req.onupgradeneeded();
        } else {
          req.result = db;
        }
        if (req.onsuccess) req.onsuccess();
      });
      return req;
    },
    _makeStore: function (db, name, keyPath) {
      const s = new FakeStore(name, keyPath);
      db.stores[name] = s;
      return s;
    }
  };
}

/* ---------- chargement du module en machine virtuelle ---------- */
const indexedDbJs = fs.readFileSync(path.join(JS, "xchange-indexeddb.js"), "utf8");

function loadModule(opts) {
  opts = opts || {};
  const fakeLS = opts.ls || makeFakeLS();
  const fakeIDB = opts.idb === undefined ? makeFakeIDB() : opts.idb;
  const listeners = {};
  const sandbox = {
    console: console, setTimeout: setTimeout, clearTimeout: clearTimeout,
    Date: Date, Promise: Promise, JSON: JSON, Math: Math,
    Blob: Blob, TextEncoder: TextEncoder,
    CustomEvent: function (type, init) { this.type = type; this.detail = (init && init.detail) || null; },
    module: { exports: {} },
    localStorage: fakeLS,
    indexedDB: fakeIDB,
    navigator: {},
    document: {
      addEventListener: function (t, fn) { (listeners[t] = listeners[t] || []).push(fn); },
      dispatchEvent: function (ev) {
        (listeners[ev.type] || []).forEach(function (fn) { fn(ev); });
        return true;
      },
      createEvent: function () {
        return { initEvent: function (t) { this.type = t; }, detail: null };
      }
    }
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(indexedDbJs, sandbox, { filename: "xchange-indexeddb.js" });
  return { api: sandbox.module.exports, sandbox: sandbox, ls: fakeLS, idb: fakeIDB, listeners: listeners };
}

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

/* ==========================================================================
   1. Statique : aucun secret, bons stores, pas de backend simulé.
   ========================================================================== */
ok(!/r2_|R2_KEY|api[_-]?token|secret|password|PIN/i.test(
  indexedDbJs.replace(/aucun secret/gi, "").replace(/mot de passe/gi, "")
    .replace(/aucun PIN/gi, "")),
  "indexeddb : un secret semble présent dans le module");
ok(indexedDbJs.includes('"xchange-db-v1"'), "indexeddb : nom de base absent");
["posts", "profiles", "messages", "stories", "media", "meta"].forEach(function (s) {
  ok(indexedDbJs.includes('"' + s + '"'), "indexeddb : store " + s + " absent");
});
ok(indexedDbJs.includes("xchange-local-posts-v1"), "indexeddb : clé posts absente");
ok(indexedDbJs.includes("xchange-messages-e2ee-v1"), "indexeddb : clé messages absente");
ok(!/fetch\s*\(|XMLHttpRequest/.test(indexedDbJs),
  "indexeddb : le module ne doit pas appeler le backend (rien de simulé)");
ok(indexedDbJs.includes("/api/xchange/*"), "indexeddb : mention des routes 404 absente");
ok(indexedDbJs.includes("LIMITS"), "indexeddb : plafonds absents");
ok(indexedDbJs.includes("purgeOldest"), "indexeddb : purge absente");
ok(indexedDbJs.includes("getPostsPage"), "indexeddb : pagination absente");

/* ==========================================================================
   2. Branchements : les modules lisent/écrivent via XchanGeDB.
   ========================================================================== */
["fame.js", "xchange-publier.js", "xchange-messagerie.js", "xchange-stories.js",
 "xchange-profile-edit.js", "xchange-statistiques.js", "xchange-chiffres.js"].forEach(function (f) {
  const src = fs.readFileSync(path.join(JS, f), "utf8");
  ok(src.includes("XchanGeDB"), f + " : XchanGeDB non branché");
});
const htmlPages = ["ages.html", "chiffres.html", "evenements.html", "fil.html",
  "groupes.html", "messagerie.html", "pages.html", "portails.html", "profils.html",
  "publicites.html", "statistiques.html", "stories.html", "switch.html", "tarifs.html"];
htmlPages.forEach(function (p) {
  const html = fs.readFileSync(path.join(PAGES, p), "utf8");
  ok(html.includes('assets/js/xchange-indexeddb.js'), p + " : script IndexedDB absent");
  ok(html.indexOf("xchange-indexeddb.js") < html.indexOf("assets/js/fame.js"),
    p + " : IndexedDB chargé après fame.js");
});
const statsHtml = fs.readFileSync(path.join(PAGES, "statistiques.html"), "utf8");
ok(statsHtml.includes('id="stats-stockage"'), "statistiques : ligne de stockage absente");

/* ==========================================================================
   3-8. Comportement en machine virtuelle (faux IndexedDB + localStorage).
   ========================================================================== */
(async function () {
  /* --- 3. Repli localStorage quand IndexedDB est indisponible. --- */
  const noIdb = loadModule({ idb: null });
  await noIdb.api.ready();
  eq(noIdb.api.backend(), "localstorage", "repli : backend ≠ localstorage");
  await noIdb.api.addPost({ id: "p1", text: "bonjour", createdAt: 1000 });
  deepEq(noIdb.api.posts().map(function (p) { return p.id; }), ["p1"], "repli : post non relu");
  eq(noIdb.ls.getItem("xchange-local-posts-v1") !== null, true, "repli : rien en localStorage");
  ok(noIdb.api.VERSION === "1.0.0", "version ≠ 1.0.0");

  /* --- 4. Migration sans perte depuis localStorage. --- */
  const ls = makeFakeLS();
  const seedPosts = [
    { id: "pA", text: "premier", createdAt: 100, authorHandle: "vous", media: [] },
    { id: "pB", text: "deuxième", createdAt: 200, authorHandle: "vous",
      media: [{ type: "image", src: "data:image/jpeg;base64," + "AAAA".repeat(100), name: "photo.jpg" }] }
  ];
  const seedStories = [{ id: "s1", authorHandle: "vous", createdAt: 150 }];
  const seedMsgs = [
    { from: "alice", to: "vous", ts: 300, ciphertext: "ENVELOPPE-1", thread: "alice" },
    { from: "vous", to: "alice", ts: 301, ciphertext: "ENVELOPPE-2", thread: "alice" }
  ];
  ls.setItem("xchange-local-posts-v1", JSON.stringify(seedPosts));
  ls.setItem("xchange-local-stories-v1", JSON.stringify(seedStories));
  ls.setItem("xchange-messages-e2ee-v1", JSON.stringify(seedMsgs));
  ls.setItem("xchange-my-profile-v1", JSON.stringify({ handle: "vous", name: "Moi" }));
  const sharedIdb = makeFakeIDB();
  const mig = loadModule({ ls: ls, idb: sharedIdb });
  await mig.api.ready();
  eq(mig.api.backend(), "indexeddb", "migration : backend ≠ indexeddb");
  eq(mig.api.posts().length, 2, "migration : posts perdus");
  eq(mig.api.posts()[0].id, "pB", "migration : ordre des posts (récents d'abord)");
  eq(mig.api.stories().length, 1, "migration : stories perdues");
  eq(mig.api.messages().length, 2, "migration : messages perdus");
  deepEq(mig.api.messages().map(function (m) { return m.ciphertext; }),
    ["ENVELOPPE-1", "ENVELOPPE-2"], "migration : enveloppes modifiées (doivent rester opaques)");
  deepEq(mig.api.profile("mine"), { handle: "vous", name: "Moi" },
    "migration : profil perdu ou modifié");
  const rep = mig.api.migrated();
  eq(rep.done, true, "migration : drapeau non posé");
  eq(rep.counts["xchange-local-posts-v1"], 2, "migration : compteur posts");
  eq(rep.counts["xchange-messages-e2ee-v1"], 2, "migration : compteur messages");
  /* Miroirs localStorage gardés (lecteurs directs existants). */
  ok(ls.getItem("xchange-local-posts-v1") !== null, "migration : miroir posts supprimé (il doit rester)");
  ok(ls.getItem("xchange-messages-e2ee-v1") !== null, "migration : miroir messages supprimé");

  /* --- 5. Lecture/écriture + fil par blocs de 25. --- */
  for (let i = 0; i < 60; i++) {
    await mig.api.addPost({ text: "post " + i, createdAt: 1000 + i, authorHandle: "vous" });
  }
  eq(mig.api.posts().length, 62, "écriture : total des posts");
  const page1 = await mig.api.getPostsPage(0, 25);
  eq(page1.length, 25, "pagination : bloc 1 ≠ 25 posts");
  eq(page1[0].createdAt, 1059, "pagination : bloc 1 ne commence pas par le plus récent");
  const page2 = await mig.api.getPostsPage(25, 25);
  eq(page2.length, 25, "pagination : bloc 2 ≠ 25 posts");
  const page3 = await mig.api.getPostsPage(50, 25);
  eq(page3.length, 12, "pagination : bloc 3 ≠ 12 posts");
  const ids = page1.concat(page2, page3).map(function (p) { return p.id; });
  eq(new Set(ids).size, 62, "pagination : doublon ou perte entre blocs");
  await mig.api.putPost({ id: page1[0].id, text: "modifié", createdAt: 1059, authorHandle: "vous" });
  eq(mig.api.posts().find(function (p) { return p.id === page1[0].id; }).text, "modifié",
    "écriture : modification non appliquée");
  await mig.api.deletePost(page1[0].id);
  eq(mig.api.posts().some(function (p) { return p.id === page1[0].id; }), false,
    "écriture : suppression non appliquée");

  /* --- 6. Volumes > 5 Mo : IndexedDB tient, le miroir est abandonné sans perte. --- */
  const big = loadModule({ ls: makeFakeLS(), idb: makeFakeIDB() });
  await big.api.ready();
  const bigText = "x".repeat(200 * 1024); /* 200 Ko par post */
  const bigPosts = [];
  for (let i = 0; i < 40; i++) {
    bigPosts.push({ id: "big" + i, text: bigText, createdAt: 2000 + i, authorHandle: "vous", media: [] });
  }
  await big.api.savePosts(bigPosts);
  const totalBytes = big.api.usageSync().usageBytes;
  ok(totalBytes > LS_LIMIT, "volume : total " + totalBytes + " o ≤ 5 Mo (le test ne dépasse pas le plafond)");
  eq(big.api.posts().length, 40, "volume : posts perdus au-delà de 5 Mo");
  eq(big.api.posts()[39].text.length, 200 * 1024, "volume : contenu tronqué");
  eq(big.ls.getItem("xchange-local-posts-v1"), null,
    "volume : le miroir localStorage aurait dû être abandonné (quota)");
  /* Le même volume en localStorage seul échoue (plafond d'avant). */
  let quotaHit = false;
  try { big.ls.setItem("xchange-local-posts-v1", JSON.stringify(bigPosts)); }
  catch (e) { quotaHit = e.name === "QuotaExceededError"; }
  ok(quotaHit, "volume : localStorage seul aurait accepté > 5 Mo (faux quota ?)");
  console.log("  capacité mesurée : localStorage ~5 Mo ; IndexedDB : " +
    big.api.formatBytes(totalBytes) + " stockés sans erreur (quota navigateur : bien plus grand)");

  /* --- 7. Quotas et purge des plus anciens. --- */
  const purgeMod = loadModule({ ls: makeFakeLS(), idb: makeFakeIDB() });
  await purgeMod.api.ready();
  for (let i = 0; i < 30; i++) {
    await purgeMod.api.addPost({ text: "vieux " + i, createdAt: 100 + i, authorHandle: "vous" });
  }
  const purged = await purgeMod.api.purgeOldest("posts", 10);
  eq(purged.purged, 20, "purge : nombre purgé ≠ 20");
  eq(purgeMod.api.posts().length, 10, "purge : total restant ≠ 10");
  eq(purgeMod.api.posts()[9].createdAt, 120, "purge : ce ne sont pas les plus anciens qui sont partis");
  ok(purgeMod.api.posts().every(function (p) { return p.createdAt >= 120; }),
    "purge : un ancien post a survécu");
  ok(purgeMod.api.LIMITS.posts === 5000 && purgeMod.api.LIMITS.messages === 10000,
    "quotas : plafonds inattendus");

  /* --- 8. Médias : métadonnées enregistrées, sans le contenu lourd. --- */
  const meta = await mig.api.getMediaMeta("pB#0");
  ok(meta && meta.storage === "local", "média : métadonnée locale absente");
  ok(meta && meta.bytes > 0, "média : taille non mesurée");
  ok(meta && meta.postId === "pB", "média : postId absent");
  await mig.api.putMediaMeta({ id: "m-test", postId: "pA", kind: "video", storage: "r2", bytes: 123456, createdAt: 500 });
  const meta2 = await mig.api.getMediaMeta("m-test");
  eq(meta2 && meta2.bytes, 123456, "média : métadonnée R2 non relue");

  /* --- 9. Messages : pages par fil, sans déchiffrement. --- */
  const threadPage = await mig.api.getMessagesPage("alice", 0, 10);
  eq(threadPage.length, 2, "messages : page du fil ≠ 2 enveloppes");
  ok(threadPage.every(function (m) { return typeof m.ciphertext === "string"; }),
    "messages : enveloppe altérée");

  /* --- 10. Repli : ouverture IndexedDB en échec, sans perte. --- */
  const failingIdb = makeFakeIDB();
  failingIdb.open = function () {
    const req = { result: undefined, error: new Error("ouverture refusée"), onsuccess: null, onerror: null, onupgradeneeded: null, onblocked: null };
    setTimeout(function () { if (req.onerror) req.onerror(); }, 0);
    return req;
  };
  const ls2 = makeFakeLS();
  ls2.setItem("xchange-local-posts-v1", JSON.stringify([{ id: "px", text: "gardé", createdAt: 1 }]));
  const fail = loadModule({ ls: ls2, idb: failingIdb });
  await fail.api.ready();
  eq(fail.api.backend(), "localstorage", "repli : backend ≠ localstorage après échec d'ouverture");
  eq(fail.api.posts().length, 1, "repli : données perdues après échec d'ouverture");
  eq(fail.api.posts()[0].text, "gardé", "repli : contenu perdu");

  /* --- 11. Deuxième visite : données relues depuis IndexedDB seul. --- */
  const ls3 = makeFakeLS(); /* miroirs absents : 2e visite */
  const second = loadModule({ ls: ls3, idb: sharedIdb });
  await second.api.ready();
  eq(second.api.backend(), "indexeddb", "2e visite : backend ≠ indexeddb");
  eq(second.api.posts().length, 61, "2e visite : posts non rechargés depuis IndexedDB");
  eq(second.api.messages().length, 2, "2e visite : messages non rechargés");
  eq(second.api.profile("mine").handle, "vous", "2e visite : profil non rechargé");

  console.log("test-xchange-indexeddb.js : " + n + "/" + n + " vérifications réussies.");
})().catch(function (e) {
  console.error("ÉCHEC après " + n + " vérifications : ", e);
  process.exit(1);
});
