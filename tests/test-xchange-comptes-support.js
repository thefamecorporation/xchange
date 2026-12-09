#!/usr/bin/env node
/* XchanGe — Comptes Support 100 % auto-gérés par OMEGA AI.
   Ordres de Steve, 8 déc. 2026.
   - @XchanGeSupport, boîte 100 % auto-gérée par OMEGA AI, comme
     @FameSoftwareSupport.
   - Chacune des 6 autres applications a aussi son compte Support :
     @RelaySupport, @OmegaAISupport, @MarketPulseSupport,
     @BusinessUltimumSupport, @BunkersOSZetaSupport, @WB1Support.
   - 8 comptes Support au total, badge diamant gratuit, identifiants
     bloqués (genre « support »), jamais remis. Total bloqué :
     2 201 → 2 209.
   Usage : node tests/test-xchange-comptes-support.js */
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
const badges = require(path.join(JS, "badges.js"));
const support = require(path.join(JS, "xchange-support.js"));
const assistantSrc = fs.readFileSync(
  path.join(__dirname, "..", "..", "omega-assistant", "omega-assistant.js"), "utf8");
const messagerie = fs.readFileSync(path.join(DIR, "messagerie.html"), "utf8");

const EXPECTED = [
  ["@FameSoftwareSupport", "famesoftware", "Fame Software"],
  ["@XchanGeSupport", "xchange", "XchanGe"],
  ["@RelaySupport", "relay", "Relay"],
  ["@OmegaAISupport", "omega-ai", "OMEGA AI"],
  ["@MarketPulseSupport", "marketpulse", "MarketPulse"],
  ["@BusinessUltimumSupport", "business-ultimum", "Business Ultimum"],
  ["@BunkersOSZetaSupport", "bunkers-os-zeta", "Bunkers OS Zeta"],
  ["@WB1Support", "wb1", "WB1"]
];

// --- 1. Syntaxe JS ---
["handles-reserves.js", "badges.js", "xchange-support.js"].forEach(function (f) {
  try { execSync("node --check " + path.join(JS, f), { stdio: "pipe" }); check(true, f + " : syntaxe OK"); }
  catch (e) { check(false, f + " : syntaxe OK"); }
});

// --- 2. Registre des 8 comptes Support ---
check(support.SUPPORT_ACCOUNTS.length === 8, "registre Support : 8 comptes");
EXPECTED.forEach(function (e) {
  const a = support.getSupportAccount(e[0]);
  check(!!a, "registre : " + e[0] + " présent");
  if (a) {
    check(a.app === e[1], e[0] + " : app = " + e[1]);
    check(a.appName === e[2], e[0] + " : appName = " + e[2]);
    check(a.badge === "diamond", e[0] + " : badge diamant");
    check(a.managedBy === "OMEGA AI", e[0] + " : géré par OMEGA AI");
    check(a.autoManaged === true, e[0] + " : boîte 100 % auto-gérée");
    check(typeof a.photo === "string" && a.photo.length > 0, e[0] + " : photo définie");
  }
  check(support.isSupportAccount(e[0]), "isSupportAccount(" + e[0] + ")");
  check(support.supportHandleForApp(e[1]) === e[0], "supportHandleForApp(" + e[1] + ") = " + e[0]);
});
check(!support.isSupportAccount("@SteveFame"), "@SteveFame n'est pas un compte Support");
check(!support.isSupportAccount("@Rihanna"), "@Rihanna n'est pas un compte Support");
check(support.getSupportAccount("@nimporte") === null, "identifiant libre : pas de compte Support");

// --- 3. Identifiants bloqués (genre « support »), total 2 201 → 2 209 ---
check(handles.BLOCKED_COUNT === 2209, "total bloqué : 2 209 (2 201 + 8)");
check(Array.isArray(handles.SUPPORT_NAMES) && handles.SUPPORT_NAMES.length === 8,
  "handles-reserves.js : SUPPORT_NAMES, 8 noms");
EXPECTED.forEach(function (e) {
  const r = handles.checkHandle(e[0], {});
  check(r.status === "blocked", e[0] + " : bloqué");
  check(r.code === "support", e[0] + " : code support");
  check(r.kind === "support", e[0] + " : genre support");
  check(r.badge === "diamond", e[0] + " : badge diamant");
  check(r.verificationRequired === false, e[0] + " : jamais remis, pas de vérification");
  check(r.messageFr.indexOf("100 %") !== -1 || r.messageFr.indexOf("100%") !== -1,
    e[0] + " : message mentionne 100 % auto-géré");
  check(r.messageFr.indexOf("OMEGA AI") !== -1, e[0] + " : message mentionne OMEGA AI");
  const r2 = handles.checkHandle(e[0].toLowerCase(), {});
  check(r2.status === "blocked" && r2.code === "support", e[0] + " : bloqué aussi en minuscules");
});
// Régressions : les comptes de base ne sont pas touchés.
check(handles.checkHandle("@XchanGe", {}).status === "blocked", "@XchanGe toujours bloqué (compagnie de Steve)");
check(handles.checkHandle("@SteveFame", {}).status === "reserved", "@SteveFame toujours réservé");
check(handles.checkHandle("@Rihanna", {}).code === "celebrity", "@Rihanna toujours célébrité");

// --- 4. Badges : diamant gratuit pour les 8 comptes Support ---
check(Array.isArray(badges.SUPPORT_ACCOUNTS) && badges.SUPPORT_ACCOUNTS.length === 8,
  "badges.js : SUPPORT_ACCOUNTS, 8 comptes");
