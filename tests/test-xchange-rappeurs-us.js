#!/usr/bin/env node
/* XchanGe — @SeanPaul, @BustaRhymes, @JayZ, @Ludacris, @MethodMan,
   @Nas, @Eminem, @50Cent, @Xzibit, @NickiMinaj, @Rihanna, @WuTangClan,
   @DrDre : identifiants bloqués.
   Ordre de Steve, 8 déc. 2026 :
   - Déjà bloqués avant modification : @JayZ (« Jay-Z »), @Eminem,
     @50Cent (« 50 Cent »), @NickiMinaj, @Rihanna, @DrDre (« Dr Dre »)
     — la normalisation enlève espaces et tirets, donc @JayZ, @50Cent
     et @DrDre correspondent aux entrées existantes.
   - Ajoutés : @SeanPaul, @BustaRhymes, @Ludacris, @MethodMan, @Nas,
     @Xzibit et @WuTangClan (CELEBRITY_NAMES) — bloqués, badge or
     après vérification préalable approuvée par Steve lui-même.
   - @LLCoolJ (« LL Cool J ») était DÉJÀ bloqué — aucun ajout
     nécessaire pour lui.
   - @BillGates (« Bill Gates ») et @Microsoft (« Microsoft »)
     étaient DÉJÀ bloqués — aucun ajout nécessaire pour eux.
   - @DefJam ajouté (COMPANY_NAMES, maison de disques Def Jam) et
     @AfterMath ajouté (COMPANY_NAMES, maison de disques Aftermath
     Entertainment) — bloqués, genre company, badge or après
     vérification préalable approuvée par Steve lui-même.
   - Total bloqué : 2 176 → 2 185.
   Usage : node tests/test-xchange-rappeurs-us.js */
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

// --- 2. Les 13 identifiants demandés sont bloqués, genre celebrity ---
handles._resetVerifications();
const LOT13 = ["@SeanPaul", "@BustaRhymes", "@JayZ", "@Ludacris", "@MethodMan", "@Nas", "@Eminem", "@50Cent", "@Xzibit", "@NickiMinaj", "@Rihanna", "@WuTangClan", "@DrDre"];
for (const handle of LOT13) {
  const r = handles.checkHandle(handle, { isOwner: false });
  check(r.status === "blocked" && r.kind === "celebrity",
    handle + " : bloqué, kind celebrity (status=" + r.status + ", kind=" + r.kind + ")");
  check(r.verificationRequired === true, handle + " : vérification requise");
  check(r.messageFr.indexOf("famesoftwaresupport@gmail.com") !== -1, handle + " : message FR indique le courriel");
  check(r.messageEn.indexOf("famesoftwaresupport@gmail.com") !== -1, handle + " : message EN indique le courriel");
}

// --- 3. Les 7 nouveautés sont bien présentes dans CELEBRITY_NAMES ---
for (const name of ["Sean Paul", "Busta Rhymes", "Ludacris", "Method Man", "Nas", "Xzibit", "Wu-Tang Clan"]) {
  check((src.match(new RegExp("\"" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\"", "g")) || []).length === 1,
    "\"" + name + "\" : une seule occurrence dans handles-reserves.js");
}

// --- 4. Les 6 déjà bloqués correspondent bien par normalisation ---
for (const name of ["Jay-Z", "Eminem", "50 Cent", "Nicki Minaj", "Rihanna", "Dr Dre"]) {
  check((src.match(new RegExp("\"" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\"", "g")) || []).length === 1,
    "\"" + name + "\" : déjà présent, une seule occurrence (pas de doublon ajouté)");
}

