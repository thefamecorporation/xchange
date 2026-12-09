#!/usr/bin/env node
/* XchanGe — Triangulation R2 + Drive + B2 : tests (8 déc. 2026, Steve).
   Chantier C/3 : R2 principal, Drive en repli, B2 en 3e repli, bascule
   automatique (détection d'échec, route la plus rapide, journal local).
   Usage : node tests/test-xchange-triangulation.js
   - aucun secret côté client, routes /api/xchange/media/b2/* présentes ;
   - capacités : R2 10 Go + Drive 15 Go + B2 10 Go = 35 Go bruts ;
     90 Go effectifs exigent un ratio de compression d'environ 2,6× ;
   - bascule simulée par échec de route (jambes injectées, fetch simulé),
     jamais par un backend réel. */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const PAGES = path.join(ROOT, "..", "xchange-pages", "pages");

let n = 0;
function ok(cond, msg) { n++; assert(cond, msg); }

const triJs = fs.readFileSync(path.join(PAGES, "assets/js/xchange-triangulation.js"), "utf8");
const storageJs = fs.readFileSync(path.join(PAGES, "assets/js/xchange-storage.js"), "utf8");
const driveJs = fs.readFileSync(path.join(PAGES, "assets/js/xchange-drive.js"), "utf8");
const publierJs = fs.readFileSync(path.join(PAGES, "assets/js/xchange-publier.js"), "utf8");

/* --- 1. Statique : aucun secret, bonnes routes, bonnes capacités. --- */
ok(!/b2[_-]?key|B2_KEY|b2[_-]?secret|api[_-]?token|secret/i.test(triJs.replace(/aucun secret/gi, "")),
  "triangulation : un secret semble présent dans le module client");
ok(triJs.includes("/api/xchange/media/b2/status"), "triangulation : route B2 status absente");
ok(triJs.includes("/api/xchange/media/b2/upload"), "triangulation : route B2 upload absente");
ok(triJs.includes("/api/xchange/media/status"), "triangulation : route R2 status absente");
ok(triJs.includes("/api/xchange/media/upload"), "triangulation : route R2 upload absente");
ok(triJs.includes("/api/xchange/drive/status"), "triangulation : route Drive status absente");
ok(triJs.includes("/api/xchange/drive/upload"), "triangulation : route Drive upload absente");
ok(triJs.includes("fame-server.thastevefame.workers.dev"), "triangulation : serveur Fame absent");
ok(triJs.includes("xchange-triangulation-log-v1"), "triangulation : clé du journal absente");
ok(triJs.includes("XchanGeStorage"), "triangulation : ne s'appuie pas sur XchanGeStorage");
ok(triJs.includes("XchanGeDrive"), "triangulation : ne s'appuie pas sur XchanGeDrive");
ok(triJs.includes("RATIO_FOR_90_GB"), "triangulation : ratio 90 Go absent");
ok(publierJs.includes("XchanGeStorage"), "publier : appel stockage absent (l'enveloppe le reprend)");

/* --- 2. Chargement en machine virtuelle (fetch simulé). --- */
function loadTri(fetchStub, extraGlobals) {
  const sandbox = {
    console: console, setTimeout: setTimeout, clearTimeout: clearTimeout,
    Date: Date, Promise: Promise, JSON: JSON, Math: Math,
    FormData: FormData, Blob: Blob, File: (typeof File !== "undefined" ? File : undefined),
    module: { exports: {} }, window: undefined, document: undefined,
    fetch: fetchStub, atob: function (s) { return Buffer.from(s, "base64").toString("binary"); }
  };
  sandbox.window = sandbox;
  Object.assign(sandbox, extraGlobals || {});
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(triJs, sandbox, { filename: "xchange-triangulation.js" });
  return { api: sandbox.module.exports, sandbox: sandbox };
}
function jsonResponse(obj, status) {
  return Promise.resolve({ ok: (status || 200) < 300, status: status || 200,
    json: function () { return Promise.resolve(obj); } });
}
function healthAllUp() {
  return { r2: { available: true, reason: "ok", latencyMs: 120 },
    drive: { available: true, reason: "ok", latencyMs: 300, mode: "serveur" },
    b2: { available: true, reason: "ok", latencyMs: 250 } };
}
function legsOk(fail) {
  const f = fail || {};
  return {
    r2: { probe: function () { return Promise.resolve({ available: true, latencyMs: 10 }); },
      upload: function () {
        return f.r2 ? Promise.resolve({ ok: false, reason: f.r2 })
          : Promise.resolve({ ok: true, url: "https://r2.example/post/vous/m1-a.jpg", key: "post/vous/m1-a.jpg", size: 100, storage: "r2" });
      } },
    drive: { probe: function () { return Promise.resolve({ available: true, latencyMs: 20 }); },
      upload: function () {
        return f.drive ? Promise.resolve({ ok: false, reason: f.drive })
          : Promise.resolve({ ok: true, url: "https://drive.google.com/file/d/ABC1234567/view", id: "ABC1234567", size: 100, storage: "drive" });
      } },
    b2: { probe: function () { return Promise.resolve({ available: true, latencyMs: 30 }); },
      upload: function () {
        return f.b2 ? Promise.resolve({ ok: false, reason: f.b2 })
          : Promise.resolve({ ok: true, url: "https://b2.example/post/vous/m1-a.jpg", key: "post/vous/m1-a.jpg", size: 100, storage: "b2" });
      } }
  };
}

