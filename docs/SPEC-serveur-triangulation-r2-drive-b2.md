# Spec serveur — Triangulation R2 + Drive + B2 pour XchanGe (Kit1)

Date : 8 déc. 2026. Demande de Steve (chantier C/3) : trianguler le
stockage XchanGe — Cloudflare R2 (principal) + Google Drive (repli) +
Backblaze B2 (3e repli) — avec bascule automatique côté client.
Côté client déjà livré et testé (`assets/js/xchange-triangulation.js`
v1.0.0, `tests/test-xchange-triangulation.js` **79/79**) : il appelle
les routes ci-dessous et bascule quand une route tombe. Tant que les
routes B2 et Drive v2 répondent 404, elles sont marquées indisponibles
et la bascule va aux routes restantes — rien n'est simulé.

Serveur actuel : `https://fame-server.thastevefame.workers.dev`.
Toutes les routes sont sous `/api/xchange/`, authentifiées par la
session FamePin existante (même `authHeaders()` que les autres routes),
sauf la lecture publique des médias.

## 0. Capacités — ce que le triangle vaut vraiment

| Route | Gratuit | Rôle |
|---|---|---|
| Cloudflare R2 (`xchange-media`) | 10 Go, 1 M écritures/mois, 10 M lectures/mois, 0 $ de sortie | Principal, affichage public |
| Google Drive (coffre froid XchanGe, `4tedybear@gmail.com`) | **100 Go** (Steve, 8 déc. 2026, 20 h 38) | Coffre froid : originaux, archives ZIP, sauvegardes |
| Backblaze B2 (`xchange-media-b2`) | 10 Go, 1 Go de téléchargement/jour, 2 500 transactions classe B + 2 500 classe C / jour | 3e repli |
| **Total brut triangulé** | **120 Go** | |

**Capacité effective (8 déc. 2026, Steve, 20 h 38) : ~232 Go
d'originaux équivalents.** Le site ne garde que les versions
compressées (ratios mesurés sur fichiers réels : photo 7,03×, vidéo
6,50×, audio 6,07× — voir `docs/CAPACITE-100GO-XCHANGE.md`), soit
~65 Go d'originaux pour 10 Go de R2 et ~65 Go pour 10 Go de B2 ; le
Drive, lui, garde les originaux (ZIP sans perte ~1,02×), soit ~102 Go
d'originaux pour 100 Go. Total : 65 + 102 + 65 ≈ **232 Go**. L'ancien
objectif « 90 Go effectifs » (35 Go bruts × 2,6×) est dépassé par le
seul passage du Drive à 100 Go. Budgets du coffre froid : originaux
60 Go, archives ZIP 25 Go, sauvegardes 15 Go (alerte à 80 % côté
client, plafond dur côté serveur — voir spec stockage §5).

Le chiffre 100 Go est celui annoncé par Steve pour la boîte XchanGe
(`4tedybear@gmail.com`) : ce n'est pas encore une mesure serveur. La
route `GET /api/xchange/drive/status` (v2) devra renvoyer
`quotaBytes` / `quotaUsedBytes` mesurés — à ajouter par Kit1 quand la
v2 sera en place ; en attendant, le client comptabilise ses propres
envois (`coldVaultStatus()`, local seulement) et affiche 100 Go comme
quota annoncé. C'est le compte désigné de XchanGe, pas 100 Go par
utilisateur : les budgets sont globaux.

Tarifs au-delà du gratuit (publics, à confirmer à la création) :
R2 0,015 $ / Go / mois ; B2 ~0,006 $ / Go / mois, sortie 0,01 $ / Go
au-delà du gratuit — **sortie B2 vers Cloudflare gratuite via la
Bandwidth Alliance** (c'est pour cela que la lecture B2 passe par le
Worker, §2, et jamais par une URL B2 publique directe).

## 1. Backblaze B2 — création du bucket (action Kit1)

1. Créer un compte Backblaze (compte The Fame Corporation), puis un
   bucket **privé** nommé `xchange-media-b2` (jamais public : la
   lecture passe par le Worker, §2).
