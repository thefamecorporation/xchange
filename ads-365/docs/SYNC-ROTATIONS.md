# Synchronisation ultra — les 3 rotations, une seule horloge

**Fuseau : America/Toronto. Fenêtre : 07:00-21:00, tous les jours, 365 jours/an.**

## L'heure pile, en 3 temps (ordre de Steve, 9 déc. 2026 à 21:00 EST)

| Minute | Rotation | Contenu |
|---|---|---|
| HH:00 | @thefamecorporation (10 min puis horaire après bascule) | Instagram 9:16 puis Facebook 1:1, même vidéo |
| HH:05 | @thastevefame (horaire) | Instagram 9:16 puis Facebook 1:1, même vidéo |
| HH:15 | XchanGe — 15 comptes (ce dépôt) | 15 comptes, 1 pub/compte, même langue, produits différents, décalage 2 min/compte (HH:15 à HH:43) |

Aucune rotation ne publie à la même minute qu'une autre. Le workflow
GitHub Actions de XchanGe tourne à HH:15 UTC-converti ; le runner
vérifie la fenêtre Toronto lui-même.

## Règles communes (les 3 rotations)
- **Organique seulement, 0 $. Lien du produit toujours dans le texte.**
- **FR/EN séparées, jamais mélangées.** XchanGe : même langue pour les
  15 comptes à une heure donnée, alternance chaque heure ; langue de
  07:00 alterne selon la parité du jour.
- **Anti-doublon inter-rotations** : avant de publier, relire
  `published[]` des 3 fichiers d'état + le journal. Ne jamais republier
  la même combinaison (compte × produit × langue × variante) dans le
  même cycle. XchanGe : variante A (texte Facebook) jours pairs,
  variante B (texte Instagram) jours impairs.
- **Approbation unique à 15:16** : chaque jour à 15:16, Steve approuve
  une seule fois le programme du lendemain (`data/approvals.json`).
  Sans approbation, RIEN ne se publie le lendemain — les 3 rotations.
- **Arrêt immédiat** : 403 / 429 / « trop de publications » ou
  approbation en attente > 30 min → `paused: true` + raison + date/heure,
  journalisation, rapport à Steve, aucune reprise automatique.
  Steve seul lève la pause.

## Calendrier 365 jours
- Du 10 déc. 2026 au 9 déc. 2027 : 365 jours × 15 heures × 15 comptes
  = **82 125 emplacements XchanGe** (225/jour).
- Le calendrier est déterministe : `data/calendar-365.json` (1 entrée
  par jour) + `scripts/generate-calendar.js` (détail de chaque créneau).
  Exemple complet : `data/calendar-sample-week.json` (10-16 déc. 2026,
  1 575 créneaux).
- Après le 9 déc. 2027, le calendrier se régénère pour l'année
  suivante (même règle, nouvelle année) — jamais de trou.
