#!/usr/bin/env node
/* XchanGe — demande de vérification par courriel : tests (8 déc. 2026).
   Ordre de Steve : les personnes et les compagnies soumettent leur demande
   de vérification / de déblocage d'un identifiant bloqué par courriel à
   famesoftwaresupport@gmail.com. Aucun identifiant bloqué remis sans
   vérification approuvée par le compte créateur de Steve.
   Usage : node tests/test-xchange-verification-email.js
   Vérifie : adresse présente dans tarifs / profils / chiffres, section
   d'aide FR/EN avec lien mailto, message de refus de checkHandle()
   (7 catégories bloquées) avec l'adresse, jamais pour @SteveFame ni
   pour les compagnies de Steve, demande de vérification avec l'adresse,
   refus Switch / édition de profil / messagerie, aucune mention de
   réseau social ajoutée, syntaxe JS des fichiers modifiés. */
"use strict";
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const DIR = path.join(__dirname, "..", "pages");
const JS = path.join(DIR, "assets", "js");
const EMAIL = "famesoftwaresupport@gmail.com";

let pass = 0, fail = 0;
function check(ok, label) {
  if (ok) { pass++; } else { fail++; console.log("ECHEC : " + label); }
}
function read(rel) { return fs.readFileSync(path.join(DIR, rel), "utf8"); }
function count(hay, needle) { return hay.split(needle).length - 1; }

// --- 1. Adresse présente dans chaque fichier modifié ---
const tarifs = read("tarifs.html");
const profils = read("profils.html");
const chiffres = read("chiffres.html");
const handles = read("assets/js/handles-reserves.js");
const profileEdit = read("assets/js/xchange-profile-edit.js");
const switchJs = read("assets/js/xchange-switch.js");
const messagerie = read("assets/js/xchange-messagerie.js");
const badges = read("assets/js/badges.js");
check(count(tarifs, EMAIL) >= 4, "tarifs.html : adresse présente (section FR/EN + mailto)");
check(count(profils, EMAIL) >= 20, "profils.html : adresse présente (section + 6 notes bloquées)");
check(count(chiffres, EMAIL) >= 2, "chiffres.html : adresse présente (carte identifiants bloqués)");
check(count(handles, EMAIL) >= 2, "handles-reserves.js : adresse présente");
check(count(profileEdit, EMAIL) >= 1, "xchange-profile-edit.js : adresse présente (repli)");
check(count(switchJs, EMAIL) >= 1, "xchange-switch.js : adresse présente (handle-blocked)");
check(count(messagerie, EMAIL) >= 1, "xchange-messagerie.js : adresse présente (refus conversation)");
check(count(badges, EMAIL) >= 1, "badges.js : adresse présente (en-tête)");

// --- 2. Section d'aide / vérification, FR d'abord + EN, lien mailto ---
for (const [name, html] of [["tarifs.html", tarifs], ["profils.html", profils]]) {
  check(html.includes('id="verification-identifiants"'), name + " : section id=verification-identifiants");
  check(html.includes('data-fr="Vérification — identifiants bloqués"'), name + " : titre FR");
  check(html.includes('data-en="Verification — blocked handles"'), name + " : titre EN");
  check(html.includes('href="mailto:' + EMAIL + '"'), name + " : lien mailto");
  check(html.includes("doivent soumettre leur demande de vérification / de déblocage par courriel"),
    name + " : texte FR (personnes et compagnies, par courriel)");
  check(html.includes("must submit their verification / unblocking request by email"),
    name + " : texte EN (persons and companies, by email)");
  check(html.includes("sans vérification approuvée par le compte créateur de Steve"),
    name + " : rappel FR (aucune remise sans vérification approuvée)");
  check(html.includes("without verification approved by Steve's creator account"),
    name + " : rappel EN (no handover without approved verification)");
}

// --- 3. Chaque note 'bloqué / réservé' de profils.html indique l'adresse ---
const blockedNotesFr = [
  "Leurs identifiants sont réservés.",
  "Les identifiants de célébrités sont bloqués pour les autres",
  "Aucun déblocage sans vérification, point final.",
  "Un identifiant bloqué ou réservé ne reçoit aucun badge blanc.",
  "@SteveFame est réservé à Steve."
];
for (const note of blockedNotesFr) {
  const i = profils.indexOf(note);
  check(i !== -1, "profils.html : note présente (« " + note.slice(0, 40) + "… »)");
  if (i !== -1) {
    const tail = profils.slice(i, i + 400);
    check(tail.includes(EMAIL), "profils.html : note suivie de l'adresse (« " + note.slice(0, 40) + "… »)");
  }
}