(async function () {
  /* Capacités et ratio 90 Go. */
  const T0 = loadTri(function () { return Promise.reject(new Error("pas de réseau")); }).api;
  ok(T0.VERSION === "1.0.0", "version ≠ 1.0.0");
  const cap = T0.capacityTable();
  ok(cap.r2Bytes === 10 * 1024 * 1024 * 1024, "capacité R2 ≠ 10 Go");
  ok(cap.driveBytes === 15 * 1024 * 1024 * 1024, "capacité Drive ≠ 15 Go");
  ok(cap.b2Bytes === 10 * 1024 * 1024 * 1024, "capacité B2 ≠ 10 Go");
  ok(cap.totalBytes === 35 * 1024 * 1024 * 1024, "total triangulé ≠ 35 Go");
  ok(cap.totalLabel === "35.00 Go", "total labellisé ≠ 35.00 Go : " + cap.totalLabel);
  ok(Math.abs(T0.RATIO_FOR_90_GB - 90 / 35) < 0.001, "ratio 90 Go ≠ 90/35");
  ok(T0.effectiveCapacityGB(1) === 35, "capacité effective ratio 1 ≠ 35 Go");
  ok(T0.effectiveCapacityGB(2.6) > 90, "capacité effective ratio 2,6 < 90 Go");
  ok(T0.effectiveCapacityGB(2.57) < 90, "capacité effective ratio 2,57 ≥ 90 Go");
  ok(T0.formatBytes(35 * 1024 * 1024 * 1024) === "35.00 Go", "formatBytes 35 Go");
  ok(T0.objectKey("post", "../evil", "m1", "../../x.jpg").indexOf("..") === -1,
    "objectKey : traversée de chemin possible");
  ok(T0.objectKey("post", "vous", "m1", "sans-extension").endsWith(".bin"),
    "objectKey : extension manquante non complétée");

  /* Sonde des 3 routes : R2 + B2 serveur, Drive via navigateur (v2 en 404). */
  const T1 = loadTri(function (url, opts) {
    if (url.indexOf("/api/xchange/media/status") !== -1) {
      return jsonResponse({ enabled: true, quotaUsedBytes: 1024, quotaBytes: 10737418240 });
    }
    if (url.indexOf("/api/xchange/drive/status") !== -1) return jsonResponse({}, 404);
    if (url.indexOf("/api/xchange/media/b2/status") !== -1) {
      return jsonResponse({ enabled: true, quotaUsedBytes: 0, quotaBytes: 10737418240 });
    }
    return jsonResponse({}, 404);
  }, {
    XchanGeDrive: {
      getConfig: function () { return Promise.resolve({ enabled: true, clientId: "test.apps.googleusercontent.com" }); },
      isConnected: function () { return true; }
    }
  }).api;
  const h1 = await T1.probeRoutes();
  ok(h1.r2.available === true, "sonde : R2 non détecté activé");
  ok(h1.drive.available === true && h1.drive.mode === "navigateur",
    "sonde : Drive navigateur non détecté (mode : " + (h1.drive && h1.drive.mode) + ")");
  ok(h1.b2.available === true, "sonde : B2 non détecté activé");
  ok(typeof h1.r2.latencyMs === "number", "sonde : latence R2 absente");
  ok(T1.anyAvailable(h1) === true, "anyAvailable : faux avec 3 routes");
  ok(T1.isEnabled() === true, "isEnabled après sonde");
  ok(T1.statusLine().indexOf("3/3") !== -1, "statusLine sans 3/3 : " + T1.statusLine());
  ok(T1.statusLine().indexOf("35.00 Go") !== -1, "statusLine sans 35 Go");

  /* Sonde : tout en 404, Drive non connecté -> aucune route. */
  const T2 = loadTri(function () { return jsonResponse({}, 404); }, {
    XchanGeDrive: {
      getConfig: function () { return Promise.resolve({ enabled: true, clientId: "x" }); },
      isConnected: function () { return false; }
    }
  }).api;
  const h2 = await T2.probeRoutes();
  ok(h2.r2.available === false && h2.b2.available === false, "sonde 404 : route déclarée active");
  ok(h2.drive.available === false && h2.drive.reason === "drive-non-connecte",
    "sonde : Drive non connecté déclaré actif");
  ok(T2.anyAvailable(h2) === false, "anyAvailable : vrai avec 0 route");
  ok(T2.pickRoute(h2).route === null, "pickRoute : route choisie avec 0 route");

  /* Choix de la route : ordre R2 > Drive > B2, route lente sautée. */
  const T3 = loadTri(function () { return Promise.reject(new Error("pas de réseau")); }).api;
  ok(T3.pickRoute(healthAllUp()).route === "r2", "pickRoute : R2 non choisi en premier");
  const hNoR2 = healthAllUp(); hNoR2.r2 = { available: false, reason: "serveur-500", latencyMs: 0 };
  ok(T3.pickRoute(hNoR2).route === "drive", "pickRoute : Drive non choisi quand R2 tombe");
  const hOnlyB2 = healthAllUp();
  hOnlyB2.r2 = { available: false, reason: "serveur-500", latencyMs: 0 };
  hOnlyB2.drive = { available: false, reason: "drive-non-connecte", latencyMs: 0 };
  ok(T3.pickRoute(hOnlyB2).route === "b2", "pickRoute : B2 non choisi en dernier recours");
  const hSlowR2 = healthAllUp(); hSlowR2.r2.latencyMs = 6000; hSlowR2.drive.latencyMs = 300;
  const ordered = T3.orderRoutes(hSlowR2);
  ok(ordered[0].route === "r2" && ordered[0].usable === false && ordered[0].reason === "route-lente",
    "route lente : R2 lent non sauté");
  ok(T3.pickRoute(hSlowR2).route === "drive", "route lente : Drive rapide non choisi");
  const hSlowAll = healthAllUp();
  hSlowAll.r2.latencyMs = 6000; hSlowAll.drive.latencyMs = 7000; hSlowAll.b2.latencyMs = 8000;
  ok(T3.pickRoute(hSlowAll).route === "r2",
    "routes toutes lentes : aucune choisie (la moins lente devrait gagner)");

  /* Envoi : R2 gagne, aucune bascule. */
  const T4 = loadTri(function () { return Promise.reject(new Error("pas de réseau")); }).api;
  T4.configure({ legs: legsOk() });
  T4.clearFailovers();
  const up1 = await T4.upload(new Blob(["abc"], { type: "image/jpeg" }), "photo.jpg", "post", { health: healthAllUp() });
  ok(up1.ok === true && up1.storage === "r2" && up1.route === "r2", "upload : R2 non choisi");
  ok(up1.attempts.length === 1 && up1.failovers.length === 0, "upload R2 : bascule journalisée à tort");
  ok(T4.listFailovers().length === 0, "journal : entrée parasite après succès R2");

  /* Envoi : R2 tombe (500) -> Drive, 1 bascule journalisée. */
  const T5 = loadTri(function () { return Promise.reject(new Error("pas de réseau")); }).api;
  T5.configure({ legs: legsOk({ r2: "serveur-500" }) });
  T5.clearFailovers();
  const up2 = await T5.upload(new Blob(["abc"], { type: "image/jpeg" }), "photo.jpg", "post", { health: healthAllUp() });
  ok(up2.ok === true && up2.storage === "drive", "upload : bascule R2 -> Drive ratée");
  ok(up2.attempts.length === 2 && up2.attempts[0].route === "r2" && up2.attempts[0].ok === false,
    "upload : tentative R2 non tracée");
  ok(up2.failovers.length === 1 && up2.failovers[0].from === "r2" && up2.failovers[0].to === "drive",
    "upload : bascule non tracée");
  const log5 = T5.listFailovers();
  ok(log5.length === 1 && log5[0].op === "upload" && log5[0].from === "r2" &&
    log5[0].to === "drive" && log5[0].reason === "serveur-500" && !!log5[0].date,
    "journal : bascule R2 -> Drive mal journalisée : " + JSON.stringify(log5));

  /* Envoi : R2 + Drive tombent -> B2, 2 bascules. */
  const T6 = loadTri(function () { return Promise.reject(new Error("pas de réseau")); }).api;
  T6.configure({ legs: legsOk({ r2: "serveur-500", drive: "drive-erreur" }) });
  T6.clearFailovers();
  const up3 = await T6.upload(new Blob(["abc"], { type: "image/jpeg" }), "photo.jpg", "post", { health: healthAllUp() });
  ok(up3.ok === true && up3.storage === "b2", "upload : bascule R2 -> Drive -> B2 ratée");
  ok(up3.attempts.length === 3 && up3.failovers.length === 2, "upload : bascules non tracées (2 attendues)");
  ok(T6.listFailovers().length === 2, "journal : 2 bascules attendues");

  /* Envoi : tout tombe -> échec honnête, 3 tentatives, repli local à l'appelant. */
  const T7 = loadTri(function () { return Promise.reject(new Error("pas de réseau")); }).api;
  T7.configure({ legs: legsOk({ r2: "serveur-500", drive: "drive-erreur", b2: "serveur-503" }) });
  T7.clearFailovers();
  const up4 = await T7.upload(new Blob(["abc"], { type: "image/jpeg" }), "photo.jpg", "post", { health: healthAllUp() });
  ok(up4.ok === false && up4.reason === "toutes-routes-indisponibles",
    "upload : échec total déclaré réussi");
  ok(up4.attempts.length === 3, "upload : 3 tentatives attendues");
  ok(T7.listFailovers().length === 3, "journal : 3 bascules attendues (dont la dernière vers aucune)");

  /* Envoi : B2 seule route disponible -> utilisée, sans bascule. */
  const T8 = loadTri(function () { return Promise.reject(new Error("pas de réseau")); }).api;
  T8.configure({ legs: legsOk() });
  const up5 = await T8.upload(new Blob(["abc"], { type: "image/jpeg" }), "photo.jpg", "post", { health: hOnlyB2 });
  ok(up5.ok === true && up5.storage === "b2", "upload : B2 seule route, non utilisée");
  ok(up5.attempts.length === 1 && up5.failovers.length === 0, "upload B2 seule : bascule à tort");

  /* Envoi : aucune route disponible -> échec immédiat, sans tentative. */
  const hNone = { r2: { available: false, reason: "serveur-500", latencyMs: 0 },
    drive: { available: false, reason: "drive-non-connecte", latencyMs: 0 },
    b2: { available: false, reason: "serveur-503", latencyMs: 0 } };
  const up6 = await T8.upload(new Blob(["abc"], { type: "image/jpeg" }), "photo.jpg", "post", { health: hNone });
  ok(up6.ok === false && up6.reason === "aucune-route" && up6.attempts.length === 0,
    "upload : aucune route, tentative quand même");

  /* uploadDataUrl invalide. */
  const T9 = loadTri(function () { return Promise.reject(new Error("pas de réseau")); }).api;
  const upBad = await T9.uploadDataUrl("pas-une-data-url", "a.jpg", "post");
  ok(upBad.ok === false && upBad.reason === "media-invalide", "uploadDataUrl invalide non rejeté");

  /* Jambe B2 réelle (fetch simulé) : POST FormData, URL en retour, 404 = échec. */
  let b2Posted = null;
  const T10 = loadTri(function (url, opts) {
    if (url.indexOf("/api/xchange/media/b2/upload") !== -1) {
      b2Posted = { url: url, method: opts.method, hasBody: !!opts.body };
      return jsonResponse({ url: "https://b2.example/post/vous/m1-a.jpg", key: "post/vous/m1-a.jpg", size: 42 });
    }
    return jsonResponse({}, 404);
  }).api;
  T10.configure({ legs: { r2: legsOk({ r2: "serveur-500" }).r2,
    drive: legsOk({ drive: "drive-erreur" }).drive } });
  T10.clearFailovers();
  const upB2 = await T10.upload(new Blob(["abc"], { type: "image/jpeg" }), "a.jpg", "post", { health: healthAllUp() });
  ok(upB2.ok === true && upB2.storage === "b2", "upload B2 réel : échec");
  ok(b2Posted && b2Posted.method === "POST" && b2Posted.url.indexOf("/api/xchange/media/b2/upload") !== -1,
    "upload B2 : pas un POST vers la route B2");
  const T10b = loadTri(function () { return jsonResponse({}, 404); }).api;
  T10b.configure({ legs: { r2: legsOk({ r2: "serveur-500" }).r2,
    drive: legsOk({ drive: "drive-erreur" }).drive } });
  const upB2Down = await T10b.upload(new Blob(["abc"], { type: "image/jpeg" }), "a.jpg", "post", { health: healthAllUp() });
  ok(upB2Down.ok === false, "upload B2 en 404 : déclaré réussi");

  /* Lecture : R2 injoignable (HEAD 404) -> Drive, bascule journalisée. */
  const T11 = loadTri(function (url, opts) {
    if ((opts && opts.method) === "HEAD") {
      if (url.indexOf("r2.example") !== -1) return Promise.resolve({ ok: false, status: 404 });
      return Promise.resolve({ ok: true, status: 200 });
    }
    return jsonResponse({}, 404);
  }).api;
  T11.clearFailovers();
  const read1 = await T11.resolveUrl({ locations: [
    { storage: "r2", url: "https://r2.example/post/vous/m1-a.jpg" },
    { storage: "drive", url: "https://drive.google.com/file/d/ABC1234567/view" },
    { storage: "b2", url: "https://b2.example/post/vous/m1-a.jpg" }
  ] });
  ok(read1.ok === true && read1.storage === "drive" && read1.url.indexOf("drive.google.com") !== -1,
    "resolveUrl : bascule lecture R2 -> Drive ratée");
  ok(read1.failovers.length === 1 && read1.failovers[0].from === "r2",
    "resolveUrl : bascule lecture non tracée");
  ok(T11.listFailovers().length === 1 && T11.listFailovers()[0].op === "read",
    "journal : bascule lecture non journalisée");
  const read2 = await T11.resolveUrl({ url: "https://r2.example/post/vous/m1-a.jpg", storage: "r2" });
  ok(read2.ok === false && read2.reason === "lecture-impossible",
    "resolveUrl : emplacement unique injoignable déclaré joignable");
  const read3 = await T11.resolveUrl({});
  ok(read3.ok === false && read3.reason === "aucun-emplacement", "resolveUrl : sans emplacement non rejeté");

  /* Journal : plafond 200, effacement. */
  const T12 = loadTri(function () { return Promise.reject(new Error("pas de réseau")); }).api;
  T12.clearFailovers();
  for (let i = 0; i < 250; i++) T12.logFailover({ op: "upload", from: "r2", to: "drive", reason: "x" });
  ok(T12.listFailovers().length === 200, "journal : plafond 200 non respecté");
  ok(T12.clearFailovers() === true && T12.listFailovers().length === 0, "journal : effacement raté");

  /* Enveloppe : XchanGeStorage enveloppé au chargement, originaux gardés. */
  const storageStub = {
    uploadBlob: function () { return Promise.resolve({ ok: true, url: "https://direct.example/a.jpg", key: "k", size: 1, storage: "r2" }); },
    uploadDataUrl: function () { return Promise.resolve({ ok: true, url: "https://direct.example/a.jpg", key: "k", size: 1, storage: "r2" }); },
    probeStatus: function () { return Promise.resolve({ enabled: true }); },
    statusLine: function () { return "direct"; },
    isEnabled: function () { return true; }
  };
  const T13 = loadTri(function () { return Promise.reject(new Error("pas de réseau")); },
    { XchanGeStorage: storageStub }).api;
  ok(T13.isWrapped() === true, "enveloppe : XchanGeStorage non enveloppé au chargement");
  ok(typeof storageStub.uploadBlobDirect === "function", "enveloppe : original uploadBlob non gardé");
  T13.configure({ legs: legsOk() });
  const upW = await storageStub.uploadBlob(new Blob(["abc"], { type: "image/jpeg" }), "a.jpg", "post");
  ok(upW.ok === true && upW.storage === "r2", "enveloppe : uploadBlob enveloppé non triangulé");
  const direct = await storageStub.uploadBlobDirect(new Blob(["abc"], { type: "image/jpeg" }), "a.jpg", "post");
  ok(direct.url === "https://direct.example/a.jpg", "enveloppe : original non appelable");
  ok(T13.unwrapStorage() === true && T13.isWrapped() === false, "enveloppe : retrait raté");
  const afterUnwrap = await storageStub.uploadBlob(new Blob(["abc"], { type: "image/jpeg" }), "a.jpg", "post");
  ok(afterUnwrap.url === "https://direct.example/a.jpg", "enveloppe : original non restauré");

  /* Opt-out : pas d'enveloppe quand le drapeau est posé. */
  const storageStub2 = { uploadBlob: function () { return Promise.resolve({ ok: true }); } };
  const T14 = loadTri(function () { return Promise.reject(new Error("pas de réseau")); },
    { XchanGeStorage: storageStub2, __FAME_TRIANGULATION_NO_WRAP__: true }).api;
  ok(T14.isWrapped() === false, "opt-out : enveloppe appliquée malgré le drapeau");
  ok(typeof storageStub2.uploadBlobDirect === "undefined", "opt-out : original touché");

  console.log("test-xchange-triangulation : " + n + "/" + n + " OK");
})().catch(function (err) { console.error(err); process.exit(1); });