// --- 5. Casse et variantes proches ---
check(handles.checkHandle("@seanpaul", { isOwner: false }).status === "blocked", "@seanpaul : insensible à la casse");
check(handles.checkHandle("@BustaRhymes1", { isOwner: false }).status === "blocked", "@BustaRhymes1 : variante proche bloquée");
check(handles.checkHandle("@Nas1", { isOwner: false }).status === "blocked", "@Nas1 : variante proche bloquée");
check(handles.checkHandle("@WuTangClan", { isOwner: false }).status === "blocked", "@WuTangClan : sigle exact bloqué");
check(handles.checkHandle("Wu-Tang Clan", { isOwner: false }).status === "blocked", "Wu-Tang Clan : avec tiret et espace, bloqué");
check(handles.checkHandle("@jayz", { isOwner: false }).status === "blocked", "@jayz : insensible à la casse, déjà bloqué");
check(handles.checkHandle("@50cent", { isOwner: false }).status === "blocked", "@50cent : sans espace, déjà bloqué");

// --- 6. Demande de vérification : badge or ---
const req = handles.requestVerification("@SeanPaul", {});
check(req.ok === true && req.request && req.request.badge === "gold",
  "@SeanPaul : demande de vérification, badge or");
handles._resetVerifications();

// --- 7. @DefJam et @AfterMath : bloqués, genre company ---
for (const handle of ["@DefJam", "@AfterMath"]) {
  const r = handles.checkHandle(handle, { isOwner: false });
  check(r.status === "blocked" && r.kind === "company",
    handle + " : bloqué, kind company (status=" + r.status + ", kind=" + r.kind + ")");
  check(r.verificationRequired === true, handle + " : vérification requise");
  check(r.messageFr.indexOf("famesoftwaresupport@gmail.com") !== -1, handle + " : message FR indique le courriel");
  check(r.messageEn.indexOf("famesoftwaresupport@gmail.com") !== -1, handle + " : message EN indique le courriel");
}
check((src.match(/"Def Jam"/g) || []).length === 1, "\"Def Jam\" : une seule occurrence dans handles-reserves.js");
check((src.match(/"Aftermath"/g) || []).length === 1, "\"Aftermath\" : une seule occurrence dans handles-reserves.js");
check(handles.checkHandle("@defjam", { isOwner: false }).status === "blocked", "@defjam : insensible à la casse");
check(handles.checkHandle("@AfterMath1", { isOwner: false }).status === "blocked", "@AfterMath1 : variante proche bloquée");
const reqDef = handles.requestVerification("@DefJam", {});
check(reqDef.ok === true && reqDef.request && reqDef.request.badge === "gold",
  "@DefJam : demande de vérification, badge or");
handles._resetVerifications();

// --- 8. @LLCoolJ, @BillGates et @Microsoft : déjà bloqués ---
check(handles.checkHandle("@LLCoolJ", { isOwner: false }).status === "blocked" &&
  handles.checkHandle("@LLCoolJ", { isOwner: false }).kind === "celebrity",
  "@LLCoolJ : déjà bloqué, kind celebrity");
check(handles.checkHandle("@BillGates", { isOwner: false }).status === "blocked" &&
  handles.checkHandle("@BillGates", { isOwner: false }).kind === "celebrity",
  "@BillGates : déjà bloqué, kind celebrity");
check(handles.checkHandle("@Microsoft", { isOwner: false }).status === "blocked" &&
  handles.checkHandle("@Microsoft", { isOwner: false }).kind === "company",
  "@Microsoft : déjà bloqué, kind company");

