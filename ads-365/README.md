# XchanGe — Publicités auto-programmées, 15 comptes, 365 jours par an

**Organique seulement, 0 $. @SteveFame EXCLU — Steve publie lui-même sur @SteveFame.**

Auto-programmation GitHub des publicités des 15 comptes produits XchanGe,
comme prévu dans le programme quotidien approuvé par Steve (10 déc. 2026),
rotation ultra synchronisée, 365 jours par an.

## Les 15 comptes (chacun sa pub, son propre produit, lien toujours dans le texte)

@TheFameCorporation, @FameSoftware, @Relay, @OmegaAI, @MarketPulse,
@BusinessUltimum, @BunkersOSZeta, @WB1, @XchanGe, @R3RProduction,
@FameStyle, @Chikas, @ElPadreDeLaCornus, @KingCognacBear, @FTN.

## Comment ça marche

- **Calendrier 365 jours** (`data/calendar-365.json`, 10 déc. 2026 – 9 déc. 2027) :
  chaque jour 07:00-21:00 Toronto, 15 heures × 15 comptes = 225 pubs/jour,
  **82 125 emplacements sur 365 jours**. Le détail exact de chaque créneau
  se calcule avec `scripts/generate-calendar.js` (déterministe) ; la première
  semaine est énumérée en entier dans `data/calendar-sample-week.json`
  (1 575 créneaux, 10-16 déc. 2026).
- **Synchronisation** : à chaque heure pile, même langue pour les 15 comptes
  (FR puis EN en alternance), compte i publié à HH:15 + 2i minutes
  (HH:15 à HH:43). Avec les autres rotations : @thefamecorporation HH:00,
  @thastevefame HH:05, XchanGe HH:15 — voir `docs/SYNC-ROTATIONS.md`.
  Variante de texte A (Facebook) jours pairs, B (Instagram) jours impairs :
  jamais le même texte deux jours de suite, aucun doublon dans le cycle.
- **Algorithme users en ligne** (`scripts/fame-audience.js`) : lit le
  compteur visiteurs (serveur `/api/visitors/summary` si dispo, sinon
  local `FameVisitors`/`OmegaVisitors`, sinon palier UNKNOWN = cadence
  de base). Paliers : LOW < 150 (décalage 3 min), MEDIUM 150-399 (base),
  HIGH 400-999 (+1 bonus à HH:45 pour le top produit), PEAK ≥ 1000
  (+3 bonus). Plafonds anti-spam jamais dépassés : max 2 pubs/compte/heure,
  max 18 pubs/heure réseau, min 90 s entre deux pubs.
- **Approbation unique à 15:16** : chaque jour à 15:16, Steve approuve
  une seule fois le programme du lendemain (`data/approvals.json`).
  Sans approbation, rien ne se publie. Le 10 déc. 2026 est approuvé
  (Steve, 9 déc. 21:04 EST, approbation exceptionnelle — le 15:16 du
  9 déc. était déjà passé).
- **Exécution** : GitHub Actions, toutes les heures à HH:15
  (`.github/workflows/xchange-ads-365.yml`), via `scripts/run-hour.js`
  (fail-closed : fenêtre, pause, approbation, anti-doublon, puis
  publication serveur). Jeton serveur dans les secrets GitHub, jamais
  dans le dépôt.
- **Textes** (`data/texts.json`) : FR/EN, variantes A/B, repris tels quels
  des textes approuvés des 16 produits, lien complet du produit dans
  chaque texte. Règles de vérité : pas de badge Platine, OMEGA AI ne
  génère pas de MP3/JPG/MP4, aucun « achète maintenant », WB1 n'est pas
  une banque.
- **Vidéos** (`data/videos.json`) : 30 s, 9:16, 3 × 10 s. Les fichiers
  vidéo (binaires) ne sont PAS dans ce dépôt (push GitHub UTF-8
  seulement) : inventaire ici, fichiers dans le dossier vidéos local et
  sur Drive/R2. Au 9 déc. 2026 : 3 vidéos FR XchanGe prêtes
  (The Fame Corporation, Fame Software, Relay) ; 27 à créer avant leur
  créneau (6 clips max par session).

## ⚠️ État réel au 9 déc. 2026 — PRÊT sauf le déblocage multi-comptes

**Passation 10 déc. 2026 à 11:13 EST (ordre de Steve) : Kit1 s'occupe des pubs 365/365 sur XchanGe, Kit2 ne publie plus sur XchanGe.** Voir `HANDOVER-KIT1.md`. Rotation Kit2 désactivée définitivement.

| Élément | État |
|---|---|
| Calendrier 365 jours, textes, algorithme, runner, workflow | ✅ Prêt, dans ce dépôt |
| Programme du 10 déc. 2026 | ✅ Approuvé par Steve |
| Publication sur les 15 comptes | ❌ **BLOQUÉ** — XchanGe ne permet pas de basculer de compte (vérifié 9 déc. 21:04 EST : seul @SteveFame connecté, section Pages vide). `data/state.json` : `paused: true` |
| Route serveur `/api/xchange/ads/publish` | ❌ À livrer par Kit1 — voir `docs/SPEC-serveur-multi-comptes.md` |
| Route `/api/visitors/summary` | ❌ 404 — à livrer par Kit1 ; repli local en attendant |

**Tant que le déblocage n'arrive pas, le runner tourne en dry-run
(plan seul, zéro publication) : rien n'est publié par erreur, rien sur
@SteveFame.** Déblocage (Steve seul, ou Kit1) : identifiants propres à
chaque compte produit, ou mécanisme de bascule de compte / Pages sur
XchanGe. Dès que la route serveur existe et qu'une session multi-comptes
est vérifiée, la pause se lève et le calendrier démarre à l'heure
suivante, sans rien reconstruire.

## Fichiers

| Fichier | Contenu |
|---|---|
| `data/accounts.json` | Les 15 comptes, produits, liens, décalage HH:15+2i |
| `data/texts.json` | Textes FR/EN, variantes A/B, liens vérifiés |
| `data/calendar-365.json` | Les 365 jours (10 déc. 2026 – 9 déc. 2027) |
| `data/calendar-sample-week.json` | Semaine 10-16 déc. 2026, 1 575 créneaux |
| `data/videos.json` | Inventaire des vidéos 30 s (3 prêtes / 30) |
| `data/approvals.json` | Approbations quotidiennes (15:16) |
| `data/state.json` | État : paused, published[], top produits |
| `scripts/generate-calendar.js` | Générateur déterministe des créneaux |
| `scripts/fame-audience.js` | Algorithme users en ligne (paliers + plafonds) |
| `scripts/run-hour.js` | Runner d'une heure (fail-closed) |
| `.github/workflows/xchange-ads-365.yml` | GitHub Actions, chaque heure à HH:15 |
| `docs/SPEC-serveur-multi-comptes.md` | Routes à livrer par Kit1 |
| `docs/SYNC-ROTATIONS.md` | Synchronisation des 3 rotations |
