#!/usr/bin/env node
/* XchanGe — Droit du créateur : Steve se réserve le droit de changer
   n'importe quel identifiant en tout temps.
   Ordre de Steve, 8 déc. 2026.
   - creatorChangeHandle(handle, { byOwner: true, requestedBy }) :
     seul Steve (compte créateur) peut changer un identifiant de
     force, sans revendication préalable, sans préavis et sans
     l'accord du titulaire actuel. Le changement est enregistré
     (XG-CLAIM-…, reason creator_right) et une vérification
     approuvée est enregistrée, donc checkHandle() accepte ensuite
     l'identifiant (verified_handover).
   - Refusés : sans byOwner (owner_only), identifiant libre
     (not_taken — rien à changer), @SteveFame / @StevePronovost
     et compagnies de Steve (Steve les gère directement).
   - « En tout temps » : le créateur peut changer le même
     identifiant plusieurs fois de suite, sans revendication.
   Usage : node tests/test-xchange-droit-createur.js */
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

// --- 2. Fonction exportée + règle écrite dans le fichier ---
check(typeof handles.creatorChangeHandle === "function", "creatorChangeHandle exportée");
check(src.indexOf("DROIT DU CRÉATEUR") !== -1, "règle « DROIT DU CRÉATEUR » écrite dans handles-reserves.js");
check(src.indexOf("en tout temps") !== -1, "« en tout temps » écrit dans handles-reserves.js");

// --- 3. Total bloqué ---
check(handles.BLOCKED_COUNT === 2209, "total bloqué : 2 201");

// --- 4. Sans byOwner : seul Steve ---
handles._resetHandleClaims(); handles._resetVerifications();
let noOwner = handles.creatorChangeHandle("@TaylorSwift", { requestedBy: "quelqu-un" });
check(noOwner.ok === false && noOwner.code === "owner_only", "sans byOwner : refusé (owner_only)");

// --- 5. Identifiant libre : rien à changer ---
let free = handles.creatorChangeHandle("@UtilisateurLibre12345", { byOwner: true });
check(free.ok === false && free.code === "not_taken", "identifiant libre : rien à changer (not_taken)");

// --- 6. Identifiants de Steve : Steve les gère directement ---
let rSteve = handles.creatorChangeHandle("@SteveFame", { byOwner: true });
check(rSteve.ok === false && rSteve.code === "reserved_stevefame", "@SteveFame : non changeable par cette procédure");
let rSteve2 = handles.creatorChangeHandle("@StevePronovost", { byOwner: true });
check(rSteve2.ok === false && rSteve2.code === "reserved_stevefame", "@StevePronovost : non changeable par cette procédure");
let rComp = handles.creatorChangeHandle("@FameSoftware", { byOwner: true });
check(rComp.ok === false && rComp.code === "reserved_steve_company", "@FameSoftware : non changeable par cette procédure");

// --- 7. Changement forcé par Steve, sans revendication préalable ---
let c1 = handles.creatorChangeHandle("@TaylorSwift", { byOwner: true, requestedBy: "nouveau-titulaire-test" });
check(c1.ok === true && c1.code === "forced", "changement TaylorSwift par Steve : forcé");
check((c1.claim.id || "").indexOf("XG-CLAIM-") === 0, "changement : enregistré XG-CLAIM-…");
check(c1.claim.status === "forced", "changement TaylorSwift : statut forced");
check(c1.claim.reason === "creator_right", "changement TaylorSwift : reason creator_right");
check(c1.claim.decidedBy === "owner", "changement TaylorSwift : decidedBy owner");
check((c1.messageFr || "").indexOf("en tout temps") !== -1, "message FR : « en tout temps »");
check((c1.messageFr || "").indexOf("nouveau-titulaire-test") !== -1, "message FR : nouveau titulaire nommé");
check(handles.getHandleClaimStatus("TaylorSwift") === "forced", "getHandleClaimStatus(TaylorSwift) = forced");
let after = handles.checkHandle("@TaylorSwift", {});
check(after.status === "ok" && after.code === "verified_handover", "après changement : identifiant accepté (verified_handover)");
check(after.badge === "gold", "après changement : badge or");

// --- 8. « En tout temps » : même identifiant, encore changé, sans revendication ---
let c2 = handles.creatorChangeHandle("@TaylorSwift", { byOwner: true, requestedBy: "autre-titulaire-test" });
check(c2.ok === true && c2.code === "forced", "2e changement TaylorSwift par Steve : forcé aussi");
check(c2.claim.id !== c1.claim.id, "2e changement : nouveau numéro XG-CLAIM-…");
check(handles.getHandleClaims().length === 2, "2 changements enregistrés");

// --- 9. Changement d'un identifiant déjà remis à un titulaire ---
handles._resetHandleClaims(); handles._resetVerifications();
let v = handles.requestVerification("@Eminem", {});
handles.approveVerification(v.request.id, { byOwner: true });
check(handles.checkHandle("@Eminem", {}).code === "verified_handover", "Eminem : remis au titulaire");
let c3 = handles.creatorChangeHandle("@Eminem", { byOwner: true });
check(c3.ok === true && c3.code === "forced", "changement Eminem (déjà pris) par Steve : forcé");
check(c3.claim.previousStatus === "approved", "changement Eminem : previousStatus = approved");
check(handles.checkHandle("@Eminem", {}).code === "verified_handover", "après changement Eminem : identifiant accepté");

// --- 10. Nettoyage ---
handles._resetHandleClaims(); handles._resetVerifications();
check(handles.getHandleClaims().length === 0, "nettoyage : aucune revendication restante");
check(handles.getVerificationRequests().length === 0, "nettoyage : aucune vérification restante");

console.log("PASS " + pass + "/" + (pass + fail) + (fail ? " — " + fail + " ECHEC(S)" : " — OK"));
process.exit(fail ? 1 : 0);
