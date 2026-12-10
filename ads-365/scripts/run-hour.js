#!/usr/bin/env node
/**
 * run-hour.js — XchanGe ads-365 : exécution d'une heure de diffusion.
 * Usage : node scripts/run-hour.js [--date AAAA-MM-JJ] [--hour H] [--dry-run]
 * Base : staging étape 5 (persistance B3, 2026-12-10), elle-même basée sur
 * la version live commit fa0b0f24 (dépôt thefamecorporation/xchange).
 * Les correctifs des étapes 5 (E5-1 clé anti-doublon avec heure, E5-2
 * checkpoint incrémental, E5-3 élagage 7 jours, E5-4 envoi de `text`)
 * sont REPRIS tels quels ci-dessous — ne pas les perdre à la poussée.
 *
 * ÉTAPE 7 (staging, 2026-12-10) : payload complet + vidéos R2.
 *   E7-1. `media_url` explicite : le runner envoie désormais, en plus de
 *          `text`, la `media_url` publique R2 du créneau
 *          (`<serveur>/api/xchange/media/file/ads/<compte>/<fichier>`).
 *          L'étape 5 avait choisi de ne pas l'envoyer (le serveur la
 *          dérive lui-même quand elle est absente — v1.3.65, lignes
 *          15044-15048). L'envoi explicite ne change rien côté serveur
 *          (même vérification R2, mêmes 409), mais rend le payload
 *          auto-suffisant et le `last-run.json` auditable (la vidéo
 *          servie est visible dans le journal du run).
 *   E7-2. Pré-vérification R2 : avant toute publication, le runner
 *          contrôle chaque vidéo via l'URL publique `media/file`
 *          (GET + `Range: bytes=0-0`, 1 octet). Un créneau dont la
 *          vidéo est absente (404) ou invérifiable (réseau / statut
 *          inattendu) est SAUTÉ (raison consignée dans `run.skipped`),
 *          les autres créneaux sont publiés normalement. La route
 *          refuse de toute façon un créneau sans vidéo (400
 *          `video_required`, 409 `video_missing` — v1.3.65) : il n'y a
 *          donc AUCUNE publication « texte seul », et un créneau sans
 *          vidéo ne met plus toute l'heure en pause (ancien
 *          comportement : premier 409 → arrêt immédiat + pause).
 *   E7-3. Validation stricte du texte côté runner (1-1000 caractères,
 *          lien canonique présent — mêmes règles que la route v1.3.65,
 *          lignes 15029-15030) : un texte invalide fait sauter le
 *          créneau au lieu de faire échouer toute l'heure en 400.
 *          Le texte est désormais résolu aussi en dry-run (l'étape 5
 *          ne le résolvait qu'en mode réel) : le plan du dry-run
 *          prouve alors texte + vidéo pour chaque créneau.
 * Étapes (fail-closed, dans l'ordre) :
 *   1. Fenêtre 07:00-21:00 Toronto, sinon rien.
 *   2. data/state.json : si paused=true, rien (Steve seul lève la pause).
 *   3. [SUPPRIMÉ — ÉTAPE 9, décision Steve 2026-12-10 11:05 :
 *      automatique total, sans approbation quotidienne. Le runner
 *      ne consulte plus data/approvals.json ; la pause (state.json
 *      `paused`, levée par Steve seul) est le seul interrupteur.]
 *   4. Audience : FameAudience.decide() -> palier + décalage + bonus.
 *   5. Créneaux du jour via generate-calendar.js ; anti-doublon : un
 *      (compte x date x heure x langue x variante) déjà dans published[]
 *      est sauté. [ÉTAPE 5 : heure ajoutée à la clé, E5-1.]
 *   5b. [ÉTAPE 7] Pour chaque créneau : texte résolu depuis
 *      data/texts.json + vidéo pré-vérifiée en R2. Texte manquant /
 *      invalide ou vidéo absente / invérifiable → créneau sauté,
 *      raison consignée, les autres créneaux continuent.
 *   6. Publication via le serveur (POST /api/xchange/ads/publish, Kit1 —
 *      voir docs/SPEC-serveur-multi-comptes.md). Tant que la route répond
 *      404 ou qu'aucune session multi-comptes n'existe, le runner s'arrête
 *      en DRY-RUN : il écrit le plan dans data/last-run.json, ne publie
 *      rien, et met paused=true avec la raison exacte.
 *   6b. [ÉTAPE 8] Pacing : ≥ 90 s entre deux publications (voir E8
 *      ci-dessous) — sans lui, seule la 1re pub de l'heure passe.
 *   7. En cas de 403 / 429 / "trop de publications" : ARRÊT IMMÉDIAT,
 *      paused=true, journalisation, aucune reprise automatique.
 *      (Un 400/409 résiduel — pré-vérification contournée par une course
 *      ou une divergence — arrête aussi l'heure : anomalie à examiner.)
 *
 * ÉTAPE 8 (staging, 2026-12-10) : pacing entre publications.
 *   E8-1. Le serveur refuse toute publication < 90 s après la
 *          précédente (429 `ads_too_soon`, v1.3.65
 *          `xchangeAdsCapsViolation` : écart mesuré entre la
 *          réception du POST courant et le `created_at` de la
 *          dernière ligne de `xchange_ads_log`). Sans pacing, les
 *          15 pubs de l'heure partent en rafale et seule la 1re
 *          passe, la 2e déclenchant l'arrêt immédiat + pause.
 *   E8-2. Attente appliquée : 95 s (90 s + 5 s de marge d'horloge)
 *          entre le début de deux POST successifs. L'écart est
 *          mesuré entre débuts de POST : le serveur voit donc
 *          ≥ 95 s entre réceptions. 14 intervalles × 95 s =
 *          22 min 10 s : la dernière pub part vers HH:37, avant
 *          la fin de fenêtre HH:43.
 *   E8-3. Reprise : `state.last_publish_at` (persisté avec le
 *          checkpoint E5-2 après chaque publication) fait aussi
 *          attendre la 1re publication d'un run relancé dans la
 *          même heure, si la précédente est trop récente.
 *   E8-4. Journal : chaque entrée de `run.published` porte
 *          `published_at` + `gap_s` (écart réel depuis le POST
 *          précédent, 1 décimale) ; `run.pacing` résume le plan
 *          (dry-run) ou la fenêtre réelle (run réel) avec
 *          `window_ok` (fenêtre ≤ 28 min, HH:15 → HH:43).
 *   E8-5. `ADS_PACING_MS` : surcharge de test uniquement (bac à
 *          sable). La valeur appliquée est plancher à 90 000 ms :
 *          on ne peut pas descendre sous le plafond serveur.
 *
 * ÉTAPE 9 (staging, 2026-12-10) : automatique total — suppression
 * de l'approbation quotidienne (décision Steve 2026-12-10 11:05).
 *   E9-1. Le runner ne consulte plus `data/approvals.json`
 *          (ni lecture du fichier, ni vérification de la date) :
 *          il publie dès que la pause est levée. Le fichier
 *          `data/approvals.json` n'est ni lu ni exigé — un run
 *          avec le fichier absent publie normalement.
 *   E9-2. La pause (`state.json` `paused`, levée par Steve seul)
 *          reste le SEUL interrupteur : `paused=true` arrête
 *          toujours le run avant toute publication, sans rien
 *          publier et sans faire avancer aucun pointeur. La pause
 *          n'est ni levée ni modifiée par ce correctif.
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
// ÉTAPE 8 (E8-2/E8-5) : pacing entre publications. Plancher serveur
// 90 s (429 `ads_too_soon` sinon) ; appliqué 95 s (90 + 5 de marge
// d'horloge). `ADS_PACING_MS` = surcharge de test uniquement, jamais
// sous 90 000 ms. Fenêtre HH:15 → HH:43 = 28 min.
const PACING_MIN_S = 90;
const PACING_MS = Math.max(PACING_MIN_S * 1000, Number(process.env.ADS_PACING_MS) || (PACING_MIN_S + 5) * 1000);
const PACING_WINDOW_LIMIT_S = 28 * 60;
function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
// ÉTAPE 8 (E8-4) : résumé du pacing pour le journal du run.
// window_s = fenêtre planifiée ((n-1) intervalles) en dry-run ;
// en run réel, l'appelant écrase window_s par la fenêtre mesurée.
function pacingPlan(n) {
  const windowS = n > 0 ? (n - 1) * PACING_MS / 1000 : 0;
  return {
    min_seconds_between_posts: PACING_MIN_S,
    applied_ms: PACING_MS,
    margin_s: (PACING_MS - PACING_MIN_S * 1000) / 1000,
    slots: n,
    window_s: windowS,
    window_limit_s: PACING_WINDOW_LIMIT_S,
    window_ok: windowS <= PACING_WINDOW_LIMIT_S,
  };
}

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
// ÉTAPE 5 (E5-1) : clé anti-doublon. L'heure fait partie de la clé :
// un même compte publie 15 fois par jour (une par heure), avec la même
// langue une heure sur deux et la même variante toute la journée.
// Sans l'heure, la première publication du jour bloquait toutes les
// suivantes de même langue (13 créneaux perdus par compte et par jour).
function slotKey(s) {
  return `${s.account}|${s.date}|${s.hour}|${s.lang}|${s.variant}`;
}
// ÉTAPE 5 (E5-3) : élagage de state.published[] — on ne garde que les
// 7 derniers jours (l'anti-doublon ne filtre que la date courante).
// Sans ça, state.json contiendrait 82 125 entrées en fin de campagne.
function prunePublished(state, dateStr) {
  const cutoff = new Date(dateStr + "T00:00:00-05:00");
  cutoff.setDate(cutoff.getDate() - 7);
  const cutoffStr = cutoff.toISOString().slice(0, 10);
  state.published = (state.published || []).filter(p => p.date >= cutoffStr);
  return state;
}
// ÉTAPE 7 (E7-1) : identifiant normalisé du compte, tel que le serveur
// le calcule (v1.3.65 normalizeXchangeHandle : minuscules, sans @,
// sans espaces). Sert à construire la clé R2 ads/<compte>/<fichier>.
function handleOf(account) {
  return String(account || "").trim().toLowerCase().replace(/^@+/, "").replace(/\s+/g, "");
}
// ÉTAPE 7 (E7-1) : URL publique R2 de la vidéo du créneau — la même
// que le serveur dérive quand `media_url` est absente (v1.3.65, lignes
// 15044-15048), envoyée ici explicitement dans le payload.
function mediaUrlFor(slot) {
  return SERVER + "/api/xchange/media/file/"
    + encodeURIComponent("ads") + "/"
    + encodeURIComponent(handleOf(slot.account)) + "/"
    + encodeURIComponent(slot.video);
}
// ÉTAPE 7 (E7-3) : texte du créneau depuis data/texts.json
// (produit × langue × variante A = Facebook, B = Instagram), validé
// avec les mêmes règles que la route (v1.3.65, lignes 15029-15030 :
// 1-1000 caractères, lien canonique présent). Retourne
// { text, reason } — text null + reason si absent/invalide.
// (Étape 5 / E5-4 : même source, sans la validation stricte.)
function textFor(texts, slot) {
  const byProduct = texts[slot.product];
  if (!byProduct) return { text: null, reason: "produit absent de data/texts.json : " + slot.product };
  const byLang = byProduct[slot.lang];
  if (!byLang) return { text: null, reason: "langue absente de data/texts.json : " + slot.product + "/" + slot.lang };
  const key = slot.variant === "A" ? "variant_a_facebook" : "variant_b_instagram";
  const raw = byLang[key];
  if (typeof raw !== "string" || !raw.trim()) return { text: null, reason: "texte absent de data/texts.json : " + slot.product + "/" + slot.lang + "/" + key };
  const text = raw.trim();
  if (text.length > 1000) return { text: null, reason: "texte > 1000 caracteres (" + text.length + ") : " + slot.product + "/" + slot.lang + "/" + key };
  if (!text.includes(slot.link)) return { text: null, reason: "texte sans lien canonique : " + slot.product + "/" + slot.lang + "/" + key };
  return { text, reason: null };
}
// ÉTAPE 7 (E7-2) : pré-vérification R2 de la vidéo du créneau via
// son URL publique (même clé ads/<compte>/<fichier> que le serveur
// vérifie — v1.3.65 xchangeAdsR2Exists). Lecture de 1 octet seulement
// (Range). Retour : true = présente, false = absente (404),
// null = invérifiable (réseau ou statut inattendu — fail-closed :
// l'appelant saute le créneau plutôt que de publier à l'aveugle).
async function videoPresentInR2(slot) {
  try {
    const res = await fetch(mediaUrlFor(slot), { headers: { Range: "bytes=0-0" } });
    if (res.ok) return true;              // 200 ou 206 : objet présent
    if (res.status === 404) return false; // media_not_found : absent en R2
    return null;                          // autre statut : invérifiable
  } catch (e) { return null; }            // réseau : invérifiable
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
  const texts = load("data/texts.json");
  const run = { date, hour, at: new Date().toISOString(), dry_run: dryRun, published: [], skipped: [], status: "ok" };

  if (hour < 7 || hour > 21) { run.status = "hors_fenetre"; console.log(JSON.stringify(run, null, 2)); return; }
  if (state.paused) { run.status = "paused"; run.reason = state.pause_reason; console.log(JSON.stringify(run, null, 2)); return; }
  // ÉTAPE 9 (E9-1) : plus de vérification d'approbation quotidienne —
  // data/approvals.json n'est pas consulté. Seule la pause ci-dessus
  // peut arrêter le run (E9-2).

  // Audience : serveur si dispo, sinon local/inconnu -> palier UNKNOWN/BASE.
  let audience = { onlineNow: null, source: "none" };
  try {
    const srv = await FameAudience.fetchServerSummary();
    if (srv) audience = { onlineNow: srv.onlineNow, source: "server" };
  } catch (e) { /* repli : inconnu, jamais bloquant */ }
  const decision = FameAudience.decide({ onlineNow: audience.onlineNow, source: audience.source, topProducts: state.top_products || [] });
  run.audience = decision;

  const slots = slotsFor(date).filter(s => s.hour === hour);
  // ÉTAPE 5 (E5-1) : la clé inclut date + heure.
  const doneToday = new Set((state.published || []).filter(p => p.date === date).map(p => slotKey(p)));
  const plan = [];
  for (const slot of slots) {
    if (doneToday.has(slotKey(slot))) { run.skipped.push({ ...slot, reason: "deja publie aujourd'hui (anti-doublon)" }); continue; }
    // ÉTAPE 7 (E7-3) : texte résolu ET validé (aussi en dry-run, pour
    // que le plan du dry-run prouve le texte). Sans texte valide, le
    // créneau est sauté — la route refuserait en 400 et mettrait
    // toute l'heure en pause.
    const resolved = textFor(texts, slot);
    if (!resolved.text) { run.skipped.push({ ...slot, reason: "texte manquant/invalide : " + resolved.reason }); continue; }
    // ÉTAPE 7 (E7-2) : vidéo pré-vérifiée en R2. Absente ou
    // invérifiable → créneau sauté, jamais de publication sans média
    // (la route refuse de toute façon en 400/409 — pas de « texte
    // seul » possible). Les autres créneaux continuent.
    const present = await videoPresentInR2(slot);
    if (present === false) { run.skipped.push({ ...slot, reason: "video absente en R2 (cle ads/" + handleOf(slot.account) + "/" + slot.video + ") — creneau saute, aucune publication sans media" }); continue; }
    if (present === null) { run.skipped.push({ ...slot, reason: "video inverifiable en R2 (reponse serveur inattendue ou reseau) — creneau saute, fail-closed" }); continue; }
    plan.push({ ...slot, minute: 15 + slots.indexOf(slot) * decision.staggerMin, stagger_min: decision.staggerMin, text: resolved.text, text_len: resolved.text.length, media_url: mediaUrlFor(slot), video_checked: true });
  }
  run.plan = plan;

  if (dryRun) {
    run.status = "dry_run_plan_only";
    run.reason = "Mode plan seul : route serveur /api/xchange/ads/publish absente ou jeton absent. Aucune publication, aucun pointeur avance.";
    // ÉTAPE 8 : le plan prouve aussi la fenêtre de pacing (aucune
    // attente réelle en dry-run — rien n'est publié).
    run.pacing = pacingPlan(plan.length);
    save("data/last-run.json", run);
    console.log(JSON.stringify(run, null, 2)); return;
  }

  // Publication réelle (route Kit1). Un seul échec -> arrêt immédiat.
  // ÉTAPE 8 : pacing — avant chaque publication (sauf la 1re, sauf si
  // state.last_publish_at est récent : reprise dans la même heure),
  // on attend ce qu'il manque pour atteindre PACING_MS depuis le
  // début du POST précédent. L'écart est mesuré entre débuts de
  // POST : le serveur voit donc ≥ 95 s entre réceptions.
  let lastPublishStartedAt = null;
  const prevLast = Date.parse(state.last_publish_at || "");
  if (Number.isFinite(prevLast)) lastPublishStartedAt = prevLast;
  let firstPublishStartedAt = null;
  for (const slot of plan) {
    const elapsed = lastPublishStartedAt === null ? null : Date.now() - lastPublishStartedAt;
    if (elapsed !== null && elapsed < PACING_MS) await sleep(PACING_MS - elapsed);
    const publishStartedAt = Date.now();
    if (firstPublishStartedAt === null) firstPublishStartedAt = publishStartedAt;
    const gapS = lastPublishStartedAt === null ? null : Math.round((publishStartedAt - lastPublishStartedAt) / 100) / 10;
    lastPublishStartedAt = publishStartedAt;
    const res = await fetch(`${SERVER}/api/xchange/ads/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.XCHANGE_PUBLISH_TOKEN },
      // ÉTAPE 7 (E7-1) : payload complet — text + media_url explicite.
      body: JSON.stringify({ account: slot.account, product: slot.product, lang: slot.lang, text_variant: slot.variant, video: slot.video, link: slot.link, date: slot.date, hour: slot.hour, text: slot.text, media_url: slot.media_url }),
    }).catch(() => null);
    if (!res || !res.ok) {
      const code = res ? res.status : "sans reponse";
      let detail = "";
      try { const b = res ? await res.json() : null; if (b && b.error) detail = " (" + b.error + ")"; } catch (e) { /* corps illisible, on garde le statut */ }
      run.status = "blocked";
      run.reason = `Publication refusee (${code}${detail}) sur ${slot.account} a ${slot.hour}:${slot.minute}. Arret immediat, pause posee.`;
      pause(state, run.reason);
      save("data/last-run.json", run);
      console.log(JSON.stringify(run, null, 2));
      process.exit(1);
    }
    const body = await res.json().catch(() => ({}));
    // ÉTAPE 8 : horodatage réel de la publication + écart mesuré.
    run.published.push({ ...slot, url: body.url || null, published_at: new Date(publishStartedAt).toISOString(), gap_s: gapS });
    state.published = state.published || [];
    state.published.push({ date, hour: slot.hour, account: slot.account, lang: slot.lang, variant: slot.variant, url: body.url || null });
    // ÉTAPE 8 (E8-3) : dernière publication persistée avec le
    // checkpoint E5-2 — une reprise dans la même heure attendra
    // aussi 95 s avant sa 1re publication.
    state.last_publish_at = new Date(publishStartedAt).toISOString();
    // ÉTAPE 5 (E5-2) : checkpoint incrémental — state.json est sauvé
    // après CHAQUE publication, pas seulement à la fin. Si le runner
    // meurt en cours d'heure, les publications déjà faites survivent.
    prunePublished(state, date);
    save("data/state.json", state);
  }
  // ÉTAPE 8 : fenêtre réelle (1re → dernière publication).
  run.pacing = {
    ...pacingPlan(run.published.length),
    first_published_at: firstPublishStartedAt !== null ? new Date(firstPublishStartedAt).toISOString() : null,
    last_published_at: lastPublishStartedAt !== null ? new Date(lastPublishStartedAt).toISOString() : null,
    window_s: firstPublishStartedAt !== null ? Math.round((lastPublishStartedAt - firstPublishStartedAt) / 1000) : 0,
  };
  run.pacing.window_ok = run.pacing.window_s <= PACING_WINDOW_LIMIT_S;
  state.last_run = run.at;
  prunePublished(state, date);
  save("data/state.json", state);
  save("data/last-run.json", run);
  console.log(JSON.stringify(run, null, 2));
}
main().catch(e => { console.error(e); process.exit(1); });