// --- 9. @FBI et @CIA : bloqués, genre organization, badge bleu ---
for (const handle of ["@FBI", "@CIA", "@GRC", "@RCMP"]) {
  const r = handles.checkHandle(handle, { isOwner: false });
  check(r.status === "blocked" && r.kind === "organization",
    handle + " : bloqué, kind organization (status=" + r.status + ", kind=" + r.kind + ")");
  check(r.verificationRequired === true, handle + " : vérification requise");
  check(r.messageFr.indexOf("famesoftwaresupport@gmail.com") !== -1, handle + " : message FR indique le courriel");
  check(r.messageEn.indexOf("famesoftwaresupport@gmail.com") !== -1, handle + " : message EN indique le courriel");
}
check((src.match(/"FBI"/g) || []).length === 1, "\"FBI\" : une seule occurrence dans handles-reserves.js");
check((src.match(/"CIA"/g) || []).length === 1, "\"CIA\" : une seule occurrence dans handles-reserves.js");
check((src.match(/"GRC"/g) || []).length === 1, "\"GRC\" : une seule occurrence dans handles-reserves.js");
check((src.match(/"RCMP"/g) || []).length === 1, "\"RCMP\" : une seule occurrence dans handles-reserves.js");
check((src.match(/"Gendarmerie royale du Canada"/g) || []).length === 1, "\"Gendarmerie royale du Canada\" : une seule occurrence");
check((src.match(/"Royal Canadian Mounted Police"/g) || []).length === 1, "\"Royal Canadian Mounted Police\" : une seule occurrence");
check(handles.checkHandle("@fbi", { isOwner: false }).status === "blocked", "@fbi : insensible à la casse");
check(handles.checkHandle("@CIA1", { isOwner: false }).status === "blocked", "@CIA1 : variante proche bloquée");
check(handles.checkHandle("@grc", { isOwner: false }).status === "blocked", "@grc : insensible à la casse");
check(handles.checkHandle("Gendarmerie royale du Canada", { isOwner: false }).status === "blocked", "Gendarmerie royale du Canada : nom complet bloqué");
check(handles.checkHandle("@RoyalCanadianMountedPolice", { isOwner: false }).status === "blocked", "@RoyalCanadianMountedPolice : nom complet bloqué");
const reqFbi = handles.requestVerification("@FBI", {});
check(reqFbi.ok === true && reqFbi.request && reqFbi.request.badge === "blue",
  "@FBI : demande de vérification, badge bleu");
handles._resetVerifications();

// --- 10. Total bloqué ---
check(handles.BLOCKED_COUNT === 2209, "total bloqué : 2 201 (2 196 + 1)");

// --- 11. @RoyalFamily : bloquée, genre celebrity, badge or ---
check(handles.checkHandle("@RoyalFamily", { isOwner: false }).status === "blocked" &&
  handles.checkHandle("@RoyalFamily", { isOwner: false }).kind === "celebrity",
  "@RoyalFamily : bloquée, kind celebrity");
check(handles.checkHandle("@royalfamily", { isOwner: false }).status === "blocked", "@royalfamily : insensible à la casse");
check(handles.checkHandle("Royal Family", { isOwner: false }).status === "blocked", "Royal Family : avec espace, bloquée");
check((src.match(/"Royal Family"/g) || []).length === 1, "\"Royal Family\" : une seule occurrence dans handles-reserves.js");
const reqRoyal = handles.requestVerification("@RoyalFamily", {});
check(reqRoyal.ok === true && reqRoyal.request && reqRoyal.request.badge === "gold",
  "@RoyalFamily : demande de vérification, badge or");
handles._resetVerifications();

// --- 12. @ThaSteveFame : déjà réservé (variante de @SteveFame) ---
check(handles.checkHandle("@ThaSteveFame", { isOwner: false }).status === "reserved" &&
  handles.checkHandle("@ThaSteveFame", { isOwner: false }).code === "reserved_stevefame",
  "@ThaSteveFame : déjà réservé, code reserved_stevefame");
check(handles.checkHandle("@SteveFame", { isOwner: false }).status === "reserved",
  "@SteveFame : toujours réservé au créateur, non touché");

// --- 13. Régression : un identifiant libre reste libre ---
check(handles.checkHandle("@UtilisateurLibre456", { isOwner: false }).status !== "blocked",
  "@UtilisateurLibre456 : libre (non bloqué)");

console.log("RappeursUS : " + pass + " réussis, " + fail + " échecs.");
process.exit(fail ? 1 : 0);
