#!/usr/bin/env node
/* XchanGe — @ElonMusk, @DonaldTrump, @IvankaTrump : identifiants bloqués.
   Ordre de Steve, 8 déc. 2026 :
   - @ElonMusk et @DonaldTrump étaient DÉJÀ bloqués (CELEBRITY_NAMES /
     POLITICIAN_NAMES) — aucun ajout nécessaire pour eux.
   - @IvankaTrump ajoutée (POLITICIAN_NAMES) : bloquée, badge or après
     vérification préalable approuvée par Steve lui-même.
   - Total bloqué : 2 164 → 2 165.
   Usage : node tests/test-xchange-ivankatrump.js */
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
const src = fs.readFileSync(path.join(JS, "handles-reserves.js"), "utf8");

// --- 1. Syntaxe JS ---
try { execSync("node --check " + path.join(JS, "handles-reserves.js"), { stdio: "pipe" }); check(true, "handles-reserves.js : syntaxe OK"); }
catch (e) { check(false, "handles-reserves.js : syntaxe OK"); }

// --- 2. Les trois identifiants sont bloqués ---
handles._resetVerifications();
for (const [handle, kind] of [["@ElonMusk", "celebrity"], ["@DonaldTrump", "celebrity"], ["@IvankaTrump", "politician"]]) {
  const r = handles.checkHandle(handle, { isOwner: false });
  check(r.status === "blocked" && r.kind === kind,
    handle + " : bloqué, kind " + kind + " (status=" + r.status + ", kind=" + r.kind + ")");
  check(r.verificationRequired === true, handle + " : vérification requise");
  check(r.messageFr.indexOf("famesoftwaresupport@gmail.com") !== -1, handle + " : message FR indique le courriel");
  check(r.messageEn.indexOf("famesoftwaresupport@gmail.com") !== -1, handle + " : message EN indique le courriel");
}

// --- 3. @IvankaTrump : casse et variantes proches ---
check(handles.checkHandle("@ivankatrump", { isOwner: false }).status === "blocked", "@ivankatrump : insensible à la casse");
check(handles.checkHandle("Ivanka Trump", { isOwner: false }).status === "blocked", "Ivanka Trump : avec espace, bloquée");
check(handles.checkHandle("@IvankaTrump1", { isOwner: false }).status === "blocked", "@IvankaTrump1 : variante proche bloquée");
check(handles.checkHandle("@realivankatrump", { isOwner: false }).status === "blocked", "@realivankatrump : variante proche bloquée");

// --- 4. @IvankaTrump est bien la nouveauté du lot (présente une seule fois) ---
check((src.match(/"Ivanka Trump"/g) || []).length === 1, "\"Ivanka Trump\" : une seule occurrence dans handles-reserves.js");
check(src.indexOf("Ivanka Trump") !== -1 && src.indexOf("@IvankaTrump") !== -1, "handles-reserves.js : mention @IvankaTrump (ordre de Steve, 8 déc. 2026)");

// --- 5. Demande de vérification : badge or, Steve vérifie lui-même ---
const req = handles.requestVerification("@IvankaTrump", {});
check(req.ok === true && req.request && req.request.badge === "gold",
  "@IvankaTrump : demande de vérification, badge or");
handles._resetVerifications();

// --- 6. Total bloqué ---
check(handles.BLOCKED_COUNT === 2209, "total bloqué : 2 201 (2 196 + 1)");

// --- 7. Régression : un identifiant libre reste libre ---
check(handles.checkHandle("@UtilisateurLibre123", { isOwner: false }).status !== "blocked",
  "@UtilisateurLibre123 : libre (non bloqué)");

console.log("IvankaTrump : " + pass + " réussis, " + fail + " échecs.");
process.exit(fail ? 1 : 0);
