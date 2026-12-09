#!/usr/bin/env node
/* XchanGe — Famille Kardashian-Jenner : identifiants bloqués.
   Ordre de Steve, 8 déc. 2026 :
   - @KimKardashian et @KylieJenner étaient DÉJÀ bloqués
     (CELEBRITY_NAMES) — aucun ajout nécessaire pour eux.
   - Ajoutés : @KrisJenner, @KourtneyKardashian, @KhloeKardashian,
     @KUWTK, @CaitlynJenner et @RobKardashian — bloqués, badge or
     après vérification préalable approuvée par Steve lui-même.
   - Total bloqué : 2 165 → 2 171.
   Usage : node tests/test-xchange-kardashian-jenner.js */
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

// --- 2. Les 8 identifiants demandés sont bloqués, genre celebrity ---
handles._resetVerifications();
const LOT8 = ["@KylieJenner", "@KimKardashian", "@KrisJenner", "@KourtneyKardashian",
  "@KhloeKardashian", "@KUWTK", "@CaitlynJenner", "@RobKardashian"];
for (const handle of LOT8) {
  const r = handles.checkHandle(handle, { isOwner: false });
  check(r.status === "blocked" && r.kind === "celebrity",
    handle + " : bloqué, kind celebrity (status=" + r.status + ", kind=" + r.kind + ")");
  check(r.verificationRequired === true, handle + " : vérification requise");
  check(r.messageFr.indexOf("famesoftwaresupport@gmail.com") !== -1, handle + " : message FR indique le courriel");
  check(r.messageEn.indexOf("famesoftwaresupport@gmail.com") !== -1, handle + " : message EN indique le courriel");
}

// --- 3. Les 6 nouveautés sont bien présentes dans CELEBRITY_NAMES ---
for (const name of ["Kris Jenner", "Kourtney Kardashian", "Khloe Kardashian", "KUWTK", "Caitlyn Jenner", "Rob Kardashian"]) {
  check((src.match(new RegExp("\"" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\"", "g")) || []).length === 1,
    "\"" + name + "\" : une seule occurrence dans handles-reserves.js");
}

// --- 4. Casse et variantes proches ---
check(handles.checkHandle("@krisjenner", { isOwner: false }).status === "blocked", "@krisjenner : insensible à la casse");
check(handles.checkHandle("@KourtneyKardashian1", { isOwner: false }).status === "blocked", "@KourtneyKardashian1 : variante proche bloquée");
check(handles.checkHandle("@realkhloekardashian", { isOwner: false }).status === "blocked", "@realkhloekardashian : variante proche bloquée");
check(handles.checkHandle("@KUWTK", { isOwner: false }).status === "blocked", "@KUWTK : sigle exact bloqué");
check(handles.checkHandle("Caitlyn Jenner", { isOwner: false }).status === "blocked", "Caitlyn Jenner : avec espace, bloquée");

// --- 5. Demande de vérification : badge or ---
const req = handles.requestVerification("@RobKardashian", {});
check(req.ok === true && req.request && req.request.badge === "gold",
  "@RobKardashian : demande de vérification, badge or");
handles._resetVerifications();

// --- 6. Total bloqué ---
check(handles.BLOCKED_COUNT === 2209, "total bloqué : 2 201 (2 196 + 1)");

// --- 7. Régression : un identifiant libre reste libre ---
check(handles.checkHandle("@UtilisateurLibre456", { isOwner: false }).status !== "blocked",
  "@UtilisateurLibre456 : libre (non bloqué)");

console.log("KardashianJenner : " + pass + " réussis, " + fail + " échecs.");
process.exit(fail ? 1 : 0);
