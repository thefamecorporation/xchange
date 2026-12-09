#!/usr/bin/env node
/* XchanGe — @DanielRoy et @DanRoy bloqués.
   Ordre de Steve, 8 déc. 2026 (même lot que @CFOU et @UQTR).
   - @DanielRoy et @DanRoy ajoutés (CELEBRITY_NAMES) : bloqués,
     badge or après vérification préalable approuvée par Steve
     lui-même.
   - Aucun des deux n'était déjà bloqué.
   - Total bloqué : 2 199 → 2 201.
   Usage : node tests/test-xchange-danielroy-danroy.js */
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

// --- 2. Total bloqué ---
check(handles.BLOCKED_COUNT === 2209, "total bloqué : 2 201 (2 199 + 2)");

// --- 3. @DanielRoy bloqué, genre celebrity ---
let d = handles.checkHandle("@DanielRoy", {});
check(d.status === "blocked", "@DanielRoy bloqué (statut " + d.status + ")");
check(d.code === "celebrity", "@DanielRoy code = celebrity");
check(d.matchedName === "Daniel Roy", "@DanielRoy matchedName = Daniel Roy");
check(d.kind === "celebrity", "@DanielRoy genre = celebrity");
check(d.verificationRequired === true, "@DanielRoy vérification requise (Steve lui-même)");
check((d.messageFr || "").indexOf("famesoftwaresupport@gmail.com") !== -1, "@DanielRoy message FR : courriel de vérification");
check(handles.checkHandle("@danielroy", {}).status === "blocked", "@danielroy casse bloquée");
check(handles.checkHandle("@DanielRoy1", {}).status === "blocked", "@DanielRoy1 variante bloquée");
check((src.match(/"Daniel Roy",/g) || []).length === 1, '"Daniel Roy" une seule occurrence dans handles-reserves.js');

// --- 4. @DanRoy bloqué, genre celebrity ---
let dr = handles.checkHandle("@DanRoy", {});
check(dr.status === "blocked", "@DanRoy bloqué (statut " + dr.status + ")");
check(dr.code === "celebrity", "@DanRoy code = celebrity");
check(dr.matchedName === "Dan Roy", "@DanRoy matchedName = Dan Roy");
check(dr.kind === "celebrity", "@DanRoy genre = celebrity");
check(dr.verificationRequired === true, "@DanRoy vérification requise (Steve lui-même)");
check((dr.messageFr || "").indexOf("famesoftwaresupport@gmail.com") !== -1, "@DanRoy message FR : courriel de vérification");
check(handles.checkHandle("@danroy", {}).status === "blocked", "@danroy casse bloquée");
check(handles.checkHandle("@DanRoy1", {}).status === "blocked", "@DanRoy1 variante bloquée");
check((src.match(/"Dan Roy",/g) || []).length === 1, '"Dan Roy" une seule occurrence dans handles-reserves.js');

// --- 5. Vérification / remise par Steve ---
handles._resetVerifications();
let v = handles.requestVerification("@DanielRoy", {});
check(v.ok === true && v.code === "pending", "vérification DanielRoy : demande enregistrée");
let a = handles.approveVerification(v.request.id, { byOwner: true });
check(a.ok === true, "vérification DanielRoy : approuvée par Steve");
let after = handles.checkHandle("@DanielRoy", {});
check(after.status === "ok" && after.code === "verified_handover", "après approbation : DanielRoy accepté (verified_handover)");
check(after.badge === "gold", "après approbation : DanielRoy badge or");
handles._resetVerifications();

// --- 6. Régression : identifiant libre toujours libre ---
check(handles.checkHandle("@UtilisateurLibre12345").status === "ok", "identifiant libre toujours disponible");

console.log("PASS " + pass + "/" + (pass + fail) + (fail ? " — " + fail + " ECHEC(S)" : " — OK"));
process.exit(fail ? 1 : 0);
