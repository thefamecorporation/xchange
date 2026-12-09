#!/usr/bin/env node
/* XchanGe — Drive coffre froid 100 Go : tests v1.4.0 (8 déc. 2026, Steve).
   La boîte XchanGe a maintenant 100 Go disponibles (compte
   4tedybear@gmail.com) : le Drive est le coffre froid — originaux,
   archives ZIP, sauvegardes — avec compression maximale avant envoi.
   Le SITE ne garde que le compressé ; c'est le DRIVE qui garde les
   originaux. Règles vérifiées ici :
   - quota 100 Go, budgets 60 Go originaux / 25 Go ZIP / 15 Go sauvegardes,
     alerte à 80 % ;
   - estimation de capacité à partir des ratios MESURÉS (photo 7,03x,
     vidéo 6,50x, audio 6,07x, texte 10,04x) : ~27 380 photos, ~4 314 clips
     1080p 10 s (~12,0 h), ~6 898 titres WAV (~345 h) en originaux ;
     triangle R2 + Drive + B2 ≈ 232 Go d'originaux équivalents ;
   - uploadCompressed / backupCompressed (v1.3.0, gardés : le blob réduit
     que l'appelant a déjà compressé) et compressThenUpload (v1.4.0 :
     compresse d'abord, n'envoie que si plus petit) ;
   - uploadBackup (kind "backup", budget sauvegardes) ;
   - OAuth inchangé : portée drive.file seulement, jeton en mémoire
     seulement, login_hint 4tedybear@gmail.com, aucun identifiant
     client inventé.
   Usage : node tests/test-xchange-drive-100go.js */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const vm = require("vm");
const { MiniDocument, MiniStorage } = require("../../xchange-profil-recherche-banniere/tests/mini-dom");

const driveJs = fs.readFileSync(path.join(__dirname, "..", "assets", "js", "xchange-drive.js"), "utf8");

let n = 0;
function ok(cond, msg) { n++; assert(cond, msg); }

const GO = 1024 * 1024 * 1024;

/* --- 1. Statique : version, quota, budgets, OAuth inchangé. --- */
ok(driveJs.includes('var VERSION = "1.4.0"'), "version ≠ 1.4.0");
ok(driveJs.includes("100 * 1024 * 1024 * 1024"), "quota 100 Go absent");
ok(driveJs.includes("4tedybear@gmail.com"), "compte désigné absent");
ok(driveJs.includes("https://www.googleapis.com/auth/drive.file"), "portée drive.file absente");
ok(!driveJs.includes('auth/drive"') && !driveJs.includes("auth/drive'"),
  "portée large (drive complet) présente — refusée");
ok(driveJs.includes("login_hint"), "login_hint absent");
ok(driveJs.includes("mémoire seulement"), "jeton en mémoire seulement non documenté");
ok(!driveJs.includes("apps.googleusercontent.com"),
  "identifiant client inventé/codé en dur — le clientId vient du serveur");
ok(driveJs.includes("coffre froid") || driveJs.includes("Coffre froid"), "coffre froid absent");
ok(driveJs.includes("60 * 1024 * 1024 * 1024"), "budget originaux 60 Go absent");
ok(driveJs.includes("25 * 1024 * 1024 * 1024"), "budget ZIP 25 Go absent");
ok(driveJs.includes("15 * 1024 * 1024 * 1024"), "budget sauvegardes 15 Go absent");
ok(driveJs.includes("backupCompressed"), "backupCompressed absent");
ok(driveJs.includes("uploadCompressed"), "uploadCompressed absent");
ok(driveJs.includes("compressThenUpload"), "compressThenUpload absent");
ok(driveJs.includes("uploadBackup"), "uploadBackup absent");
ok(driveJs.includes("estimateCapacity"), "estimateCapacity absent");
ok(driveJs.includes("coldVaultStatus"), "coldVaultStatus absent");

