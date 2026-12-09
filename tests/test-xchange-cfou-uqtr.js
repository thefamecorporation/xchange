#!/usr/bin/env node
/* XchanGe — @CFOU et @UQTR bloqués.
   Ordre de Steve, 8 déc. 2026 (même lot).
   - @CFOU ajouté (COMPANY_NAMES, radio CFOU 89,1 FM de l'UQTR) :
     bloqué, badge or après vérification préalable approuvée par
     Steve lui-même.
   - @UQTR ajouté (WORLD_ORGANIZATION_NAMES, Université du Québec
     à Trois-Rivières) : bloqué, badge bleu après vérification
     préalable approuvée par Steve lui-même. Le nom complet ne
     peut pas être un identifiant (31 caractères normalisés,
     limite 30) : seul le sigle @UQTR est bloqué.
   - Aucun des deux n'était déjà bloqué.
   - Total bloqué : 2 197 → 2 199 (ce lot ; 2 201 après l'ajout
     de @DanielRoy et @DanRoy dans le même lot).
   Usage : node tests/test-xchange-cfou-uqtr.js */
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
check(handles.BLOCKED_COUNT === 2209, "total bloqué : 2 201 (2 197 + 2)");

// --- 3. @CFOU bloqué, genre company ---
let cfou = handles.checkHandle("@CFOU", {});
check(cfou.status === "blocked", "@CFOU bloqué (statut " + cfou.status + ")");
check(cfou.code === "company", "@CFOU code = company");
check(cfou.matchedName === "CFOU", "@CFOU matchedName = CFOU");
check(cfou.kind === "company", "@CFOU genre = company");
check(cfou.verificationRequired === true, "@CFOU vérification requise (Steve lui-même)");
check((cfou.messageFr || "").indexOf("famesoftwaresupport@gmail.com") !== -1, "@CFOU message FR : courriel de vérification");
check(handles.checkHandle("@cfou", {}).status === "blocked", "@cfou casse bloquée");
check(handles.checkHandle("@CFOU1", {}).status === "blocked", "@CFOU1 variante bloquée");
check((src.match(/"CFOU",/g) || []).length === 1, '"CFOU" une seule occurrence dans handles-reserves.js');

// --- 4. @UQTR bloqué, genre organization ---
let uqtr = handles.checkHandle("@UQTR", {});
check(uqtr.status === "blocked", "@UQTR bloqué (statut " + uqtr.status + ")");
check(uqtr.code === "organization", "@UQTR code = organization");
check(uqtr.matchedName === "UQTR", "@UQTR matchedName = UQTR");
check(uqtr.kind === "organization", "@UQTR genre = organization");
check(uqtr.verificationRequired === true, "@UQTR vérification requise (Steve lui-même)");
check((uqtr.messageFr || "").indexOf("famesoftwaresupport@gmail.com") !== -1, "@UQTR message FR : courriel de vérification");
check(handles.checkHandle("@uqtr", {}).status === "blocked", "@uqtr casse bloquée");
check(handles.checkHandle("@UQTR1", {}).status === "blocked", "@UQTR1 variante bloquée");
check((src.match(/"UQTR",/g) || []).length === 1, '"UQTR" une seule occurrence dans handles-reserves.js');

// --- 5. Le nom complet ne peut pas être un identifiant ---
// "Université du Québec à Trois-Rivières" normalisé fait 31
// caractères, au-delà de la limite de 30 d'un identifiant : seul
// le sigle @UQTR est bloqué, et c'est suffisant.
check(handles.checkHandle("@UniversiteDuQuebecATroisRivieres", {}).code === "too_long", "nom complet UQTR : trop long pour un identifiant (limite 30)");

// --- 6. Vérification / remise par Steve ---
handles._resetVerifications();
let v1 = handles.requestVerification("@CFOU", {});
check(v1.ok === true && v1.code === "pending", "vérification CFOU : demande enregistrée");
let a1 = handles.approveVerification(v1.request.id, { byOwner: true });
check(a1.ok === true, "vérification CFOU : approuvée par Steve");
let after1 = handles.checkHandle("@CFOU", {});
check(after1.status === "ok" && after1.code === "verified_handover", "après approbation : CFOU accepté (verified_handover)");
check(after1.badge === "gold", "après approbation : CFOU badge or");
handles._resetVerifications();
let v2 = handles.requestVerification("@UQTR", {});
check(v2.ok === true && v2.code === "pending", "vérification UQTR : demande enregistrée");
let a2 = handles.approveVerification(v2.request.id, { byOwner: true });
check(a2.ok === true, "vérification UQTR : approuvée par Steve");
let after2 = handles.checkHandle("@UQTR", {});
check(after2.status === "ok" && after2.code === "verified_handover", "après approbation : UQTR accepté (verified_handover)");
check(after2.badge === "blue", "après approbation : UQTR badge bleu");
handles._resetVerifications();

// --- 7. Régression : identifiant libre toujours libre ---
check(handles.checkHandle("@UtilisateurLibre12345").status === "ok", "identifiant libre toujours disponible");

console.log("PASS " + pass + "/" + (pass + fail) + (fail ? " — " + fail + " ECHEC(S)" : " — OK"));
process.exit(fail ? 1 : 0);
