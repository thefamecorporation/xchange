#!/usr/bin/env node
/* XchanGe — Google Drive, coffre froid 100 Go : tests v1.4.0 (8 déc. 2026, Steve).
   Le Drive XchanGe (100 Go, 4tedybear@gmail.com) est le coffre froid :
   originaux, archives ZIP, sauvegardes. Le SITE ne garde que la version
   compressée ; c'est le DRIVE qui garde les originaux (règle de Steve,
   8 déc. 2026, 20 h 38 — elle remplace la règle v1.3.0 « l'original
   n'est jamais envoyé »). Compte Google Drive désigné pour XchanGe :
   4tedybear@gmail.com (Steve, 8 déc. 2026) — pré-rempli par login_hint,
   affiché dans le panneau. La connexion OAuth elle-même doit être faite
   par Steve, dans le navigateur, avec ce compte.
   Usage : node tests/test-xchange-drive.js
   - config serveur (clientId public) ; 404 = Drive désactivé ;
   - OAuth GIS, portée drive.file seulement, jeton en mémoire seulement
     (jamais dans localStorage, jamais dans une URL) ;
   - dossier « XchanGe », copie de l'original (coffre froid),
     version réduite (uploadCompressed, blob déjà réduit),
     déconnexion = révocation. */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const vm = require("vm");
const { MiniDocument, MiniStorage } = require("../../xchange-profil-recherche-banniere/tests/mini-dom");

const ROOT = path.join(__dirname, "..");

let n = 0;
function ok(cond, msg) { n++; assert(cond, msg); }

const driveJs = fs.readFileSync(path.join(ROOT, "assets", "js", "xchange-drive.js"), "utf8");

/* --- 1. Statique : portée minimale, jeton jamais stocké, bonnes routes. --- */
ok(driveJs.includes("https://www.googleapis.com/auth/drive.file"), "Drive : portée drive.file absente");
ok(!driveJs.includes("auth/drive\"") && !driveJs.includes("auth/drive'"),
  "Drive : portée large (drive complet) présente — refusée");
ok(driveJs.includes("/api/xchange/drive/config"), "Drive : route config absente");
ok(driveJs.includes("accounts.google.com/gsi/client"), "Drive : GIS absent");
ok(driveJs.includes("mémoire seulement"), "Drive : le jeton en mémoire seulement n'est pas documenté");
ok(driveJs.includes("oauth2.googleapis.com/revoke"), "Drive : révocation absente");
ok(driveJs.includes("XchanGe"), "Drive : nom du dossier absent");
ok(driveJs.includes("4tedybear@gmail.com"), "Drive : compte désigné 4tedybear@gmail.com absent");
ok(driveJs.includes("login_hint"), "Drive : login_hint (compte pré-rempli) absent");
ok(!/localStorage\.setItem\([^)]*_token/.test(driveJs), "Drive : le jeton est stocké");
ok(driveJs.includes('storeSet(BACKUPS_KEY'), "Drive : les sauvegardes (liens seulement) ne sont pas enregistrées");

/* --- 2. Module en machine virtuelle. --- */
function loadDrive(fetchStub, withGoogle) {
  const storage = new MiniStorage();
  const doc = new MiniDocument();
  const sandbox = {
    console: console, setTimeout: setTimeout, Date: Date, Promise: Promise,
    JSON: JSON, Math: Math, Blob: Blob, URL: URL,
    module: { exports: {} }, document: doc, fetch: fetchStub,
    localStorage: storage
  };
  sandbox.window = sandbox;
  sandbox.window.localStorage = storage;
  sandbox.window.google = withGoogle || undefined;
  vm.createContext(sandbox);
  vm.runInContext(driveJs, sandbox, { filename: "xchange-drive.js" });
  return { api: sandbox.module.exports, sandbox: sandbox, storage: storage, doc: doc };
}
function jsonResponse(obj, status) {
  return Promise.resolve({ ok: (status || 200) < 300, status: status || 200,
    json: function () { return Promise.resolve(obj); } });
}