/* --- 2. Module en machine virtuelle. --- */
function loadDrive(fetchStub, extra) {
  const storage = new MiniStorage();
  const doc = new MiniDocument();
  const sandbox = {
    console: console, setTimeout: setTimeout, Date: Date, Promise: Promise,
    JSON: JSON, Math: Math, Blob: Blob, File: File, URL: URL,
    module: { exports: {} }, document: doc, fetch: fetchStub,
    localStorage: storage
  };
  sandbox.window = sandbox;
  sandbox.window.localStorage = storage;
  if (extra) Object.assign(sandbox, extra);
  if (extra && extra.windowExtra) Object.assign(sandbox.window, extra.windowExtra);
  vm.createContext(sandbox);
  vm.runInContext(driveJs, sandbox, { filename: "xchange-drive.js" });
  return { api: sandbox.module.exports, sandbox: sandbox, storage: storage, doc: doc };
}
function jsonResponse(obj, status) {
  return Promise.resolve({ ok: (status || 200) < 300, status: status || 200,
    json: function () { return Promise.resolve(obj); } });
}
/* fetch simulé : config OK, dossier absent puis créé, envoi OK. */
function driveFetchStub() {
  return function (url) {
    if (String(url).indexOf("/api/xchange/drive/config") !== -1) {
      return jsonResponse({ enabled: true, clientId: "id-serveur.apps.googleusercontent.com", folderName: "XchanGe" });
    }
    if (String(url).indexOf("/drive/v3/files?q=") !== -1) {
      return jsonResponse({ files: [] });
    }
    return jsonResponse({ id: "folder1" });
  };
}
function uploadFetchStub(seen) {
  const base = driveFetchStub();
  return function (url, opts) {
    if (String(url).indexOf("/upload/drive/v3/files") !== -1) {
      seen.push({ url: String(url), body: opts && opts.body });
      return jsonResponse({ id: "fileABC", name: "photo.jpg", webViewLink: "https://drive.google.com/file/d/fileABC/view" });
    }
    return base(url, opts);
  };
}
const googleStub = { accounts: { oauth2: { initTokenClient: function (opts) {
  return { requestAccessToken: function () {
    opts.callback({ access_token: "<redacted>", expires_in: 3600 });
  } };
} } } };

function connectApi(seen, extra) {
  const h = loadDrive(uploadFetchStub(seen || []), extra);
  h.api.__testGoogle = googleStub;
  return h;
}
async function connectedApi(seen, extra) {
  const h = loadDrive(uploadFetchStub(seen || []), extra);
  h.sandbox.window.google = googleStub;
  await h.api.connect();
  return h;
}
function makeFile(name, type, size) {
  const b = new Blob([new Uint8Array(size)], { type: type });
  b.name = name;
  return b;
}

