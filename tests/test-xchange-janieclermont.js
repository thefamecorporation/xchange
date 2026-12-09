#!/usr/bin/env node
/* XchanGe — @JanieClermont : identifiant bloqué, badge diamant gratuit à vie.
   Ordre de Steve, 8 déc. 2026 :
   - @JanieClermont est bloqué et réservé à Janie Clermont.
   - À son inscription, Steve confirmera lui-même que c'est bien elle,
     puis le badge diamant lui est remis gratuitement, à vie.
   - Steve vérifie lui-même chaque identifiant bloqué : jamais par un
     tiers, jamais automatiquement.
   Usage : node tests/test-xchange-janieclermont.js */
"use strict";
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const DIR = path.join(__dirname, "..", "pages");
const JS = path.join(DIR, "assets", "js");

let pass = 0, fail = 0;
function check(ok, label) {
  if (ok) { pass++; } else { fail++; console.log("ECHEC : " + label); }
}

const handles = require(path.join(JS, "handles-reserves.js"));
// badges.js lit window.XchanGeHandles pour la vérification approuvée.
global.window = { XchanGeHandles: handles };
const badges = require(path.join(JS, "badges.js"));

const handlesSrc = fs.readFileSync(path.join(JS, "handles-reserves.js"), "utf8");
const badgesSrc = fs.readFileSync(path.join(JS, "badges.js"), "utf8");

// --- 1. Syntaxe JS des deux fichiers modifiés ---
try { execSync("node --check " + path.join(JS, "handles-reserves.js"), { stdio: "pipe" }); check(true, "handles-reserves.js : syntaxe OK"); }
catch (e) { check(false, "handles-reserves.js : syntaxe OK"); }
try { execSync("node --check " + path.join(JS, "badges.js"), { stdio: "pipe" }); check(true, "badges.js : syntaxe OK"); }
catch (e) { check(false, "badges.js : syntaxe OK"); }

// --- 2. Constantes exposées ---
check(handles.JANIE_HANDLE === "janieclermont", "handles : JANIE_HANDLE = janieclermont");
check(handles.JANIE_DISPLAY === "@JanieClermont", "handles : JANIE_DISPLAY = @JanieClermont");
check(handles.JANIE_NAME === "Janie Clermont", "handles : JANIE_NAME = Janie Clermont");
check(badges.isFreeDiamondForever("@JanieClermont"), "badges : isFreeDiamondForever(@JanieClermont)");
check(badges.isFreeDiamondForever("janieclermont"), "badges : isFreeDiamondForever(janieclermont) sans @");
check(!badges.isFreeDiamondForever("@SteveFame"), "badges : @SteveFame n'est pas dans FREE_DIAMOND_FOREVER");

// --- 3. @JanieClermont est bloqué, avec le bon message ---
handles._resetVerifications();
let r = handles.checkHandle("@JanieClermont", { isOwner: false });
check(r.status === "blocked", "@JanieClermont : bloqué (status=" + r.status + ")");
check(r.code === "janieclermont", "@JanieClermont : code janieclermont (code=" + r.code + ")");
check(r.kind === "diamond_free", "@JanieClermont : kind diamond_free");
check(r.verificationRequired === true, "@JanieClermont : vérification requise");
check(r.messageFr.indexOf("Janie Clermont") !== -1, "@JanieClermont : message FR nomme Janie Clermont");
check(r.messageFr.indexOf("Steve confirmera lui-même") !== -1, "@JanieClermont : message FR — Steve confirmera lui-même");
check(r.messageFr.indexOf("diamant gratuit à vie") !== -1, "@JanieClermont : message FR — diamant gratuit à vie");
check(r.messageEn.indexOf("Steve will confirm himself") !== -1, "@JanieClermont : message EN — Steve will confirm himself");
check(r.messageEn.indexOf("free diamond badge for life") !== -1, "@JanieClermont : message EN — free diamond badge for life");
check(r.messageFr.indexOf("famesoftwaresupport@gmail.com") !== -1, "@JanieClermont : message FR indique le courriel de vérification");

// --- 4. Variantes proches aussi bloquées (insensible à la casse) ---
for (const variant of ["janieclermont", "JANIEClermont", "Janie Clermont", "janieclermont1", "realjanieclermont"]) {
  const rv = handles.checkHandle(variant, { isOwner: false });
  check(rv.status === "blocked" && rv.code === "janieclermont", "variante bloquée : " + variant + " (status=" + rv.status + ")");
}

// --- 5. Pas de badge diamant AVANT la confirmation de Steve ---
check(badges.getBadgeForHandle("@JanieClermont") === null, "badge : aucun badge avant confirmation de Steve");
check(!badges.isFreeDiamondForeverVerified("@JanieClermont"), "badge : isFreeDiamondForeverVerified faux avant confirmation");
const p0 = badges.priceForHandle("@JanieClermont", "diamond", "monthly");
check(p0 && p0.monthlyCad === 0 && p0.freeForLife === true, "prix : 0 $ et freeForLife pour @JanieClermont");
check(badges.priceLabelForHandle("@JanieClermont", "diamond", "monthly") === "Gratuit à vie", "prix : libellé Gratuit à vie");

