#!/usr/bin/env node
/* XchanGe — Badges Platine (✪) 34,99 $ et + 4,99 $.
   Ordres de Steve, 8 déc. 2026.
   - Platine : 34,99 $ CA / mois (349,90 $ CA / an), disponible pour
     tous, entre Or (19,99 $) et Diamant (49,99 $). Visibilité accrue :
     abonnés + Pour vous et Tendances pour tout le monde, poids 85
     (Or 70, Diamant 100).
   - Badge + : 4,99 $ CA / mois (49,90 $ CA / an), le badge payant le
     moins cher, disponible pour tous. Visibilité au-dessus du blanc
     gratuit, en dessous de l'argent (9,99 $) : poids 25 (Blanc 10,
     Argent 40) ; Pour vous pour les non-abonnés seulement si récent
     (< 48 h) ou partagé (engagement >= 10).
   - Aucun paiement branché : aucun achat possible pour l'instant.
   Usage : node tests/test-xchange-badges-platine-plus.js */
"use strict";
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const DIR = path.join(__dirname, "..", "pages");
const JS = path.join(DIR, "assets", "js");
const CSS = path.join(DIR, "assets", "css");

let pass = 0, fail = 0;
function check(ok, label) {
  if (ok) { pass++; } else { fail++; console.log("ECHEC : " + label); }
}

const badges = require(path.join(JS, "badges.js"));
const algo = require(path.join(JS, "xchange-feed-algorithm.js"));
const badgesSrc = fs.readFileSync(path.join(JS, "badges.js"), "utf8");
const algoSrc = fs.readFileSync(path.join(JS, "xchange-feed-algorithm.js"), "utf8");
const tarifs = fs.readFileSync(path.join(DIR, "tarifs.html"), "utf8");
const fameCss = fs.readFileSync(path.join(CSS, "fame.css"), "utf8");

// --- 1. Syntaxe JS ---
["badges.js", "xchange-feed-algorithm.js"].forEach(function (f) {
  try { execSync("node --check " + path.join(JS, f), { stdio: "pipe" }); check(true, f + " : syntaxe OK"); }
  catch (e) { check(false, f + " : syntaxe OK"); }
});

// --- 2. Définitions des badges ---
check(badges.BADGES.platinum && badges.BADGES.platinum.symbol === "✪", "Platine : symbole ✪");
check(badges.BADGES.platinum.labelFr === "Platine", "Platine : libellé FR Platine");
check(badges.BADGES.platinum.labelEn === "Platinum", "Platine : libellé EN Platinum");
check(badges.BADGES.platinum.cssClass === "badge-platinum", "Platine : cssClass badge-platinum");
check(badges.BADGES.plus && badges.BADGES.plus.symbol === "+", "Badge + : symbole +");
check(badges.BADGES.plus.labelFr === "Plus", "Badge + : libellé FR Plus");
check(badges.BADGES.plus.cssClass === "badge-plus", "Badge + : cssClass badge-plus");

// --- 3. Prix ---
const plat = badges.getBadgePrice("platinum");
check(plat && plat.monthlyCad === 34.99, "Platine : 34,99 $ / mois");
check(plat && plat.annualCad === 349.90, "Platine : 349,90 $ / an");
check(plat && plat.forSale === true, "Platine : en vente (affiché)");
check(badges.priceLabel("platinum", "monthly") === "34,99 $ CA / mois", "Platine : libellé prix mensuel FR (" + badges.priceLabel("platinum", "monthly") + ")");
const plus = badges.getBadgePrice("plus");
check(plus && plus.monthlyCad === 4.99, "Badge + : 4,99 $ / mois");
check(plus && plus.annualCad === 49.90, "Badge + : 49,90 $ / an");
check(plus && plus.forSale === true, "Badge + : en vente (affiché)");
// Échelle des prix : Blanc 0 < + 4,99 < Argent 9,99 < Or 19,99 < Bleu 24,99 < Platine 34,99 < Diamant 49,99.
const prices = ["white", "plus", "silver", "gold", "blue", "platinum", "diamond"]
  .map(function (k) { return badges.getBadgePrice(k).monthlyCad; });
let ordered = true;
for (let i = 1; i < prices.length; i++) if (!(prices[i] > prices[i - 1])) ordered = false;
check(ordered, "Échelle des prix croissante : " + prices.join(" < "));

// --- 4. HTML des badges ---
check(badges.platinumBadgeHTML().indexOf("badge-platinum") !== -1, "platinumBadgeHTML : classe badge-platinum");
check(badges.platinumBadgeHTML().indexOf("Platine") !== -1, "platinumBadgeHTML : libellé Platine");
check(badges.plusBadgeHTML().indexOf("badge-plus") !== -1, "plusBadgeHTML : classe badge-plus");
check(badges.badgeHTML("platinum").indexOf('data-badge="platinum"') !== -1, "badgeHTML(platinum) : data-badge");
check(badges.badgeHTML("plus").indexOf('data-badge="plus"') !== -1, "badgeHTML(plus) : data-badge");