EXPECTED.forEach(function (e) {
  check(badges.getBadgeForHandle(e[0]) === "diamond", e[0] + " : badge diamant");
  check(badges.getBadgeForName(e[2] + " Support") === "diamond", e[2] + " Support : badge diamant (par nom)");
  const p = badges.priceForHandle(e[0], "diamond");
  check(p.monthlyCad === 0 && p.annualCad === 0 && p.freeSupportAccount === true,
    e[0] + " : prix 0 $ (gratuit)");
  check(badges.isSupportAccount(e[0]), "badges.isSupportAccount(" + e[0] + ")");
  check(badges.supportHandleForApp(e[1]) === e[0], "badges.supportHandleForApp(" + e[1] + ")");
});

// --- 5. Boîte auto-gérée : accueil, réponses locales, escalade ---
EXPECTED.forEach(function (e) {
  const g = support.greetingFor(support.getSupportAccount(e[0]), "fr");
  check(g.indexOf(e[0]) !== -1, "accueil " + e[0] + " : nomme le compte");
  check(g.indexOf("100 %") !== -1, "accueil " + e[0] + " : 100 % gérée par OMEGA AI");
  check(g.indexOf("Kit2") !== -1 && g.indexOf("Steve") !== -1,
    "accueil " + e[0] + " : escalade Kit2 puis Steve");
});
const rConn = support.receiveMessage("@XchanGeSupport", "Je ne peux pas me connecter, mon mot de passe ne marche pas", "fr");
check(rConn.ok && rConn.task.status === "answered", "connexion : réponse locale OMEGA AI");
check(rConn.task.answer.indexOf("PIN") !== -1, "connexion : réponse parle du PIN");
const rBadge = support.receiveMessage("@RelaySupport", "Quel est le prix du badge diamant ?", "fr");
check(rBadge.ok && rBadge.task.status === "answered", "badge : réponse locale OMEGA AI");
check(rBadge.task.answer.indexOf("49,99") !== -1, "badge : réponse donne 49,99 $");
const rPay = support.receiveMessage("@WB1Support", "Je veux payer mon abonnement", "fr");
check(rPay.ok && rPay.task.status === "answered", "paiement : réponse locale OMEGA AI");
check(rPay.task.answer.indexOf("Aucun paiement") !== -1, "paiement : aucun paiement branché, dit honnêtement");
const rWb1 = support.receiveMessage("@WB1Support", "Je veux déposer de l'argent sur WB1", "fr");
check(rWb1.ok && rWb1.task.status === "answered", "WB1 dépôt : réponse locale OMEGA AI");
check(rWb1.task.answer.indexOf("pas une banque agréée") !== -1, "WB1 dépôt : WB1 n'est pas une banque agréée");
const rUnknown = support.receiveMessage("@MarketPulseSupport", "Question bizarre sans mot-clé xyzzy", "fr");
check(rUnknown.ok && rUnknown.needsServer === true, "question inconnue : part vers /api/omega/ask");
check(rUnknown.task.status === "pending", "question inconnue : tâche en attente");
const rEmpty = support.receiveMessage("@XchanGeSupport", "   ", "fr");
check(!rEmpty.ok && rEmpty.error === "empty_message", "message vide : refusé");
const rBad = support.receiveMessage("@SteveFame", "Bonjour", "fr");
check(!rBad.ok && rBad.error === "not_a_support_account", "@SteveFame : pas un compte Support");
const rEsc = support.escalateToHuman(rUnknown.task);
check(rEsc.status === "escalated-kit2", "escalade humaine : d'abord Kit2 (gratuit)");
const rEn = support.receiveMessage("@XchanGeSupport", "I cannot sign in, my password does not work", "en");
check(rEn.ok && rEn.task.status === "answered", "anglais : réponse locale OMEGA AI");
check(rEn.task.answer.indexOf("PIN") !== -1, "anglais : réponse parle du PIN");

// --- 6. Messagerie : section Support + module chargé ---
check(messagerie.indexOf('id="support-accounts"') !== -1, "messagerie.html : conteneur #support-accounts");
check(messagerie.indexOf("xchange-support.js") !== -1, "messagerie.html : charge xchange-support.js");
check(messagerie.indexOf("100 % gérée par OMEGA AI") !== -1, "messagerie.html : mention 100 % gérée par OMEGA AI");
check(messagerie.indexOf("pas chiffrées de bout en bout") !== -1, "messagerie.html : avertissement non chiffré de bout en bout");

// --- 7. Widget OMEGA AI v1.0.4 : identité Support par application ---
check(assistantSrc.indexOf("1.0.4") !== -1, "omega-assistant.js : v1.0.4");
check(assistantSrc.indexOf("SUPPORT_HANDLES") !== -1, "omega-assistant.js : table SUPPORT_HANDLES");
EXPECTED.forEach(function (e) {
  check(assistantSrc.indexOf('"' + e[1] + '": "' + e[0] + '"') !== -1,
    "omega-assistant.js : " + e[1] + " → " + e[0]);
});
check(assistantSrc.indexOf("OMEGA AI — Support") !== -1, "omega-assistant.js : titre Support");
check(assistantSrc.indexOf("100 % gérée par moi") !== -1 || assistantSrc.indexOf("100% managed by me") !== -1,
  "omega-assistant.js : accueil mentionne la boîte 100 % gérée");

console.log("PASS " + pass + " / " + (pass + fail) + (fail ? " — ECHECS : " + fail : " — OK"));
process.exit(fail ? 1 : 0);