// --- 4. Message de refus de checkHandle() : adresse dans les 2 langues ---
const Handles = require(path.join(JS, "handles-reserves.js"));
check(Handles.VERIFICATION_EMAIL === EMAIL, "handles-reserves.js : VERIFICATION_EMAIL exporté");
check(Handles.BLOCKED_COUNT === 2209, "handles-reserves.js : 2 201 identifiants bloqués (BLOCKED_COUNT) — 2 196 + 1 (YouTube), 8 déc. 2026");
const blockedCases = [
  ["TaylorSwift", "célébrité"],
  ["AlbertEinstein", "personne historique décédée"],
  ["CocaCola", "compagnie mondiale"]
];
for (const [handle, kind] of blockedCases) {
  const r = Handles.checkHandle(handle, { isOwner: false });
  check(r.status === "blocked", "checkHandle(" + handle + ") : bloqué (" + kind + ")");
  check(r.messageFr && r.messageFr.includes(EMAIL), "checkHandle(" + handle + ") : message FR avec l'adresse");
  check(r.messageEn && r.messageEn.includes(EMAIL), "checkHandle(" + handle + ") : message EN avec l'adresse");
  check(r.verificationRequired === true, "checkHandle(" + handle + ") : verificationRequired");
}
// Jamais d'adresse pour ce qui n'est jamais remis, ni pour un identifiant libre.
const reserved = Handles.checkHandle("SteveFame", { isOwner: false });
check(reserved.status === "reserved", "checkHandle(SteveFame) : réservé à Steve");
check(!(reserved.messageFr || "").includes(EMAIL) && !(reserved.messageEn || "").includes(EMAIL),
  "checkHandle(SteveFame) : aucune adresse (jamais remis, pas de demande possible)");
const free = Handles.checkHandle("monidentifiantxyz", { isOwner: false });
check(free.status === "ok", "checkHandle(monidentifiantxyz) : disponible");
check(!(free.messageFr || "").includes(EMAIL), "checkHandle(monidentifiantxyz) : aucune adresse (libre)");

// --- 5. Demande de vérification : le message indique le courriel ---
const v = Handles.requestVerification("TaylorSwift", {});
check(v.ok === true && v.code === "pending", "requestVerification(TaylorSwift) : demande enregistrée");
check((v.messageFr || "").includes(EMAIL), "requestVerification : message FR avec l'adresse");
check((v.messageEn || "").includes(EMAIL), "requestVerification : message EN avec l'adresse");
check((v.messageFr || "").includes("XG-VERIF-"), "requestVerification : numéro de demande XG-VERIF-");

// --- 6. Refus Switch / édition de profil / messagerie (texte) ---
check(switchJs.includes('"handle-blocked": t("Identifiant bloqué, réservé ou invalide. Pour demander la vérification / le déblocage, écrivez à ' + EMAIL),
  "switch.js : message handle-blocked FR avec l'adresse");
check(switchJs.includes("To request verification / unblocking, write to " + EMAIL),
  "switch.js : message handle-blocked EN avec l'adresse");
check(profileEdit.includes("Cet identifiant ne peut pas être utilisé. Pour demander la vérification / le déblocage, écrivez à " + EMAIL),
  "profile-edit.js : repli avec l'adresse");
check(messagerie.includes('check.status === "blocked"'), "messagerie.js : test du statut bloqué (check.blocked n'existe pas)");
check(!messagerie.includes("check.blocked"), "messagerie.js : plus de test mort check.blocked");
check(messagerie.includes("Identifiant bloqué — impossible d'ouvrir une conversation. Pour demander la vérification / le déblocage, écrivez à " + EMAIL),
  "messagerie.js : refus avec l'adresse");

// --- 7. Aucune mention de réseau social ajoutée dans les pages modifiées ---
for (const [name, html] of [["tarifs.html", tarifs], ["profils.html", profils], ["chiffres.html", chiffres]]) {
  check(!/facebook/i.test(html), name + " : aucune mention de Facebook");
}

// --- 8. Syntaxe JS des fichiers modifiés ---
for (const f of ["handles-reserves.js", "badges.js", "xchange-profile-edit.js", "xchange-switch.js", "xchange-messagerie.js"]) {
  try {
    execSync("node --check " + JSON.stringify(path.join(JS, f)), { stdio: "pipe" });
    check(true, "syntaxe OK : " + f);
  } catch (e) { check(false, "syntaxe OK : " + f); }
}

console.log("Vérification courriel : " + pass + " réussis, " + fail + " échecs.");
process.exit(fail ? 1 : 0);
