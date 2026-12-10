#!/usr/bin/env node
/**
 * generate-calendar.js — XchanGe ads-365 : calendrier 365 jours, déterministe.
 * Usage : node scripts/generate-calendar.js [AAAA-MM-JJ] [AAAA-MM-JJ]
 *   sans argument : aujourd'hui (heure de Toronto) ; avec 2 dates : plage.
 * Sortie JSON : un créneau par compte et par heure, 07:00-21:00 Toronto.
 * Règles (identiques à data/calendar-365.json) :
 *   - 15 comptes, chacun son propre produit, 1 pub/heure/compte.
 *   - langue FR puis EN en alternance chaque heure ; la langue de 07:00
 *     alterne selon la parité du jour (pair = FR, impair = EN).
 *   - variante de texte A (Facebook) jours pairs, B (Instagram) jours impairs.
 *   - compte i publié à HH:15 + 2i minutes (HH:15 à HH:43).
 *   - @SteveFame exclu : jamais dans la liste.
 * Aucun secret, aucune écriture réseau : ce script ne fait que calculer.
 */
const fs = require("fs");
const path = require("path");
const accounts = require("../data/accounts.json").accounts;
const START = new Date("2026-12-10T00:00:00-05:00");

function dayIndex(dateStr) {
  const d = new Date(dateStr + "T00:00:00-05:00");
  return Math.round((d - START) / 86400000);
}
function slotsFor(dateStr) {
  const di = dayIndex(dateStr);
  if (di < 0 || di > 364) throw new Error("Date hors calendrier 365 jours (2026-12-10 .. 2027-12-09) : " + dateStr);
  const baseLang = di % 2 === 0 ? "fr" : "en";
  const variant = di % 2 === 0 ? "A" : "B";
  const slots = [];
  for (let hour = 7; hour <= 21; hour++) {
    const lang = (hour - 7) % 2 === 0 ? baseLang : (baseLang === "fr" ? "en" : "fr");
    accounts.forEach((a, i) => {
      slots.push({ date: dateStr, day_index: di, hour, minute: 15 + i * 2,
        account: a.account, product: a.product, lang, variant,
        link: a.link, video: `video-30s-xchange-${a.video_slug}-${lang}-9x16.mp4` });
    });
  }
  return slots;
}
function main() {
  const args = process.argv.slice(2);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Toronto" });
  const from = args[0] || today, to = args[1] || from;
  let out = [], cur = new Date(from + "T00:00:00-05:00"), end = new Date(to + "T00:00:00-05:00");
  while (cur <= end) {
    out = out.concat(slotsFor(cur.toISOString().slice(0, 10)));
    cur = new Date(cur.getTime() + 86400000);
  }
  console.log(JSON.stringify({ generated: new Date().toISOString(), slots: out }, null, 2));
}
if (require.main === module) main();
module.exports = { slotsFor, dayIndex };
