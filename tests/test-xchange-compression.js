#!/usr/bin/env node
/* XchanGe — Compression automatique avant envoi : tests (8 déc. 2026, Steve).
   Analyse avant envoi (type, taille, dimensions, durée, qualité) +
   images réduites/redimensionnées/compressées, vidéos recompressées,
   audio compressé — avec une bonne qualité visible. L'original n'est
   JAMAIS stocké, ni sur XchanGe ni sur Google Drive : seule la version
   réduite part vers R2 (ou le stockage local) et seule la version
   réduite part vers Drive (backupCompressed, v1.1.0/v1.3.0 — la règle
   « Drive garde l'original » est remplacée).
   v2.0.0 (8 déc. 2026, Steve — chantier B/3) : même moteur que
   fame-compression.js v2.0.0 (16 sites) + ZIP pour les lots, gain affiché
   avant/après à chaque envoi. AUCUN plafond d'envoi.
   Usage : node tests/test-xchange-compression.js */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const PAGES = path.join(ROOT, "..", "xchange-pages", "pages");

let n = 0;
function ok(cond, msg) { n++; assert(cond, msg); }

const compJs = fs.readFileSync(path.join(PAGES, "assets/js/xchange-compression.js"), "utf8");
const publierJs = fs.readFileSync(path.join(PAGES, "assets/js/xchange-publier.js"), "utf8");
const profileJs = fs.readFileSync(path.join(PAGES, "assets/js/xchange-profile-edit.js"), "utf8");
const fameJs = fs.readFileSync(path.join(PAGES, "assets/js/fame.js"), "utf8");
const storageJs = fs.readFileSync(path.join(PAGES, "assets/js/xchange-storage.js"), "utf8");

/* --- 1. Statique : casse de la marque, ordre du pipeline, original protégé. --- */
ok(!/Xchange|XChange/.test(compJs), "compression : casse « Xchange » / « XChange » présente");
ok(!/(^|[^A-Za-z])XCHANGE([^A-Za-z]|$)/.test(compJs), "compression : « XCHANGE » en mot entier présent");
ok(compJs.includes("L'ORIGINAL N'EST JAMAIS STOCKÉ SUR XCHANGe") ||
   compJs.toLowerCase().includes("l'original n'est jamais stocké"),
  "compression : la règle « original jamais stocké » n'est pas documentée");
ok(publierJs.includes("XchanGeCompression"), "publier : compression non branchée");
ok(publierJs.includes("comp.compress(file, \"post\")") || publierJs.includes("comp.compress(file, 'post')"),
  "publier : la compression n'est pas appelée avant l'envoi");
ok(publierJs.indexOf("XchanGeCompression") < publierJs.indexOf("uploadBlob"),
  "publier : la compression n'est pas avant l'envoi R2");
ok(publierJs.includes("data-publish-audio"), "publier : bouton Audio absent de la feuille");
ok(publierJs.includes('makePicker("audio/*")'), "publier : sélecteur audio absent");
ok(fameJs.includes("post-media-audio"), "fil : rendu audio absent");
ok(profileJs.includes("post-media-audio"), "profil : rendu audio absent");
ok(profileJs.includes("prepareProfilePhoto"), "profil : photo via compression absente");
ok(profileJs.includes("comp.compress(file, kind)"), "profil : la compression n'est pas appelée");
ok(publierJs.includes("drive.backupCompressed"), "publier : la copie Drive compressée absente");
ok(!publierJs.includes("backupOriginal(file"), "publier : l'original partirait vers Drive");
ok(publierJs.includes("comp.analyzeFile(file)"), "publier : l'analyse avant envoi absente");
ok(publierJs.includes("if (c.compressed) backup(payload, fname)"),
  "publier : la copie Drive n'est pas limitée aux fichiers vraiment réduits");
ok(profileJs.includes("comp.analyzeFile(file"), "profil : l'analyse avant envoi absente");
ok(profileJs.includes("comp.gainLine(c.originalBytes, c.compressedBytes)"),
  "profil : le gain avant/après absent");
for (const page of ["fil.html", "profils.html", "messagerie.html", "stories.html",
  "tarifs.html", "publicites.html", "pages.html", "groupes.html", "evenements.html", "portails.html"]) {
  const html = fs.readFileSync(path.join(PAGES, page), "utf8");
  ok(html.includes('assets/js/xchange-compression.js'), page + " : script compression absent");
  ok(html.indexOf("xchange-compression.js") < html.indexOf("xchange-storage.js"),
    page + " : compression chargée après le stockage");
}