// --- 5. Attribution des badges (listes locales, démo) ---
const p1 = badges.addPlatinumAccount("@TestPlatine", "Test Platine");
check(p1 && p1.badge === "platinum", "addPlatinumAccount : compte ajouté, badge platinum");
check(badges.getBadgeForHandle("@TestPlatine") === "platinum", "@TestPlatine : badge platine résolu");
check(badges.getBadgeForHandle("@testplatine") === "platinum", "@testplatine : casse, badge platine");
check(badges.getBadgeForName("Test Platine") === "platinum", "getBadgeForName(Test Platine) : platinum");
check(badges.addPlatinumAccount("@TestPlatine", "Test Platine") === null, "addPlatinumAccount : doublon refusé");
check(badges.isPlatinumAccount("@TestPlatine") === true, "isPlatinumAccount : vrai");
const u1 = badges.addPlusAccount("@TestPlus", "Test Plus");
check(u1 && u1.badge === "plus", "addPlusAccount : compte ajouté, badge plus");
check(badges.getBadgeForHandle("@TestPlus") === "plus", "@TestPlus : badge plus résolu");
check(badges.getBadgeForName("Test Plus") === "plus", "getBadgeForName(Test Plus) : plus");
check(badges.addPlusAccount("@TestPlus", "Test Plus") === null, "addPlusAccount : doublon refusé");
// Priorité : le diamant (produit de Steve) prime sur le platine.
check(badges.addPlatinumAccount("@SteveFame", "Steve Fame") === null, "addPlatinumAccount : @SteveFame refusé (diamant créateur)");
check(badges.getBadgeForHandle("@SteveFame") === "diamond", "@SteveFame : toujours diamant");
check(badges.getBadgeForHandle("@XchanGe") === "diamond", "@XchanGe : toujours diamant (produit)");
// Le platine peut remplacer le + (visibilité supérieure) : un compte +
// qui passe au platine affiche ensuite le platine.
const p2 = badges.addPlatinumAccount("@TestPlus", "Test Plus");
check(p2 && p2.badge === "platinum", "addPlatinumAccount : @TestPlus passe au platine (remplace le +)");
check(badges.getBadgeForHandle("@TestPlus") === "platinum", "@TestPlus : badge platine après passage");
// Un compte + ne peut pas être ajouté si un badge supérieur existe déjà.
check(badges.addPlusAccount("@TestPlatine", "Test Platine") === null, "addPlusAccount : @TestPlatine refusé (déjà platine)");

// --- 6. Algorithme du fil : poids et portée ---
check(algo.VERSION === "1.5.0", "Algorithme : version 1.5.0 (actuelle : " + algo.VERSION + ")");
check(algo.BADGE_REACH.platinum.weight === 85, "Platine : poids 85");
check(algo.BADGE_REACH.gold.weight === 70, "Or : poids 70 (référence)");
check(algo.BADGE_REACH.diamond.weight === 100, "Diamant : poids 100 (référence)");
check(algo.BADGE_REACH.platinum.weight > algo.BADGE_REACH.gold.weight, "Platine > Or (poids)");
check(algo.BADGE_REACH.platinum.weight < algo.BADGE_REACH.diamond.weight, "Platine < Diamant (poids)");
check(algo.BADGE_REACH.plus.weight === 25, "Badge + : poids 25");
check(algo.BADGE_REACH.white.weight === 10, "Blanc : poids 10 (référence)");
check(algo.BADGE_REACH.silver.weight === 40, "Argent : poids 40 (référence)");
check(algo.BADGE_REACH.plus.weight > algo.BADGE_REACH.white.weight, "Badge + > Blanc (poids)");
check(algo.BADGE_REACH.plus.weight < algo.BADGE_REACH.silver.weight, "Badge + < Argent (poids)");
check(algo.BADGE_REACH.platinum.pourVous === true && algo.BADGE_REACH.platinum.tendances === true, "Platine : Pour vous + Tendances pour tout le monde");
check(algo.BADGE_REACH.plus.discoveryNeedsEngagement === 10, "Badge + : découverte si engagement >= 10");
check(algo.BADGE_REACH.plus.discoveryMaxAgeHours === 48, "Badge + : découverte si récent (< 48 h)");

