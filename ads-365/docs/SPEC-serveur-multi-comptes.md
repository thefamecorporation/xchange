# SPEC serveur — publication multi-comptes XchanGe (pour Kit1)

**État au 9 déc. 2026 à 21:04 EST : BLOQUÉ côté XchanGe.** Le tour manuel de
vérification a conclu qu'il n'existe aucun moyen de basculer de compte :
le compositeur « Publier » n'a aucun sélecteur de compte et publie
uniquement en tant que compte connecté (@SteveFame). Section Pages vide
(« Aucune page créée pour l'instant »). Aucune connexion distincte
enregistrée pour les 15 comptes produits. **Ce que GitHub fait déjà :**
calendrier 365 jours, textes, algorithme audience, runner fail-closed.
**Ce qui attend le serveur :** les routes ci-dessous. Sans elles, le
runner reste en dry-run (plan seul, zéro publication) — c'est voulu.

## Routes à livrer (serveur Cloudflare, v1.3.46 le 9 déc. 2026)

### 1. `GET /api/visitors/summary` — déjà spécifiée, toujours 404
Réponse : `{ "onlineNow": <int>, "viewsLastHour": <int>, "today": {"uniques": <int>, "views": <int>}, "perSite": [...] }`.
`onlineNow` = utilisateurs actifs sur XchanGe dans les 5 dernières
minutes (sessions actives). Sert à `fame-audience.js`. Sans elle,
l'algorithme tombe en palier UNKNOWN (cadence de base, jamais de bonus).

### 2. `POST /api/xchange/ads/publish` — NOUVELLE, bloquante
Corps : `{ "account": "@FameSoftware", "product": "Fame Software", "lang": "fr", "text_variant": "A", "video": "video-30s-xchange-fame-software-fr-9x16.mp4", "link": "https://thefamecorporation.github.io/famesoftware/", "date": "2026-12-10", "hour": 7 }`.
Le serveur : (a) vérifie que le compte est l'un des 15 (jamais
@SteveFame — rejet 403 si demandé), (b) bascule la session vers ce
compte produit, (c) publie le post avec la vidéo (R2/Drive) et le texte
complet avec lien, (d) renvoie `{ "ok": true, "url": "https://thefamecorporation.github.io/xchange/..." }`.
En cas de refus plateforme (rate-limit, blocage) : renvoyer 429/403
avec `{ "ok": false, "reason": "..." }` — le runner s'arrête aussitôt.

### 3. `GET /api/xchange/accounts/sessions` — NOUVELLE
Liste les 15 comptes produits et l'état de leur session
(`{ "account": "@Relay", "connected": true/false }`). Aucun identifiant
ni mot de passe ne transite : les sessions sont créées une fois par
Steve (connexion de chaque compte produit, comme il l'a fait pour
@SteveFame le 9 déc. 2026 à 20:02 EST) puis stockées côté serveur.

### 4. `POST /api/xchange/accounts/switch` — NOUVELLE (optionnel si 2 suffit)
`{ "account": "@Relay" }` → bascule la session active. Alternative à
l'implémentation interne de la route 2.

## Contraintes (non négociables)
- **Jamais @SteveFame** : toute demande pour @SteveFame est rejetée
  (Steve publie lui-même sur ce compte).
- **Organique seulement, 0 $** : aucune route de paiement, aucun boost.
- **Anti-spam serveur** : max 2 pubs/compte/heure, max 18 pubs/heure
  sur XchanGe, min 90 s entre deux publications. Au-delà : 429.
- **Aucun secret dans le dépôt** : le jeton `XCHANGE_PUBLISH_TOKEN`
  vit dans les secrets GitHub Actions, jamais dans le code.
- **Journal** : chaque publication renvoie son URL ; le runner l'écrit
  dans `data/state.json` (`published[]`) et `data/last-run.json`.
- **Double PIN** : la publication serveur exige la session créateur
  vérifiée (même exigence que les 7 applications).