2. Créer une **clé d'application** restreinte à ce bucket
   (capabilities lecture + écriture sur `xchange-media-b2` seulement,
   pas de clé maîtresse) : elle donne `keyID` + `applicationKey`.
   Noter l'**endpoint S3** renvoyé à la création du bucket (il dépend
   de sa région — ne pas inventer d'endpoint, prendre celui affiché
   par Backblaze).
3. Secrets Worker (jamais en chat, jamais dans GitHub, jamais dans
   une réponse d'API) :
   - `B2_APPLICATION_KEY_ID`
   - `B2_APPLICATION_KEY`
   - `B2_BUCKET_NAME` = `xchange-media-b2`
   - `B2_ENDPOINT` (endpoint S3 du bucket)
4. Aucune clé B2 dans le code client : le navigateur ne parle qu'au
   Worker, qui signe les appels B2 côté serveur (API S3-compatible
   recommandée : mêmes verbes que R2, une seule forme de code).

## 2. Routes B2 (nouvelles, Kit1)

Même contrat que les routes R2 (voir
`docs/SPEC-serveur-stockage-r2-drive.md` §2-§4), avec `b2` comme
`storage` dans les réponses.

### GET /api/xchange/media/b2/status

Réponse 200 (toujours, même si B2 est vide) :

```json
{ "enabled": true, "quotaUsedBytes": 123456, "quotaBytes": 10737418240,
  "maxVideoBytes": 104857600,
  "publicBase": "https://fame-server.thastevefame.workers.dev/api/xchange/media/b2" }
```

- `enabled: false` tant que le bucket / la clé ne sont pas configurés
  (le client bascule vers les autres routes).
- `quotaBytes` = 10 Go gratuits ; `quotaUsedBytes` = somme des objets
  (listing périodique ou compteur D1, comme R2).

### POST /api/xchange/media/b2/upload

- Auth : session FamePin obligatoire (401 sinon). `multipart/form-data` :
  `file`, `kind` (`post` | `photo` | `cover` | `story`), `handle`,
  `key` (proposée par le client, à valider côté serveur).
- Validation serveur (obligatoire, identique à R2) : type MIME
  autorisé (`image/jpeg`, `image/png`, `image/webp`, `image/gif`,
  `video/mp4`, `video/webm`, `video/quicktime`, sinon 415) ; taille
  (photo 10 Mo max, vidéo 100 Mo max, sinon 413) ; clé
  `^(post|photo|cover|story)/[A-Za-z0-9_-]{1,64}/[A-Za-z0-9._-]{1,80}$`
  avec `handle` = session, sinon 403 ; quota (413 +
  `{ "error": "quota-depasse" }`).
- Stockage : appel S3-compatible `PUT` vers le bucket B2, même clé
  que R2 (les deux buckets partagent le plan de clés, §3).
- Réponse 200 : `{ "url": "<publicBase>/<key>", "key": "<key>", "size": 12345, "storage": "b2" }`.

### GET /api/xchange/media/b2/:key

- Lecture publique, sans authentification (les posts sont publics).
- Valider la clé avec le même motif qu'à l'envoi, sinon 404.
- Le Worker lit l'objet dans B2 (API S3 `GET`) et le renvoie au
  navigateur : `Content-Type` d'origine,
  `Cache-Control: public, max-age=31536000, immutable`,
  `Access-Control-Allow-Origin: *` (lecture seule).
- **Ne jamais rediriger vers une URL B2 publique** : la sortie B2
  directe est facturée au-delà de 1 Go/jour, alors que la sortie
  B2 → Cloudflare est gratuite (Bandwidth Alliance) — le Worker est
  le seul lecteur de B2.
- Ne jamais servir de média privé ici : les messages chiffrés et les
  fichiers Drive ne passent jamais par cette route.

### DELETE /api/xchange/media/b2/:key

- Auth session, clé appartenant au `handle` de la session (ou rôle
  `owner`), sinon 403. 200 `{ "deleted": true }`, 404 si absente.
- Appelée quand un post est effacé ou quand une photo est remplacée.

## 3. Organisation des clés (R2 et B2, même plan)

```
post/<handle>/<mediaId>-<nom-nettoye>      médias des posts
photo/<handle>/<mediaId>-<nom-nettoye>     photo de profil
cover/<handle>/<mediaId>-<nom-nettoye>     photo de couverture
story/<handle>/<mediaId>-<nom-nettoye>     stories
```

Le client propose la clé ; le serveur la re-valide et peut la
remplacer (il renvoie alors la clé effective — le client utilise la
réponse, pas sa proposition). Un même média peut exister sous la même
clé dans R2 et dans B2 (miroir) : la lecture triangulée essaie les
emplacements dans l'ordre R2 → Drive → B2.

## 4. R2 et Drive — rappel (déjà spécifiés, rien de nouveau)

- R2 : bucket `xchange-media`, liaison `wrangler.toml`
  (`XCHANGE_MEDIA`), routes `/api/xchange/media/*` — spec
  `docs/SPEC-serveur-stockage-r2-drive.md` §1-§4.
- Drive v1 (navigateur, livrée) : `GET /api/xchange/drive/config`
  (clientId public), GIS portée `drive.file`, compte désigné
  `4tedybear@gmail.com`, dossier « XchanGe ».
- Drive v2 (serveur, Kit1) : `GET /api/xchange/drive/auth-url`,
  `GET /api/xchange/drive/oauth/callback` (jeton de rafraîchissement
  chiffré AES-256-GCM avec `DRIVE_TOKEN_KEY`, table D1
  `xchange_drive_tokens`), `POST /api/xchange/drive/upload`,
  `DELETE /api/xchange/drive/disconnect`,
  `GET /api/xchange/drive/status` → `{ "connected": true|false }`.
  La triangulation appelle `/status` pour savoir si la voie serveur
  est utilisable, sinon elle utilise la voie navigateur quand
  l'utilisateur est connecté — et marque Drive indisponible sinon.

## 5. Quotas triangulés (proposition — à valider par Steve)

Le tableau par badge de la spec R2 s'applique **par route**
(l'utilisateur a son quota sur R2, son quota sur B2, son Drive
personnel) :

| Badge | Quota proposé par route (R2 / B2) |
|---|---|
| Standard (blanc) | 1 Go |
| Argent | 5 Go |
| Or | 10 Go |
| Bleu (gouvernements / organisations) | 10 Go |
| Vert (historiques décédés) | 0 Go (aucun envoi) |
| Diamant | 25 Go |

Plafond dur : 10 Go gratuits par bucket, tous utilisateurs confondus.
Quand un bucket approche 9 Go, le serveur répond `enabled: false`
avec `reason: "bucket-plein"` sur son `/status` et refuse les envois
(413) : les clients basculent vers les autres routes et Steve est
alerté. Dépasser 10 Go exige le plan payant du bucket concerné —
décision de Steve, jamais automatique. Compteur par utilisateur :
table D1 `xchange_media_quota` (`handle`, `bytes_used`, `badge`) et
`xchange_media_quota_b2` (même forme pour B2).

## 6. Sécurité — règles à ne jamais lever

- Aucune clé B2, aucune clé R2, aucun secret Google, aucun jeton dans
  le code client, dans GitHub ou dans les réponses d'API.
- Clé d'application B2 restreinte au bucket `xchange-media-b2`
  (jamais la clé maîtresse du compte).
- Envoi R2/B2 : authentification obligatoire, type et taille validés,
  clé validée, handle = session. Lecture : publique, mais seulement
  les 4 préfixes ci-dessus.
- Drive : portée `drive.file` seulement (jamais `drive` complet) ;
  jetons de rafraîchissement chiffrés en D1, jamais en clair ;
  révocation à la déconnexion.
- Médias privés (messages chiffrés E2EE) : jamais dans R2, B2 ni Drive.
- Journaliser les envois (handle, kind, taille, date, route) sans le
  contenu. Le journal de bascule côté client reste local (jamais
  envoyé au serveur).

## 7. Ce que fait déjà le client (rien à coder côté Kit1 pour ça)

- `assets/js/xchange-triangulation.js` v1.0.0 : sonde les 3 routes
  (cache 60 s, latence mesurée), choisit R2 → Drive → B2, saute une
  route lente (> 5 s) quand une plus rapide est disponible, journalise
  chaque bascule en local, lit avec sonde HEAD dans l'ordre des
  emplacements connus, miroir optionnel en arrière-plan.
- Enveloppe automatique : chargé après `xchange-storage.js` et
  `xchange-drive.js`, il reprend `uploadBlob` / `uploadDataUrl` /
  `probeStatus` / `statusLine` de `XchanGeStorage` —
  `xchange-publier.js` et `xchange-profile-edit.js` n'ont rien à
  changer. Originaux gardés (`uploadBlobDirect`, …).
- Branchement (une ligne par page, après `xchange-drive.js`) :
  `<script src="assets/js/xchange-triangulation.js" defer></script>`
  — patch prêt en `xchange-stockage/brancher-triangulation.py`,
  à appliquer quand les chantiers parallèles (Ultra-Nano, cache
  client) auront poussé leurs pages, pour ne pas écraser leur travail.

## 8. Checklist d'acceptation (Kit1 → Kit2)

- [ ] Bucket B2 `xchange-media-b2` créé (privé), clé d'application
  restreinte en place, secrets Worker posés (`B2_APPLICATION_KEY_ID`,
  `B2_APPLICATION_KEY`, `B2_BUCKET_NAME`, `B2_ENDPOINT`).
- [ ] `GET /api/xchange/media/b2/status` → 200 `{ enabled: true, ... }`.
- [ ] `POST /api/xchange/media/b2/upload` (photo 1 Mo, session valide)
  → 200 avec URL ; l'URL se charge dans un navigateur.
- [ ] Envoi sans session → 401 ; type `.exe` → 415 ; vidéo 150 Mo →
  413 ; clé `../x` → 403/400.
- [ ] `GET /api/xchange/media/b2/<key>` → 200 avec `Cache-Control`
  public ; la réponse vient du Worker (pas de redirection B2).
- [ ] `DELETE /api/xchange/media/b2/<key>` par un autre utilisateur → 403.
- [ ] `GET /api/xchange/drive/status` → `{ connected: true|false }`
  selon le jeton D1 (v2) ; `POST /api/xchange/drive/upload` → 200
  avec `{ id, link }`.
- [ ] Client : R2 coupé (route en 404) → publication basculée vers
  Drive puis B2, bascule visible dans le journal local, post affiché
  avec l'URL de la route gagnante ; R2 + Drive + B2 coupés → repli
  local, message clair, rien de simulé.
- [ ] Client : lecture d'un média R2 injoignable → URL Drive/B2
  utilisée quand l'emplacement existe, bascule journalisée.

## 9. Limites honnêtes

- La lecture B2 passe par le Worker : chaque lecture consomme du CPU
  Worker (contrairement à R2, servi directement). Si le volume de
  lectures B2 explose, le coût Worker est à surveiller — R2 reste la
  route d'affichage normale, B2 n'est que le 3e repli.
- L'egress B2 → Cloudflare gratuite (Bandwidth Alliance) est un
  avantage public de Backblaze au 8 déc. 2026 : à re-vérifier au
  moment de la création du bucket.
- Le total « ~232 Go d'originaux équivalents » dépend des ratios de
  compression mesurés (§0, docs/CAPACITE-100GO-XCHANGE.md) — à ce jour,
  120 Go bruts sont annoncés (R2 10 + Drive 100 + B2 10), dont les
  100 Go du Drive annoncés par Steve, mesure serveur à venir (v2).
- La génération réelle MP3/JPG/MP4 et l'hyper-mastering OMEGA AI ne
  sont pas concernés par cette spec (routes `/api/omega/generate`
  toujours en 404, chantier séparé).