/* --- 2. Module en machine virtuelle (sans canvas : repli « non-supporte »). --- */
function loadCompression() {
  const sandbox = {
    console: console, setTimeout: setTimeout, clearTimeout: clearTimeout,
    Date: Date, Promise: Promise, JSON: JSON, Math: Math, Blob: Blob,
    module: { exports: {} }, window: undefined, document: undefined
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(compJs, sandbox, { filename: "xchange-compression.js" });
  return sandbox.module.exports;
}

(async function () {
  const C = loadCompression();
  ok(C.VERSION === "2.0.0", "version ≠ 2.0.0");
  ok(typeof C.analyzeFile === "function", "analyzeFile absent");
  ok(typeof C.analysisLine === "function", "analysisLine absent");
  ok(typeof C.gainLine === "function", "gainLine absent");
  ok(typeof C.formatDuration === "function", "formatDuration absent");
  ok(typeof C.estimateCompressedBytes === "function", "estimateCompressedBytes absent");

  /* Dimensions cibles : jamais d'agrandissement, proportions gardées. */
  let d = C.targetDimensions(4000, 3000, 1600);
  ok(d.width === 1600 && d.height === 1200, "targetDimensions paysage : " + JSON.stringify(d));
  d = C.targetDimensions(1000, 4000, 1600);
  ok(d.width === 400 && d.height === 1600, "targetDimensions portrait : " + JSON.stringify(d));
  d = C.targetDimensions(800, 600, 1600);
  ok(d.width === 800 && d.height === 600 && d.scale === 1, "targetDimensions petit : agrandi !");
  d = C.targetDimensions(1920, 1080, 1280);
  ok(d.width === 1280 && d.height === 720, "targetDimensions vidéo 1080p : " + JSON.stringify(d));

  /* Presets : bonne qualité visible, pas de destruction. */
  ok(C.PRESETS.post.maxPx === 1600 && C.PRESETS.post.quality === 0.80, "preset post");
  ok(C.PRESETS.photo.maxPx === 512, "preset photo");
  ok(C.PRESETS.cover.maxPx === 1600, "preset couverture");
  ok(C.VIDEO_MAX_W === 1280 && C.VIDEO_MAX_H === 720, "preset vidéo ≠ 720p");
  ok(C.VIDEO_BITRATE === 2500000, "débit vidéo ≠ 2,5 Mb/s");
  ok(C.AUDIO_BITRATE === 96000, "débit audio ≠ 96 kb/s");
  ok(C.MAX_VIDEO_BYTES_R2 === 100 * 1024 * 1024, "limite vidéo R2 ≠ 100 Mo");

  /* Helpers : types, noms, format. */
  ok(C.typeOfFile({ type: "image/png" }) === "image", "typeOfFile image");
  ok(C.typeOfFile({ type: "video/mp4" }) === "video", "typeOfFile vidéo");
  ok(C.typeOfFile({ type: "audio/mpeg" }) === "audio", "typeOfFile audio");
  ok(C.typeOfFile({ type: "application/pdf" }) === "other", "typeOfFile autre");
  ok(C.newName("photo.JPG", "webp") === "photo.webp", "newName");
  ok(C.newName("sans-extension", "webm") === "sans-extension.webm", "newName sans extension");
  ok(C.formatBytes(5 * 1024 * 1024) === "5.0 Mo", "formatBytes");
  ok(C.supportsCanvas() === false, "supportsCanvas vrai sans document (Node)");

  /* Sans navigateur : la compression ne bloque jamais la publication —
     l'original est renvoyé tel quel, marqué non compressé. */
  const img = new Blob(["x".repeat(1000)], { type: "image/jpeg" });
  img.name = "photo.jpg";
  const rImg = await C.compress(img, "post");
  ok(rImg.compressed === false && rImg.blob === img, "compress image sans canvas : original perdu");
  ok(rImg.reason === "non-supporte", "compress image sans canvas : mauvaise raison : " + rImg.reason);
  ok(rImg.originalBytes === 1000 && rImg.compressedBytes === 1000, "compress image : compteurs faux");
  const vid = new Blob(["x".repeat(5000)], { type: "video/mp4" });
  vid.name = "clip.mp4";
  const rVid = await C.compress(vid, "post");
  ok(rVid.compressed === false && rVid.blob === vid, "compress vidéo sans navigateur : original perdu");
  const aud = new Blob(["x".repeat(2000)], { type: "audio/mpeg" });
  aud.name = "voix.mp3";
  const rAud = await C.compress(aud, "post");
  ok(rAud.compressed === false && rAud.blob === aud && rAud.type === "audio",
    "compress audio sans navigateur : original perdu");
  const pdf = new Blob(["x"], { type: "application/pdf" });
  pdf.name = "doc.pdf";
  const rPdf = await C.compress(pdf, "post");
  ok(rPdf.compressed === false && rPdf.reason === "type-non-pris-en-charge",
    "compress PDF : devrait être refusé proprement");
  const rNull = await C.compress(null, "post");
  ok(rNull.compressed === false && rNull.reason === "fichier-vide", "compress null");

  /* --- 3. Analyse avant envoi (v1.1.0) : type, taille, dimensions,
     durée, qualité, estimation — sans navigateur, métadonnées de base. --- */
  ok(C.formatDuration(45) === "45 s", "formatDuration secondes");
  ok(C.formatDuration(83) === "1 min 23 s", "formatDuration minutes");
  ok(C.formatDuration(3661) === "1 h 1 min", "formatDuration heures");
  ok(C.gainLine(4200000, 600000) === "4.0 Mo → 585.9 Ko (-86 %)", "gainLine : " + C.gainLine(4200000, 600000));
  ok(C.gainLine(1000, 1000).indexOf("(-0 %)") !== -1, "gainLine nul");
  const aImg = await C.analyzeFile(img, { width: 4000, height: 3000 });
  ok(aImg.kind === "image" && aImg.size === 1000, "analyzeFile image : type/taille");
  ok(aImg.width === 4000 && aImg.height === 3000, "analyzeFile image : dimensions");
  ok(aImg.quality.indexOf("WebP/JPEG") !== -1, "analyzeFile image : qualité absente");
  ok(aImg.estimatedBytes > 0 && aImg.estimatedBytes < 4000 * 3000,
    "analyzeFile image : estimation absurde : " + aImg.estimatedBytes);
  const aVid = await C.analyzeFile(vid, { width: 1920, height: 1080, duration: 60 });
  ok(aVid.kind === "video" && aVid.duration === 60, "analyzeFile vidéo : durée");
  ok(aVid.estimatedBytes === Math.round(60 * (2500000 + 128000) / 8),
    "analyzeFile vidéo : estimation ≠ durée × débit : " + aVid.estimatedBytes);
  const aAud = await C.analyzeFile(aud, { duration: 180 });
  ok(aAud.kind === "audio" && aAud.estimatedBytes === Math.round(180 * 96000 / 8),
    "analyzeFile audio : estimation ≠ durée × 96 kb/s : " + aAud.estimatedBytes);
  const aPdf = await C.analyzeFile(pdf, {});
  ok(aPdf.kind === "other" && aPdf.quality.indexOf("inchangee") !== -1,
    "analyzeFile autre : qualité");
  const lineFr = C.analysisLine(aImg);
  ok(lineFr.indexOf("photo.jpg") !== -1 && lineFr.indexOf("4000×3000 px") !== -1 &&
    lineFr.indexOf("qualité") !== -1, "analysisLine FR : " + lineFr);
  const lineEn = C.analysisLine(aVid, "en");
  ok(lineEn.indexOf("duration") !== -1 && lineEn.indexOf("quality") !== -1,
    "analysisLine EN : " + lineEn);
  /* Le résultat de compress() porte son analyse et son gain. */
  ok(rImg.analysis && rImg.analysis.kind === "image" && rImg.analysis.size === 1000,
    "compress : analyse absente du résultat");
  ok(typeof rImg.gain === "string" && rImg.gain.indexOf("→") !== -1,
    "compress : gain avant/après absent : " + rImg.gain);
  ok(rVid.analysis && rVid.analysis.kind === "video", "compress vidéo : analyse absente");

  console.log("test-xchange-compression : " + n + "/" + n + " OK");
})().catch(function (err) { console.error(err); process.exit(1); });
