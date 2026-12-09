#!/usr/bin/env node
/* XchanGe — Revendication d'un identifiant déjà pris + changement
   forcé par Steve, via famesoftwaresupport@gmail.com.
   Ordre de Steve, 8 déc. 2026 : garder la possibilité de forcer un
   changement d'identifiant si une autre personne le revendique sur
   XchanGe — demande par courriel à famesoftwaresupport@gmail.com,
   Steve vérifie lui-même, puis il force le changement.
   - requestHandleClaim(handle) : enregistre la revendication
     (XG-CLAIM-…), message avec le courriel.
   - forceHandleChange(id, {byOwner: true}) : seul Steve force le
     changement ; l'identifiant est remis au revendiquant vérifié
     (checkHandle accepte ensuite l'identifiant, verified_handover).
   - rejectHandleClaim(id, {byOwner: true}) : refus, l'identifiant
     reste à son titulaire actuel.
   - Refusés : @SteveFame / @StevePronovost et compagnies de Steve
     (jamais revendicables), identifiant libre (pas pris, rien à
     revendiquer).
   Usage : node tests/test-xchange-revendication-identifiant.js */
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
const EMAIL = "famesoftwaresupport@gmail.com";

// --- 1. Syntaxe JS ---
try { execSync("node --check " + path.join(JS, "handles-reserves.js"), { stdio: "pipe" }); check(true, "handles-reserves.js : syntaxe OK"); }
catch (e) { check(false, "handles-reserves.js : syntaxe OK"); }

// --- 2. Fonctions exportées ---
check(typeof handles.requestHandleClaim === "function", "requestHandleClaim exportée");
check(typeof handles.forceHandleChange === "function", "forceHandleChange exportée");
check(typeof handles.rejectHandleClaim === "function", "rejectHandleClaim exportée");
check(typeof handles.getHandleClaimStatus === "function", "getHandleClaimStatus exportée");
check(typeof handles.getHandleClaims === "function", "getHandleClaims exportée");
check(handles.VERIFICATION_EMAIL === EMAIL, "VERIFICATION_EMAIL = " + EMAIL);

// --- 3. Total bloqué inchangé (aucun nouvel identifiant bloqué) ---
check(handles.BLOCKED_COUNT === 2209, "total bloqué : 2 201 (inchangé par ce lot)");

// --- 4. Revendication : identifiant libre = rien à revendiquer ---
handles._resetHandleClaims(); handles._resetVerifications();
let free = handles.requestHandleClaim("@UtilisateurLibre12345", {});
check(free.ok === false && free.code === "not_taken", "identifiant libre : revendication refusée (not_taken)");

// --- 5. Revendication : identifiants réservés à Steve = jamais ---
let rSteve = handles.requestHandleClaim("@SteveFame", {});
check(rSteve.ok === false && rSteve.code === "reserved_stevefame", "@SteveFame : revendication refusée");
let rSteve2 = handles.requestHandleClaim("@StevePronovost", {});
check(rSteve2.ok === false && rSteve2.code === "reserved_stevefame", "@StevePronovost : revendication refusée");
let rComp = handles.requestHandleClaim("@FameSoftware", {});
check(rComp.ok === false && rComp.code === "reserved_steve_company", "@FameSoftware : revendication refusée");

// --- 6. Revendication d'un identifiant bloqué (Taylor Swift) ---
let c1 = handles.requestHandleClaim("TaylorSwift", { requestedBy: "revendiquant-test" });
check(c1.ok === true && c1.code === "pending", "revendication TaylorSwift : enregistrée (pending)");
check((c1.claim.id || "").indexOf("XG-CLAIM-") === 0, "revendication : numéro XG-CLAIM-…");
check((c1.messageFr || "").indexOf(EMAIL) !== -1, "revendication : message FR avec le courriel");
check((c1.messageEn || "").indexOf(EMAIL) !== -1, "revendication : message EN avec le courriel");
check((c1.messageFr || "").indexOf("XG-CLAIM-") !== -1, "revendication : message FR avec le numéro");
check(c1.claim.kind === "celebrity", "revendication TaylorSwift : genre celebrity");
check(c1.claim.status === "pending", "revendication TaylorSwift : statut pending");
check(handles.getHandleClaimStatus("TaylorSwift") === "pending", "getHandleClaimStatus(TaylorSwift) = pending");

