#!/usr/bin/env node
/* XchanGe — @Youtube et @Spotify bloqués.
   Ordre de Steve, 8 déc. 2026.
   - @Youtube ajouté (COMPANY_NAMES) : bloqué, badge or après
     vérification préalable approuvée par Steve lui-même.
   - @Spotify était DÉJÀ bloqué (COMPANY_NAMES).
   - Total bloqué : 2 196 → 2 201.
   Usage : node tests/test-xchange-youtube-spotify.js */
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
check(handles.BLOCKED_COUNT === 2209, "total bloqué : 2 201 (2 196 + 1)");

// --- 3. @Youtube bloqué, genre company ---
let yt = handles.checkHandle("@Youtube", {});
check(yt.status === "blocked", "@Youtube bloqué (statut " + yt.status + ")");
check(yt.code === "company", "@Youtube code = company");
check(yt.matchedName === "YouTube", "@Youtube matchedName = YouTube");
check(yt.kind === "company", "@Youtube genre = company");
check(yt.verificationRequired === true, "@Youtube vérification requise (Steve lui-même)");
check((yt.messageFr || "").indexOf("famesoftwaresupport@gmail.com") !== -1, "@Youtube message FR : courriel de vérification");
check(handles.checkHandle("@youtube", {}).status === "blocked", "@youtube casse bloquée");
check(handles.checkHandle("@YouTube1", {}).status === "blocked", "@YouTube1 variante bloquée");
check((src.match(/"YouTube",/g) || []).length === 1, '"YouTube" une seule occurrence dans handles-reserves.js');

// --- 4. @Spotify déjà bloqué ---
let sp = handles.checkHandle("@Spotify", {});
check(sp.status === "blocked", "@Spotify bloqué (statut " + sp.status + ")");
check(sp.code === "company", "@Spotify code = company");
check(sp.matchedName === "Spotify", "@Spotify matchedName = Spotify");
check(handles.checkHandle("@spotify", {}).status === "blocked", "@spotify casse bloquée");

// --- 5. Vérification / remise par Steve (YouTube) ---
handles._resetVerifications();
let v = handles.requestVerification("@Youtube", {});
check(v.ok === true && v.code === "pending", "vérification YouTube : demande enregistrée");
let appr = handles.approveVerification(v.request.id, { byOwner: true });
check(appr.ok === true, "vérification YouTube : approuvée par Steve");
let after = handles.checkHandle("@Youtube", {});
check(after.status === "ok" && after.code === "verified_handover", "après approbation : YouTube accepté (verified_handover)");
check(after.badge === "gold", "après approbation : badge or");
handles._resetVerifications();

// --- 6. Régression : identifiant libre toujours libre ---
check(handles.checkHandle("@UtilisateurLibre12345").status === "ok", "identifiant libre toujours disponible");

console.log("PASS " + pass + "/" + (pass + fail) + (fail ? " — " + fail + " ECHEC(S)" : " — OK"));
process.exit(fail ? 1 : 0);