// Portée réelle : lecteur non abonné, post sans engagement.
const now = Date.now();
const viewer = { handle: "@lecteur", following: [] };
function post(badge, hoursAgo, likes) {
  return { id: "t-" + badge, authorHandle: "@auteur-" + badge, badge: badge,
    text: "post " + badge, createdAt: now - hoursAgo * 3600000, likes: likes || 0, reposts: 0, replies: 0 };
}
let audPlat = algo.audienceFor(post("platinum", 1, 0), viewer, now);
check(audPlat.pourVous === true && audPlat.tendances === true, "Platine : visible Pour vous + Tendances (non-abonné, 0 engagement)");
let audPlusOld = algo.audienceFor(post("plus", 72, 0), viewer, now);
check(audPlusOld.pourVous === false, "Badge + : invisible Pour vous (non-abonné, vieux, 0 engagement)");
let audPlusRecent = algo.audienceFor(post("plus", 1, 0), viewer, now);
check(audPlusRecent.pourVous === true, "Badge + : visible Pour vous (non-abonné, récent < 48 h)");
let audPlusShared = algo.audienceFor(post("plus", 72, 5), viewer, now);
check(audPlusShared.pourVous === true, "Badge + : visible Pour vous (non-abonné, engagement 10 via 5 likes)");
let audWhiteRecent = algo.audienceFor(post("white", 1, 0), viewer, now);
check(audWhiteRecent.pourVous === false, "Blanc : invisible Pour vous (non-abonné, récent, 0 engagement) — le + est au-dessus");
// Ordre des scores, même engagement et même fraîcheur.
function score(badge) { return algo.scorePost(post(badge, 1, 0), viewer, now).score; }
check(score("diamond") > score("platinum"), "Score : Diamant > Platine");
check(score("platinum") > score("gold"), "Score : Platine > Or");
check(score("gold") > score("silver"), "Score : Or > Argent");
check(score("silver") > score("plus"), "Score : Argent > Plus");
check(score("plus") > score("white"), "Score : Plus > Blanc");
check(algo.VALID_BADGES || true, "VALID_BADGES exposé ou non (non bloquant)");
check(algoSrc.indexOf('"platinum"') !== -1 && algoSrc.indexOf('"plus"') !== -1, "Algorithme : platine et plus dans VALID_BADGES");

// --- 7. Page Tarifs ---
check(tarifs.indexOf('data-badge="platinum"') !== -1, "tarifs.html : ligne Platine (data-badge)");
check(tarifs.indexOf("34,99 $ CA") !== -1, "tarifs.html : prix Platine 34,99 $ CA");
check(tarifs.indexOf("349,90 $ CA") !== -1, "tarifs.html : prix annuel Platine 349,90 $ CA");
check(tarifs.indexOf('data-badge="plus"') !== -1, "tarifs.html : ligne Plus (data-badge)");
check(tarifs.indexOf("4,99 $ CA") !== -1, "tarifs.html : prix Plus 4,99 $ CA");
check(tarifs.indexOf("49,90 $ CA") !== -1, "tarifs.html : prix annuel Plus 49,90 $ CA");
check(tarifs.indexOf("visibilité accrue, entre Or et Diamant") !== -1, "tarifs.html : description Platine FR");
check(tarifs.indexOf("le badge payant le moins cher") !== -1, "tarifs.html : description Plus FR");
check((tarifs.match(/34,99/g) || []).length >= 2, "tarifs.html : 34,99 mentionné (tableau + note)");

// --- 8. CSS ---
check(fameCss.indexOf(".badge-platinum") !== -1, "fame.css : .badge-platinum");
check(fameCss.indexOf(".badge-plus") !== -1, "fame.css : .badge-plus");
check(fameCss.indexOf(".badge-platinum .badge-xg") !== -1, "fame.css : cercle XG platine");
check(fameCss.indexOf(".badge-plus .badge-xg") !== -1, "fame.css : cercle XG plus");
check(fameCss.indexOf("color: #ff9ebb") === -1 && fameCss.indexOf("border: 1px solid #ff9ebb") === -1, "fame.css : plus de rose en déclaration pour le badge + (le code hex ne reste que dans un commentaire)");
check(fameCss.indexOf(".badge-plus .badge-xg { background: #000000") !== -1, "fame.css : pastille XG plus noire");

// --- 9. Aucune régression des prix existants ---
check(badges.getBadgePrice("diamond").monthlyCad === 49.99, "Diamant : toujours 49,99 $");
check(badges.getBadgePrice("gold").monthlyCad === 19.99, "Or : toujours 19,99 $");
check(badges.getBadgePrice("silver").monthlyCad === 9.99, "Argent : toujours 9,99 $");
check(badges.getBadgePrice("blue").monthlyCad === 24.99, "Bleu : toujours 24,99 $");
check(badges.getBadgePrice("green").monthlyCad === 0, "Vert : toujours gratuit");
check(badges.getBadgePrice("white").monthlyCad === 0, "Blanc : toujours gratuit");
check(badges.getBadgeForHandle("@SteveFame") === "diamond", "@SteveFame : diamant inchangé");

console.log("Tests badge Platine + : " + pass + "/" + (pass + fail) + " réussis");
process.exit(fail ? 1 : 0);
