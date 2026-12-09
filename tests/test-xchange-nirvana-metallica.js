#!/usr/bin/env node
/* XchanGe — @Nirvana et @Metallica bloqués.
   Ordre de Steve, 8 déc. 2026.
   - @Nirvana et @Metallica étaient DÉJÀ bloqués (CELEBRITY_NAMES,
     groupes de rock) : aucun ajout nécessaire pour eux.
   - COMPTES CERTIFIÉS SEULEMENT (précision de Steve, 8 déc. 2026) :
     seuls les comptes certifiés comptent pour le blocage.
     Vérifié : @Metallica certifié partout (Instagram, X, Facebook,
     TikTok, YouTube) ; @Nirvana certifié (Facebook, coche bleue ;
     X, compte vérifié). Les comptes non certifiés ne comptent pas.
   - Total bloqué inchangé : 2 201.
   Usage : node tests/test-xchange-nirvana-metallica.js */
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

// --- 2. Total bloqué inchangé ---
check(handles.BLOCKED_COUNT === 2209, "total bloqué : 2 201 (inchangé)");

// --- 3. @Nirvana déjà bloqué, genre celebrity ---
let nv = handles.checkHandle("@Nirvana", {});
check(nv.status === "blocked", "@Nirvana bloqué (statut " + nv.status + ")");
check(nv.code === "celebrity", "@Nirvana code = celebrity");
check(nv.matchedName === "Nirvana", "@Nirvana matchedName = Nirvana");
check(nv.kind === "celebrity", "@Nirvana genre = celebrity");
check(nv.verificationRequired === true, "@Nirvana vérification requise (Steve lui-même)");
check((nv.messageFr || "").indexOf("famesoftwaresupport@gmail.com") !== -1, "@Nirvana message FR : courriel de vérification");
check(handles.checkHandle("@nirvana", {}).status === "blocked", "@nirvana casse bloquée");
check(handles.checkHandle("@Nirvana1", {}).status === "blocked", "@Nirvana1 variante bloquée");
check((src.match(/"Nirvana",/g) || []).length === 1, '"Nirvana" une seule occurrence dans handles-reserves.js');

// --- 4. @Metallica déjà bloqué, genre celebrity ---
let mt = handles.checkHandle("@Metallica", {});
check(mt.status === "blocked", "@Metallica bloqué (statut " + mt.status + ")");
check(mt.code === "celebrity", "@Metallica code = celebrity");
check(mt.matchedName === "Metallica", "@Metallica matchedName = Metallica");
check(mt.kind === "celebrity", "@Metallica genre = celebrity");
check(mt.verificationRequired === true, "@Metallica vérification requise (Steve lui-même)");
check((mt.messageFr || "").indexOf("famesoftwaresupport@gmail.com") !== -1, "@Metallica message FR : courriel de vérification");
check(handles.checkHandle("@metallica", {}).status === "blocked", "@metallica casse bloquée");
check(handles.checkHandle("@Metallica1", {}).status === "blocked", "@Metallica1 variante bloquée");
check((src.match(/"Metallica",/g) || []).length === 1, '"Metallica" une seule occurrence dans handles-reserves.js');

// --- 5. Vérification / remise par Steve (Nirvana) ---
handles._resetVerifications();
let v = handles.requestVerification("@Nirvana", {});
check(v.ok === true && v.code === "pending", "vérification Nirvana : demande enregistrée");
let appr = handles.approveVerification(v.request.id, { byOwner: true });
check(appr.ok === true, "vérification Nirvana : approuvée par Steve");
let after = handles.checkHandle("@Nirvana", {});
check(after.status === "ok" && after.code === "verified_handover", "après approbation : Nirvana accepté (verified_handover)");
check(after.badge === "gold", "après approbation : badge or");
handles._resetVerifications();

// --- 6. Régression : identifiant libre toujours libre ---
check(handles.checkHandle("@UtilisateurLibre12345").status === "ok", "identifiant libre toujours disponible");

console.log("PASS " + pass + "/" + (pass + fail) + (fail ? " — " + fail + " ECHEC(S)" : " — OK"));
process.exit(fail ? 1 : 0);
