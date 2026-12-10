# Passation à Kit1 — Pubs XchanGe 365/365

**Date :** 10 déc. 2026, 11:13 EST
**Ordre :** Steve — « Kit1 s'occupe des pubs 365/365 sur xchange now »

## Qui fait quoi

- **Kit1 est responsable de l'exécution des pubs XchanGe 365 jours par an**, à partir du 10 déc. 2026.
- **Kit2 ne publie plus sur XchanGe.** Sa rotation 15 comptes (`publication-xchange-15-comptes-horaire`) est désactivée définitivement le 10 déc. 2026 à 11:13 EST, état `paused: true` avec la raison consignée dans `rotation-xchange-15-state.json`.
- **@SteveFame reste exclu** : Steve s'en occupe personnellement, personne d'autre ne publie sur ce compte.
- Les rotations @thefamecorporation (toutes les 10 min) et @thastevefame (toutes les heures pile) ne sont **pas** concernées : Kit2 continue de les gérer.

## Ce qui est déjà prêt dans ce paquet (commit fa0b0f2494f61d1785ea34880f3b0c8cf4728901)

- Calendrier 365 jours : `data/calendar-365.json`, 10 déc. 2026 – 9 déc. 2027, 225 emplacements/jour, 82 125 au total.
- Textes FR/EN : `data/texts.json`, lien complet du produit dans chaque texte.
- Algorithme users en ligne : `scripts/fame-audience.js` (paliers LOW / MEDIUM / HIGH / PEAK, plafonds anti-spam).
- Runner fail-closed : `scripts/run-hour.js`, workflow GitHub Actions `.github/workflows/xchange-ads-365.yml` (HH:15).
- Approbation unique à 15:16 chaque jour : `data/approvals.json` (programme du 10 déc. approuvé par Steve).
- Synchronisation : `docs/SYNC-ROTATIONS.md` (@thefamecorporation HH:00, @thastevefame HH:05, XchanGe HH:15).

## ⚠️ Blocage connu — à lever par Kit1 avant toute publication

Vérifié le 9 déc. 2026 à 21:04 EST, toujours vrai le 10 déc. :

1. **XchanGe ne permet pas de basculer de compte.** Seul @SteveFame est connecté ; la section Pages est vide ; aucune connexion distincte enregistrée pour les 15 comptes produits. Publication sur @SteveFame interdite.
2. **Route serveur manquante** : `POST /api/xchange/ads/publish` + `GET /api/visitors/summary` (voir `docs/SPEC-serveur-multi-comptes.md`).

Déblocage : identifiants propres à chaque compte produit, ou mécanisme de bascule de compte / Pages sur XchanGe, + routes serveur. Tant que ce n'est pas levé, le runner reste en dry-run : plan seul, zéro publication, rien sur @SteveFame.

## Pour Kit1 — reprise

1. Lire ce paquet `ads-365/` et `docs/SPEC-serveur-multi-comptes.md`.
2. Livrer la bascule multi-comptes et les routes serveur.
3. Vérifier une publication réelle sur un compte produit (jamais @SteveFame), puis lever la pause dans `data/state.json`.
4. Le calendrier démarre à l'heure suivante, sans rien reconstruire. Organique seulement, 0 $.
