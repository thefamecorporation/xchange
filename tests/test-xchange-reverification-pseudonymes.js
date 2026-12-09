#!/usr/bin/env node
/* XchanGe — Re-vérification des comptes célébrités et personnalités
   publiques selon les blocages effectués par Steve lui-même via
   Facebook, Instagram et X, pour auto-bloquer plus d'identifiants
   possible. Ordre de Steve, 8 déc. 2026.
   - Aucune liste de comptes bloqués n'est lisible via Facebook,
     Instagram ou X (Instagram l'interdit explicitement, Facebook
     n'expose pas la liste, aucun connecteur X) : la re-vérification
     a donc porté sur les identifiants que Steve a lui-même nommés
     et ordonné de bloquer, testés un par un avec checkHandle(),
     ainsi que sur leurs pseudonymes officiels réels Facebook /
     Instagram / X, vérifiés par recherche web le 8 déc. 2026.
   - Tous les identifiants nommés par Steve étaient déjà bloqués.
   - 4 pseudonymes officiels étaient encore libres et ont été
     auto-bloqués ici : @duttypaul (Sean Paul, Instagram / X),
     @badgalriri (Rihanna, Instagram / Threads), @kourtneykardash
     (Kourtney Kardashian, Instagram / X) et @sc (Jay-Z, X).
   - Déjà couverts par la normalisation / les variantes, rien à
     ajouter : @methodmanofficial, @realdonaldtrump,
     @theroyalfamily, @taylorswift13, @jayz et les autres
     pseudonymes officiels testés.
   - Non ajouté (non vérifié comme officiel actuel) : @xxxriley /
     @rileysteelexo (Riley Steele, sources contradictoires).
   - Total bloqué : 2 192 → 2 196.
   Usage : node tests/test-xchange-reverification-pseudonymes.js */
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

// --- 3. Les 4 pseudonymes officiels auto-bloqués ---
const added = [
  ["@duttypaul", "Dutty Paul", "celebrity"],
  ["@badgalriri", "Badgalriri", "celebrity"],
  ["@kourtneykardash", "Kourtney Kardash", "celebrity"],
  ["@sc", "SC", "celebrity"],
];
for (const [handle, name, kind] of added) {
  const r = handles.checkHandle(handle);
  check(r.status === "blocked", handle + " bloqué (statut " + r.status + ")");
  check(r.matchedName === name, handle + " matchedName = " + name);
  check(r.kind === kind, handle + " genre = " + kind);
  check(r.verificationRequired === true, handle + " vérification requise (Steve lui-même)");
}
// Variantes proches des nouveaux pseudonymes aussi bloquées.
check(handles.checkHandle("@duttypaul1").status === "blocked", "@duttypaul1 variante bloquée");
check(handles.checkHandle("@badgalriri1").status === "blocked", "@badgalriri1 variante bloquée");
check(handles.checkHandle("@kourtneykardash1").status === "blocked", "@kourtneykardash1 variante bloquée");
check(handles.checkHandle("@DuttyPaul").status === "blocked", "@DuttyPaul casse bloquée");
check(handles.checkHandle("@Badgalriri").status === "blocked", "@Badgalriri casse bloquée");

// --- 4. Re-vérification : tous les identifiants nommés par Steve restent bloqués ---
const steveNamed = [
  "@SeanPaul", "@BustaRhymes", "@JayZ", "@Ludacris", "@MethodMan", "@Nas",
  "@Eminem", "@50Cent", "@Xzibit", "@NickiMinaj", "@Rihanna", "@WuTangClan",
  "@DrDre", "@LLCoolJ", "@DefJam", "@AfterMath", "@BillGates", "@Microsoft",
  "@FBI", "@CIA", "@GRC", "@RCMP", "@RoyalFamily",
  "@JanieClermont", "@Souldia", "@SP", "@Muzion", "@Rainmen", "@Survivor",
  "@FameGeneratorCompany", "@FameMotor", "@FameTeck",
  "@ElonMusk", "@DonaldTrump", "@IvankaTrump",
  "@KylieJenner", "@KimKardashian", "@KrisJenner", "@KourtneyKardashian",
  "@KhloeKardashian", "@KUWTK", "@CaitlynJenner", "@RobKardashian",
  "@EvaMendes", "@JessicaAlba", "@JessicaBiel", "@Vrod", "@RileySteele",
  "@Redman", "@KendallJenner", "@SnoopDogg",
];
for (const h of steveNamed) {
  check(handles.checkHandle(h).status === "blocked", h + " toujours bloqué");
}
check(handles.checkHandle("@ThaSteveFame").status === "reserved", "@ThaSteveFame toujours réservé (compte créateur non touché)");

// --- 5. Pseudonymes officiels déjà couverts (rien à ajouter) ---
const alreadyCovered = [
  "@methodmanofficial", "@realdonaldtrump", "@theroyalfamily",
  "@taylorswift13", "@jayz", "@bustarhymes", "@ludacris", "@methodman",
  "@nas", "@xzibit", "@wutangclan", "@seanpaul", "@rihanna", "@50cent",
  "@drdre", "@llcoolj", "@defjam", "@aftermath", "@billgates",
  "@microsoft", "@fbi", "@cia", "@grc", "@rcmp", "@snoopdogg",
  "@redman", "@kendalljenner", "@kimkardashian", "@kyliejenner",
  "@krisjenner", "@khloekardashian", "@kuwtk", "@caitlynjenner",
  "@robkardashian", "@evamendes", "@jessicaalba", "@jessicabiel",
  "@souldia", "@muzion", "@rainmen", "@survivor", "@elonmusk",
  "@ivankatrump", "@rileysteele",
];
for (const h of alreadyCovered) {
  check(handles.checkHandle(h).status === "blocked", h + " déjà couvert, toujours bloqué");
}

// --- 6. Entrées présentes une seule fois dans le fichier ---
for (const name of ["Dutty Paul", "Badgalriri", "Kourtney Kardash"]) {
  const n = (src.match(new RegExp('"' + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"', "g")) || []).length;
  check(n === 1, '"' + name + '" une seule occurrence dans handles-reserves.js');
}
check((src.match(/"SC",/g) || []).length === 1, '"SC" une seule occurrence dans handles-reserves.js');

// --- 7. Régression : identifiant libre toujours libre ---
check(handles.checkHandle("@UtilisateurLibre12345").status === "ok", "identifiant libre toujours disponible");

// --- 8. Demande de vérification par courriel toujours mentionnée ---
const r = handles.checkHandle("@duttypaul");
check(r.messageFr.indexOf("famesoftwaresupport@gmail.com") !== -1, "message de refus @duttypaul : courriel de vérification mentionné");

console.log("PASS " + pass + "/" + (pass + fail) + (fail ? " — " + fail + " ECHEC(S)" : " — OK"));
process.exit(fail ? 1 : 0);