(async function () {
  const { api: D } = loadDrive(function () { return Promise.reject(new Error("pas de réseau")); });
  ok(D.VERSION === "1.4.0", "version ≠ 1.4.0");
  ok(D.DRIVE_QUOTA_BYTES === 100 * 1024 * 1024 * 1024, "quota ≠ 100 Go");
  ok(D.COLD_VAULT_BUDGETS.original === 60 * 1024 * 1024 * 1024, "budget originaux ≠ 60 Go");
  ok(D.COLD_VAULT_BUDGETS.zip === 25 * 1024 * 1024 * 1024, "budget ZIP ≠ 25 Go");
  ok(D.COLD_VAULT_BUDGETS.backup === 15 * 1024 * 1024 * 1024, "budget sauvegardes ≠ 15 Go");
  ok(D.DRIVE_ACCOUNT === "4tedybear@gmail.com", "compte Drive désigné ≠ 4tedybear@gmail.com");
  ok(D.DRIVE_SCOPE === "https://www.googleapis.com/auth/drive.file", "portée ≠ drive.file");
  ok(D.folderQuery("XchanGe").indexOf("application/vnd.google-apps.folder") !== -1,
    "folderQuery : filtre dossier absent");
  ok(D.folderQuery("XchanGe").indexOf("trashed = false") !== -1, "folderQuery : corbeille non exclue");
  const meta = D.driveFileMetadata("photo.jpg", "image/jpeg", "folder123");
  ok(meta.name === "photo.jpg" && meta.parents[0] === "folder123", "driveFileMetadata");
  ok(D.isDriveId("1AbCdefGhIjKlMnOpQrStUv"), "isDriveId valide rejeté");
  ok(!D.isDriveId("court"), "isDriveId court accepté");
  ok(D.driveViewLink("ABC123").indexOf("drive.google.com/file/d/ABC123/view") !== -1, "driveViewLink");
  ok(D.listBackups().length === 0, "listBackups non vide au départ");
  ok(D.isConnected() === false, "isConnected sans jeton");

  /* Config : 404 = désactivé ; valide = activé. */
  const c404 = loadDrive(function () { return jsonResponse({}, 404); });
  const cfg404 = await c404.api.getConfig();
  ok(cfg404.enabled === false, "config 404 : Drive déclaré activé");
  const cOk = loadDrive(function (url) {
    ok(url.indexOf("/api/xchange/drive/config") !== -1, "config : mauvaise URL");
    return jsonResponse({ enabled: true, clientId: "123-abc.apps.googleusercontent.com", folderName: "XchanGe" });
  });
  const cfgOk = await cOk.api.getConfig();
  ok(cfgOk.enabled === true && cfgOk.clientId.indexOf("apps.googleusercontent.com") !== -1,
    "config valide rejetée");

  /* Connexion GIS : jeton en mémoire, jamais dans localStorage. */
  let tokenClient = null;
  const googleStub = { accounts: { oauth2: { initTokenClient: function (opts) {
    tokenClient = opts;
    return { requestAccessToken: function () {
      opts.callback({ access_token: "ya29.test-token-secret", expires_in: 3600 });
    } };
  } } } };
  const conn = loadDrive(function (url) {
    return jsonResponse({ enabled: true, clientId: "123-abc.apps.googleusercontent.com" });
  }, googleStub);
  ok(tokenClient === null, "GIS initialisé avant la connexion");
  await conn.api.connect();
  ok(conn.api.isConnected() === true, "connect : non connecté après callback");
  ok(tokenClient.scope === "https://www.googleapis.com/auth/drive.file",
    "connect : mauvaise portée OAuth : " + tokenClient.scope);
  ok(tokenClient.login_hint === "4tedybear@gmail.com",
    "connect : login_hint ≠ 4tedybear@gmail.com : " + tokenClient.login_hint);
  const stored = JSON.stringify(conn.storage._store || {});
  ok(stored.indexOf("ya29.test-token-secret") === -1,
    "connect : le jeton a fuité dans localStorage");
  await conn.api.disconnect();
  ok(conn.api.isConnected() === false, "disconnect : toujours connecté");

  /* Copie de la version RÉDUITE (v1.3.0, gardée en v1.4.0) : le blob
     déjà réduit part sur Drive ; l'enregistrement porte compressed:true
     et kind "compressed". uploadOriginal, lui, envoie l'original en
     coffre froid (v1.4.0) — ce n'est plus un alias historique. */
  let driveCalls = [];
  const up = loadDrive(function (url, opts) {
    driveCalls.push(url);
    if (url.indexOf("/api/xchange/drive/config") !== -1) {
      return jsonResponse({ enabled: true, clientId: "123-abc.apps.googleusercontent.com" });
    }
    if (url.indexOf("drive/v3/files?q=") !== -1) {
      return jsonResponse({ files: [] }); /* dossier absent : il sera créé */
    }
    if (url === "https://www.googleapis.com/drive/v3/files" && opts.method === "POST") {
      return jsonResponse({ id: "folderXYZ" });
    }
    if (url.indexOf("upload/drive/v3/files") !== -1) {
      return jsonResponse({ id: "fileABC", name: "photo.webp",
        webViewLink: "https://drive.google.com/file/d/fileABC/view" });
    }
    return jsonResponse({}, 404);
  }, googleStub);
  await up.api.connect();
  const file = new Blob(["version-reduite-bytes"], { type: "image/webp" });
  file.name = "photo.webp";
  file.arrayBuffer = function () { return Promise.resolve(new TextEncoder().encode("version-reduite-bytes").buffer); };
  const res = await up.api.uploadCompressed(file, { kind: "post" });
  ok(res.ok === true && res.id === "fileABC", "uploadCompressed : échec");
  ok(res.link.indexOf("drive.google.com/file/d/fileABC/view") !== -1, "uploadCompressed : lien absent");
  const backups = up.api.listBackups();
  ok(backups.length === 1 && backups[0].id === "fileABC", "uploadCompressed : sauvegarde non enregistrée");
  ok(backups[0].compressed === true, "uploadCompressed : l'enregistrement ne porte pas compressed:true");
  ok(backups[0].kind === "compressed", "uploadCompressed : kind ≠ compressed");
  ok(JSON.stringify(backups).indexOf("ya29.") === -1, "sauvegarde : jeton présent");
  const resOrig = await up.api.uploadOriginal(file, { kind: "original" });
  ok(resOrig.ok === true, "uploadOriginal (original, coffre froid) : échec");
  const backsOrig = up.api.listBackups();
  ok(backsOrig[0].kind === "original" && backsOrig[0].vault === "froid",
    "uploadOriginal : kind original / coffre froid non enregistré");
  ok(driveCalls.some(function (u) { return u.indexOf("drive/v3/files?q=") !== -1; }),
    "uploadCompressed : recherche du dossier absente");

  /* Panneau : Drive désactivé = bouton désactivé + message clair. */
  const panel = loadDrive(function () { return jsonResponse({}, 404); });
  const container = panel.doc.createElement("div");
  panel.doc.body.appendChild(container);
  ok(panel.api.mountPanel(container) === true, "mountPanel : échec");
  await new Promise(function (r) { setTimeout(r, 50); });
  ok(container.innerHTML.indexOf("Connecter Google Drive") !== -1,
    "panneau : bouton Connecter absent");
  const btn = container.querySelector("button");
  ok(btn && btn.disabled === true, "panneau : bouton actif alors que Drive est désactivé");
  ok(container.innerHTML.indexOf("pas encore activé") !== -1,
    "panneau : message « pas encore activé » absent");
  ok(container.innerHTML.indexOf("4tedybear@gmail.com") !== -1,
    "panneau : compte désigné 4tedybear@gmail.com absent");
  ok(container.innerHTML.indexOf("Coffre froid") !== -1,
    "panneau : « Coffre froid » absent");
  ok(container.innerHTML.indexOf("100 Go") !== -1,
    "panneau : « 100 Go » absent");
  ok(container.innerHTML.indexOf("jamais l'original") !== -1,
    "panneau : « le site ne garde que le compressé, jamais l'original » absent");

  console.log("test-xchange-drive : " + n + "/" + n + " OK");
})().catch(function (err) { console.error(err); process.exit(1); });