// Doublon en attente.
let c1b = handles.requestHandleClaim("@TaylorSwift", {});
check(c1b.ok === true && c1b.code === "already_pending", "revendication TaylorSwift : doublon already_pending");

// --- 7. Changement forcé : seul Steve (byOwner) ---
let noOwner = handles.forceHandleChange(c1.claim.id, {});
check(noOwner.ok === false && noOwner.code === "owner_only", "force sans byOwner : refusé (owner_only)");
let forced = handles.forceHandleChange(c1.claim.id, { byOwner: true });
check(forced.ok === true && forced.code === "forced", "force par Steve : changement forcé");
check(forced.claim.status === "forced", "revendication TaylorSwift : statut forced");
check(handles.getHandleClaimStatus("TaylorSwift") === "forced", "getHandleClaimStatus(TaylorSwift) = forced");
// Après le changement forcé, checkHandle accepte l'identifiant (remis au revendiquant).
let after = handles.checkHandle("@TaylorSwift", {});
check(after.status === "ok" && after.code === "verified_handover", "après force : identifiant accepté (verified_handover)");
check(after.badge === "gold", "après force : badge or");
check(after.claimAvailable === true, "verified_handover : claimAvailable = true");
// Revendication déjà traitée.
let again = handles.forceHandleChange(c1.claim.id, { byOwner: true });
check(again.ok === false && again.code === "already_decided", "force 2e fois : déjà traitée");
let againClaim = handles.requestHandleClaim("@TaylorSwift", {});
check(againClaim.ok === true && againClaim.code === "already_forced", "nouvelle revendication après force : already_forced");

// --- 8. Revendication refusée : l'identifiant reste à son titulaire ---
handles._resetHandleClaims(); handles._resetVerifications();
let c2 = handles.requestHandleClaim("@Rihanna", {});
check(c2.ok === true && c2.code === "pending", "revendication Rihanna : enregistrée");
let rejNoOwner = handles.rejectHandleClaim(c2.claim.id, {});
check(rejNoOwner.ok === false && rejNoOwner.code === "owner_only", "refus sans byOwner : refusé (owner_only)");
let rej = handles.rejectHandleClaim(c2.claim.id, { byOwner: true });
check(rej.ok === true && rej.code === "rejected", "refus par Steve : revendication rejetée");
check(handles.checkHandle("@Rihanna", {}).status === "blocked", "après refus : Rihanna toujours bloquée");

// --- 9. Revendication introuvable ---
let nf = handles.forceHandleChange("XG-CLAIM-9999-XXXX", { byOwner: true });
check(nf.ok === false && nf.code === "not_found", "force d'une revendication introuvable : not_found");

// --- 10. Revendication d'un identifiant déjà remis (titulaire vérifié) ---
handles._resetHandleClaims(); handles._resetVerifications();
let v = handles.requestVerification("@Eminem", {});
check(v.ok === true, "vérification Eminem : demande enregistrée");
let appr = handles.approveVerification(v.request.id, { byOwner: true });
check(appr.ok === true, "vérification Eminem : approuvée (titulaire)");
check(handles.checkHandle("@Eminem", {}).code === "verified_handover", "Eminem : remis au titulaire");
let c3 = handles.requestHandleClaim("@Eminem", { requestedBy: "autre-personne" });
check(c3.ok === true && c3.code === "pending", "revendication Eminem (déjà pris) : enregistrée");
check(c3.claim.previousStatus === "approved", "revendication Eminem : previousStatus = approved (déjà pris)");
let forced3 = handles.forceHandleChange(c3.claim.id, { byOwner: true });
check(forced3.ok === true && forced3.code === "forced", "force Eminem : changement forcé au revendiquant");
check(handles.checkHandle("@Eminem", {}).code === "verified_handover", "après force Eminem : identifiant accepté");

// --- 11. Nettoyage (ne pas laisser de données de test) ---
handles._resetHandleClaims(); handles._resetVerifications();
check(handles.getHandleClaims().length === 0, "nettoyage : aucune revendication restante");
check(handles.getVerificationRequests().length === 0, "nettoyage : aucune vérification restante");

console.log("PASS " + pass + "/" + (pass + fail) + (fail ? " — " + fail + " ECHEC(S)" : " — OK"));
process.exit(fail ? 1 : 0);