(async function () {
  const { api: D } = loadDrive(function () { return Promise.reject(new Error("pas de réseau")); });
  ok(D.VERSION === "1.4.0", "VERSION ≠ 1.4.0");
  ok(D.DRIVE_QUOTA_BYTES === 100 * GO, "DRIVE_QUOTA_BYTES ≠ 100 Go : " + D.DRIVE_QUOTA_BYTES);
  ok(D.COLD_VAULT_BUDGETS.original === 60 * GO, "budget originaux ≠ 60 Go");
  ok(D.COLD_VAULT_BUDGETS.zip === 25 * GO, "budget ZIP ≠ 25 Go");
  ok(D.COLD_VAULT_BUDGETS.backup === 15 * GO, "budget sauvegardes ≠ 15 Go");
  ok(D.COLD_VAULT_WARN_PCT === 80, "seuil d'alerte ≠ 80 %");
  ok(D.DRIVE_ACCOUNT === "4tedybear@gmail.com", "compte ≠ 4tedybear@gmail.com");
  ok(D.DRIVE_SCOPE === "https://www.googleapis.com/auth/drive.file", "portée ≠ drive.file");
  ok(D.MEASURED_RATIOS.photo === 7.03, "ratio photo ≠ 7,03");
  ok(D.MEASURED_RATIOS.video === 6.50, "ratio vidéo ≠ 6,50");
  ok(D.MEASURED_RATIOS.audio === 6.07, "ratio audio ≠ 6,07");
  ok(typeof D.uploadCompressed === "function", "uploadCompressed non exporté");
  ok(typeof D.backupCompressed === "function", "backupCompressed non exporté");
  ok(typeof D.compressThenUpload === "function", "compressThenUpload non exporté");
  ok(typeof D.uploadBackup === "function", "uploadBackup non exporté");
  ok(typeof D.coldVaultStatus === "function", "coldVaultStatus non exporté");
  ok(typeof D.estimateCapacity === "function", "estimateCapacity non exporté");
  ok(D.formatBytes(100 * GO) === "100.0 Go", "formatBytes 100 Go : " + D.formatBytes(100 * GO));
  ok(D.formatBytes(1500 * 1024 * 1024) === "1.5 Go", "formatBytes 1,5 Go");
  ok(D.budgetFor("original") === 60 * GO, "budgetFor original");
  ok(D.budgetFor("zip") === 25 * GO, "budgetFor zip");
  ok(D.budgetFor("backup") === 15 * GO, "budgetFor backup");
  ok(D.budgetFor("compressed") === 60 * GO, "budgetFor compressed → originaux");
  ok(D.budgetFor("post") === 60 * GO, "budgetFor post → originaux");
  const meta = D.driveFileMetadata("photo.jpg", "image/jpeg", "folder123", "original");
  ok(meta.appProperties && meta.appProperties.xchangeKind === "original", "metadata : kind original absent");
  ok(meta.appProperties.xchangeVault === "froid", "metadata : coffre froid absent");

  /* --- 3. Estimation de capacité à 100 Go (ratios mesurés). --- */
  const cap = D.estimateCapacity(100 * GO);
  ok(cap.quotaBytes === 100 * GO, "capacité : quota");
  ok(cap.originaux.photos === 27380, "capacité : photos originales ≠ 27 380 : " + cap.originaux.photos);
  ok(cap.originaux.clips10s === 4314, "capacité : clips ≠ 4 314 : " + cap.originaux.clips10s);
  ok(cap.originaux.heuresVideo1080p === 12.0, "capacité : heures vidéo ≠ 12,0 : " + cap.originaux.heuresVideo1080p);
  ok(cap.originaux.titresWav === 6898, "capacité : titres WAV ≠ 6 898 : " + cap.originaux.titresWav);
  ok(cap.originaux.heuresAudioWav === 345, "capacité : heures audio ≠ 345 : " + cap.originaux.heuresAudioWav);
  ok(cap.compresses.photos === 188710, "capacité : photos compressées ≠ 188 710 : " + cap.compresses.photos);
  ok(cap.compresses.clips10s === 27494, "capacité : clips compressés ≠ 27 494 : " + cap.compresses.clips10s);
  ok(cap.compresses.heuresVideo720p === 76.4, "capacité : heures 720p ≠ 76,4");
  ok(cap.compresses.titresOpus === 41053, "capacité : titres Opus ≠ 41 053 : " + cap.compresses.titresOpus);
  ok(cap.compresses.heuresAudioOpus === 2053, "capacité : heures Opus ≠ 2 053 : " + cap.compresses.heuresAudioOpus);
  ok(cap.triangleEffectifGo === 232, "capacité : triangle effectif ≠ 232 Go : " + cap.triangleEffectifGo);
  ok(cap.rows.length === 3 && cap.rows[0].ratio === 7.03, "capacité : lignes détaillées");
  const capDefaut = D.estimateCapacity();
  ok(capDefaut.quotaBytes === 100 * GO, "estimateCapacity() sans argument → 100 Go");

  /* --- 4. Coffre froid vide, puis comptage local après envois. --- */
  const v0 = D.coldVaultStatus();
  ok(v0.usedBytes === 0 && v0.remainingBytes === 100 * GO, "coffre vide");
  ok(v0.usedPct === 0 && v0.warn === false, "coffre vide : alerte");
  ok(v0.localOnly === true, "coffre : comptage local non signalé");
  ok(v0.budgets.length === 3, "coffre : 3 budgets");

  /* --- 5. Original en coffre froid : bytes + kind enregistrés. --- */
  const seen = [];
  const h = await connectedApi(seen);
  ok(h.api.isConnected() === true, "connexion GIS");
  const orig = makeFile("photo.jpg", "image/jpeg", 4000000);
  const rOrig = await h.api.backupOriginal(orig, { kind: "post" });
  ok(rOrig.ok === true && rOrig.id === "fileABC", "backupOriginal : échec");
  const backs = h.api.listBackups();
  ok(backs.length === 1 && backs[0].bytes === 4000000, "backupOriginal : octets non enregistrés");
  ok(backs[0].vault === "froid", "backupOriginal : coffre froid non enregistré");
  const v1 = h.api.coldVaultStatus();
  ok(v1.usedBytes === 4000000, "coffre : usage ≠ 4 Mo après original");
  ok(v1.budgets[0].usedBytes === 4000000, "coffre : budget originaux ≠ 4 Mo");

  /* --- 6. Version compressée : blob déjà réduit (v1.3.0, gardé),
     et compresser-d'abord (v1.4.0). --- */
  const reduced = makeFile("photo.webp", "image/webp", 570000);
  const seen2 = [];
  const h2 = await connectedApi(seen2);
  const rComp = await h2.api.uploadCompressed(reduced, { kind: "post" });
  ok(rComp.ok === true, "uploadCompressed : échec");
  const backs2 = h2.api.listBackups();
  ok(backs2.length === 1 && backs2[0].kind === "compressed" && backs2[0].compressed === true,
    "uploadCompressed : enregistrement kind compressed absent");
  ok(backs2[0].bytes === 570000, "uploadCompressed : octets ≠ 570 000");
  /* backupCompressed = alias d'arrière-plan (publier l'appelle). */
  const rBack = await h2.api.backupCompressed(reduced, { kind: "post" });
  ok(rBack.ok === true, "backupCompressed : échec");
  /* compressThenUpload : compresse l'original, n'envoie que si plus petit. */
  const compStub = { compress: function (file) {
    const small = new Blob([new Uint8Array(570000)], { type: "image/webp" });
    return Promise.resolve({ blob: small, name: file.name, type: "image/webp",
      originalBytes: file.size, compressedBytes: 570000, savedPct: 86, compressed: true, reason: "ok" });
  } };
  const seen2b = [];
  const h2b = await connectedApi(seen2b, { windowExtra: { XchanGeCompression: compStub } });
  const rCtu = await h2b.api.compressThenUpload(orig, { kind: "post" });
  ok(rCtu.ok === true && rCtu.compressed === true, "compressThenUpload : échec");
  ok(rCtu.savedPct === 86, "compressThenUpload : gain ≠ 86 %");
  const backs2b = h2b.api.listBackups();
  ok(backs2b.length === 1 && backs2b[0].kind === "compressed" && backs2b[0].compressed === true,
    "compressThenUpload : enregistrement kind compressed absent");
  ok(backs2b[0].originalBytes === 4000000, "compressThenUpload : taille originale non enregistrée");
  /* Compresseur qui ne gagne rien : rien n'est envoyé, jamais grossi. */
  const compNoGain = { compress: function (file) {
    return Promise.resolve({ blob: file, name: file.name, type: file.type,
      originalBytes: file.size, compressedBytes: file.size, savedPct: 0, compressed: false, reason: "inchange" });
  } };
  const seen3 = [];
  const h3 = await connectedApi(seen3, { windowExtra: { XchanGeCompression: compNoGain } });
  const rNoGain = await h3.api.compressThenUpload(orig, { kind: "post" });
  ok(rNoGain.ok === false && rNoGain.reason === "pas-plus-petit", "compressThenUpload : fichier non réduit envoyé");
  ok(seen3.length === 0, "compressThenUpload : envoi Drive malgré pas-plus-petit");
  /* Sans compresseur : raison claire, rien d'envoyé. */
  const seen4 = [];
  const h4 = await connectedApi(seen4);
  const rNoComp = await h4.api.compressThenUpload(orig, { kind: "post" });
  ok(rNoComp.ok === false && rNoComp.reason === "compression-non-disponible",
    "compressThenUpload sans compresseur : mauvaise raison");
  ok(seen4.length === 0, "compressThenUpload sans compresseur : envoi quand même");

  /* --- 7. Sauvegarde : kind backup, budget 15 Go. --- */
  const seen5 = [];
  const h5 = await connectedApi(seen5);
  const snap = makeFile("sauvegarde-2026-12-08.json", "application/json", 612000);
  const rBak = await h5.api.uploadBackup(snap, {});
  ok(rBak.ok === true, "uploadBackup : échec");
  const backs5 = h5.api.listBackups();
  ok(backs5.length === 1 && backs5[0].kind === "backup", "uploadBackup : kind backup absent");
  const v5 = h5.api.coldVaultStatus();
  ok(v5.budgets[2].usedBytes === 612000, "coffre : budget sauvegardes ≠ 612 Ko");

  /* --- 8. ZIP sans FameZip : rien d'envoyé. --- */
  const seen6 = [];
  const h6 = await connectedApi(seen6);
  const rZip = await h6.api.prepareZipUpload([orig], {});
  ok(rZip.ok === false && rZip.reason === "zip-non-disponible", "prepareZipUpload sans FameZip");

  /* --- 9. Panneau : mention coffre froid 100 Go + usage. --- */
  const h7 = loadDrive(driveFetchStub());
  const container = h7.doc.createElement("div");
  ok(h7.api.mountPanel(container) === true, "mountPanel");
  const html = container.innerHTML || "";
  const text = (container.textContent !== undefined ? container.textContent : html);
  ok((text + html).indexOf("100 Go") !== -1, "panneau : 100 Go absent");
  ok((text + html).indexOf("60 Go") !== -1, "panneau : budget 60 Go absent");

  console.log("test-xchange-drive-100go : " + n + "/" + n + " OK (v1.4.0, coffre froid 100 Go)");
})().catch(function (e) { console.error("ÉCHEC après " + n + " assertions :", e); process.exit(1); });
