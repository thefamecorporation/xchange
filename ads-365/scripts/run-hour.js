#!/usr/bin/env node
/**
 * run-hour.js — XchanGe ads-365 : exécution d'une heure de diffusion.
 * Usage : node scripts/run-hour.js [--date AAAA-MM-JJ] [--hour H] [--dry-run]
 * Étapes (fail-closed, dans l'ordre) :
 *   1. Fenêtre 07:00-21:00 Toronto, sinon rien.
 *   2. data/state.json : si paused=true, rien (Steve seul lève la pause).
 *   3. data/approvals.json : si la date n'est pas approuvée (approbation
 *      unique à 15:16 la veille), rien et aucun pointeur n'avance.
 *   4. Audience : FameAudience.decide() -> palier + décalage + bonus.
 *   5. Créneaux du jour via generate-calendar.js ; anti-doublon : un
 *      (compte x produit x langue x variante) déjà dans published[] ce
 *      jour-là est sauté.
 *   6. Publication via le serveur (POST /api/xchange/ads/publish, Kit1 —
 *      voir docs/SPEC-serveur-multi-comptes.md). Tant que la route répond
 *      404 ou qu'aucune session multi-comptes n'existe, le runner s'arrête
 *      en DRY-RUN : il écrit le plan dans data/last-run.json, ne publie
 *      rien, et met paused=true avec la raison exacte.
 *   7. En cas de 403 / 429 / "trop de publications" : ARRÊT IMMÉDIAT,
 *      paused=true, journalisation, aucune reprise automatique.
 * Variables d'environnement (aucun secret en dur, jamais) :
 *   FAME_SERVER_URL (défaut https://fame-server.thastevefame.workers.dev)
 *   XCHANGE_PUBLISH_TOKEN : jeton serveur fourni par l'environnement
 *     GitHub Actions (secret), jamais commité, jamais loggé.
 *   ADS_DRY_RUN=1 : force le mode plan seul (défaut tant que la route
 *     serveur n'existe pas).
 */
const fs = require("fs");
const path = require("path");
const { slotsFor } = require("./generate-calendar");
const FameAudience = require("./fame-audience");

const ROOT = path.join(__dirname, "..");
const SERVER = process.env.FAME_SERVER_URL || "https://fame-server.thastevefame.workers.dev";
const DRY = process.env.ADS_DRY_RUN === "1" || !process.env.XCHANGE_PUBLISH_TOKEN;

function load(p) { return JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8")); }
function save(p, obj) { fs.writeFileSync(path.join(ROOT, p), JSON.stringify(obj, null, 2) + "\n"); }
function torontoNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "America/Toronto" }));
}
function pause(state, reason) {
  state.paused = true; state.pause_reason = reason;
  state.paused_at = new Date().toISOString();
  save("data/state.json", state);
  return state;
}

async function main() {
  const args = process.argv.slice(2);
  const dateArg = (args[args.indexOf("--date") + 1]) || null;
  const hourArg = (args[args.indexOf("--hour") + 1]) || null;
  const dryRun = args.includes("--dry-run") || DRY;
  const now = torontoNow();
  const date = dateArg || now.toISOString().slice(0, 10);
  const hour = hourArg ? parseInt(hourArg, 10) : now.getHours();

  const state = load("data/state.json");
  const approvals = load("data/approvals.json");
  const run = { date, hour, at: new Date().toISOString(), dry_run: dryRun, published: [], skipped: [], status: "ok" };

  if (hour < 7 || hour > 21) { run.status = "hors_fenetre"; console.log(JSON.stringify(run, null, 2)); return; }
  if (state.paused) { run.status = "paused"; run.reason = state.pause_reason; console.log(JSON.stringify(run, null, 2)); return; }
  const approval = (approvals.days || []).find(d => d.date === date);
  if (!approval || approval.approuve !== true) {
    run.status = "non_approuve";
    run.reason = "Aucune approbation a 15:16 pour " + date + " (une seule approbation par jour, Steve).";
    console.log(JSON.stringify(run, null, 2)); return;
  }

  // Audience : serveur si dispo, sinon local/inconnu -> palier UNKNOWN/BASE.
  let audience = { onlineNow: null, source: "none" };
  try {
    const srv = await FameAudience.fetchServerSummary();
    if (srv) audience = { onlineNow: srv.onlineNow, source: "server" };
  } catch (e) { /* repli : inconnu, jamais bloquant */ }
  const decision = FameAudience.decide({ onlineNow: audience.onlineNow, source: audience.source, topProducts: state.top_products || [] });
  run.audience = decision;

  const slots = slotsFor(date).filter(s => s.hour === hour);
  const doneToday = new Set((state.published || []).filter(p => p.date === date).map(p => `${p.account}|${p.lang}|${p.variant}`));
  const plan = [];
  for (const slot of slots) {
    const key = `${slot.account}|${slot.lang}|${slot.variant}`;
    if (doneToday.has(key)) { run.skipped.push({ ...slot, reason: "deja publie aujourd'hui (anti-doublon)" }); continue; }
    plan.push({ ...slot, minute: 15 + slots.indexOf(slot) * decision.staggerMin, stagger_min: decision.staggerMin });
  }
  run.plan = plan;

  if (dryRun) {
    run.status = "dry_run_plan_only";
    run.reason = "Mode plan seul : route serveur /api/xchange/ads/publish absente ou jeton absent. Aucune publication, aucun pointeur avance.";
    save("data/last-run.json", run);
    console.log(JSON.stringify(run, null, 2)); return;
  }

  // Publication réelle (route Kit1). Un seul échec -> arrêt immédiat.
  for (const slot of plan) {
    const res = await fetch(`${SERVER}/api/xchange/ads/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.XCHANGE_PUBLISH_TOKEN },
      body: JSON.stringify({ account: slot.account, product: slot.product, lang: slot.lang, text_variant: slot.variant, video: slot.video, link: slot.link, date: slot.date, hour: slot.hour }),
    }).catch(() => null);
    if (!res || !res.ok) {
      const code = res ? res.status : "sans reponse";
      run.status = "blocked";
      run.reason = `Publication refusee (${code}) sur ${slot.account} a ${slot.hour}:${slot.minute}. Arret immediat, pause posee.`;
      pause(state, run.reason);
      save("data/last-run.json", run);
      console.log(JSON.stringify(run, null, 2));
      process.exit(1);
    }
    const body = await res.json().catch(() => ({}));
    run.published.push({ ...slot, url: body.url || null });
    state.published = state.published || [];
    state.published.push({ date, hour: slot.hour, account: slot.account, lang: slot.lang, variant: slot.variant, url: body.url || null });
  }
  state.last_run = run.at;
  save("data/state.json", state);
  save("data/last-run.json", run);
  console.log(JSON.stringify(run, null, 2));
}
main().catch(e => { console.error(e); process.exit(1); });