// --- 6. Demande de vérification : badge diamant ---
const v = handles.requestVerification("@JanieClermont", {});
check(v.ok === true && v.code === "pending", "demande : enregistrée pending");
check(v.request && v.request.badge === "diamond", "demande : badge diamant (badge=" + (v.request && v.request.badge) + ")");
check(v.request && v.request.kind === "diamond_free", "demande : kind diamond_free");
check(v.messageFr.indexOf("diamant gratuit à vie") !== -1, "demande : message FR — diamant gratuit à vie");
check(v.messageFr.indexOf("Steve vérifiera lui-même") !== -1, "demande : message FR — Steve vérifiera lui-même");
check(v.messageEn.indexOf("free diamond badge for life") !== -1, "demande : message EN — free diamond badge for life");
check(handles.getVerificationStatus("@JanieClermont") === "pending", "demande : statut pending");

// --- 7. Seul Steve peut approuver (byOwner) ---
const noOwner = handles.approveVerification(v.request.id, {});
check(noOwner.ok === false && noOwner.code === "owner_only", "approbation : refusée sans byOwner (owner_only)");
check(handles.getVerificationStatus("@JanieClermont") === "pending", "approbation : toujours pending après refus sans byOwner");

// --- 8. Steve approuve : remise avec badge diamant gratuit à vie ---
const ok = handles.approveVerification(v.request.id, { byOwner: true });
check(ok.ok === true && ok.code === "approved", "approbation : approuvée par Steve (byOwner)");
check(ok.messageFr.indexOf("diamant gratuit à vie") !== -1, "approbation : message FR — diamant gratuit à vie");
check(ok.messageEn.indexOf("free diamond badge for life") !== -1, "approbation : message EN — free diamond badge for life");
check(handles.getVerificationStatus("@JanieClermont") === "approved", "approbation : statut approved");

const r2 = handles.checkHandle("@JanieClermont", { isOwner: false });
check(r2.status === "ok" && r2.code === "verified_handover", "après approbation : identifiant accepté (verified_handover)");
check(r2.badge === "diamond", "après approbation : badge diamond (badge=" + r2.badge + ")");
check(r2.messageFr.indexOf("Steve lui-même") !== -1, "après approbation : message FR — vérifié par Steve lui-même");
check(badges.isFreeDiamondForeverVerified("@JanieClermont"), "badge : vérifié après approbation de Steve");
check(badges.getBadgeForHandle("@JanieClermont") === "diamond", "badge : diamant après approbation de Steve");
check(badges.getBadgeForName("Janie Clermont") === "diamond", "badge : diamant par le nom après approbation");

// --- 9. Les autres règles ne bougent pas ---
handles._resetVerifications();
const taylor = handles.checkHandle("@TaylorSwift", { isOwner: false });
check(taylor.status === "blocked" && taylor.kind === "celebrity", "régression : @TaylorSwift toujours bloqué célébrité");
const steve = handles.checkHandle("@SteveFame", { isOwner: false });
check(steve.status === "reserved", "régression : @SteveFame toujours réservé à Steve");
const libre = handles.checkHandle("@QuelquUn123", { isOwner: false });
check(libre.status === "ok" && libre.code === "available", "régression : identifiant libre toujours disponible");
const pGold = badges.priceForHandle("@TaylorSwift", "gold", "monthly");
check(pGold && pGold.monthlyCad === 19.99, "régression : prix or public 19,99 $ pour les autres comptes");

// --- 10. Règle « Steve vérifie lui-même » écrite dans le code ---
check(handlesSrc.indexOf("Steve vérifie lui-même chaque identifiant bloqué") !== -1 || handlesSrc.indexOf("STEVE VÉRIFIE LUI-MÊME CHAQUE IDENTIFIANT BLOQUÉ") !== -1,
  "règle : Steve vérifie lui-même chaque identifiant bloqué (handles-reserves.js)");
check(badgesSrc.indexOf("vérifie LUI-MÊME chaque identifiant bloqué") !== -1,
  "règle : Steve vérifie lui-même chaque identifiant bloqué (badges.js)");
check(handlesSrc.indexOf("Janie Clermont") !== -1, "handles : Janie Clermont mentionnée");
check(badgesSrc.indexOf("Janie Clermont") !== -1, "badges : Janie Clermont mentionnée");

// --- 11. Les 8 autres identifiants du même lot (ordre de Steve, 8 déc. 2026) ---
const LOT8 = [
  ["@Souldia", "celebrity"], ["@SP", "celebrity"], ["@Muzion", "celebrity"],
  ["@Rainmen", "celebrity"], ["@Survivor", "celebrity"],
  ["@FameGeneratorCompany", "company"], ["@FameMotor", "company"], ["@FameTeck", "company"]
];
for (const [handle, kind] of LOT8) {
  const rb = handles.checkHandle(handle, { isOwner: false });
  check(rb.status === "blocked" && rb.kind === kind,
    handle + " : bloqué, kind " + kind + " (status=" + rb.status + ", kind=" + rb.kind + ")");
  check(rb.verificationRequired === true, handle + " : vérification requise");
  check(rb.messageFr.indexOf("famesoftwaresupport@gmail.com") !== -1, handle + " : message FR indique le courriel");
}
check(handles.BLOCKED_COUNT === 2209, "total bloqué : 2 201 (2 196 + 1)");
const spVariants = handles.checkHandle("@SP1", { isOwner: false });
check(spVariants.status === "blocked", "@SP1 : variante proche de @SP bloquée");
const souldiaLower = handles.checkHandle("@souldia", { isOwner: false });
check(souldiaLower.status === "blocked", "@souldia : insensible à la casse");
const fameMotorReq = handles.requestVerification("@FameMotor", {});
check(fameMotorReq.ok === true && fameMotorReq.request && fameMotorReq.request.badge === "gold",
  "@FameMotor : demande de vérification, badge or");
handles._resetVerifications();

console.log("JanieClermont : " + pass + " réussis, " + fail + " échecs.");
process.exit(fail ? 1 : 0);
