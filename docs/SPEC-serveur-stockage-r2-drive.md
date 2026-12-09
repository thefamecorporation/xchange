# Spec serveur — Stockage XchanGe : Cloudflare R2 + Google Drive (Kit1)

Date : 8 déc. 2026. Demande de Steve : R2 comme stockage principal gratuit,
Google Drive en option pour l'utilisateur. Côté client déjà livré et poussé
(`xchange-storage.js` v1.0.0, `xchange-drive.js` v1.0.0) : il appelle les
routes ci-dessous et replie en local tant qu'elles répondent 404.

Serveur actuel : `https://fame-server.thastevefame.workers.dev` (v1.3.44).
Toutes les routes sont sous `/api/xchange/`, authentifiées par la session
FamePin existante (même `authHeaders()` que les autres routes), sauf la
lecture publique des médias.

## 1. Cloudflare R2 — création du bucket (action Kit1, 10 minutes)

```bash
npx wrangler r2 bucket create xchange-media
```

Puis dans `wrangler.toml` du Worker fame-server :

```toml
[[r2_buckets]]
binding = "XCHANGE_MEDIA"
bucket_name = "xchange-media"
```

Aucun secret pour R2 : la liaison suffit. Ne jamais mettre de clé R2
dans le code client ni dans GitHub.

Gratuit (plan Cloudflare actuel) : 10 Go de stockage, 1 000 000
opérations d'écriture (classe A) / mois, 10 000 000 lectures (classe B)
/ mois, **0 $ de frais de sortie**. Au-delà : 0,015 $ / Go / mois,
4,50 $ / 1 M écritures, 0,36 $ / 1 M lectures.

## 2. Routes R2

### GET /api/xchange/media/status

Réponse 200 (toujours, même si R2 est vide) :

```json
{ "enabled": true, "quotaUsedBytes": 123456, "quotaBytes": 10737418240,
  "maxVideoBytes": 104857600, "publicBase": "https://fame-server.thastevefame.workers.dev/api/xchange/media" }
```

- `enabled: false` tant que le bucket n'est pas lié (le client replie en local).
- `quotaBytes` = quota global du bucket (10 Go gratuits) ; `quotaUsedBytes`
  = somme des objets (à calculer par un listing périodique ou un compteur D1).
- `maxVideoBytes` = 100 Mo (104857600).

### POST /api/xchange/media/upload

- Auth : session FamePin obligatoire (401 sinon). `multipart/form-data` :
  `file` (binaire), `kind` (`post` | `photo` | `cover` | `story`),
  `handle`, `key` (clé proposée par le client, à valider côté serveur).
- Validation serveur (obligatoire, le client ne suffit pas) :
  - type MIME autorisé : `image/jpeg`, `image/png`, `image/webp`, `image/gif`,
    `video/mp4`, `video/webm`, `video/quicktime`. Tout le reste : 415.
  - taille : photo 10 Mo max, vidéo 100 Mo max, sinon 413.
  - clé : doit matcher `^(post|photo|cover|story)/[A-Za-z0-9_-]{1,64}/[A-Za-z0-9._-]{1,80}$`
    et le `handle` de la clé doit être celui de la session, sinon 403.
    Rejeter `..`, `/` hors motif, et toute clé hors de ces 4 préfixes.
  - quota : refuser (413 + `{ "error": "quota-depasse" }`) quand le quota
    de l'utilisateur est atteint (voir §4).
- Stockage : `XCHANGE_MEDIA.put(key, file, { httpMetadata: { contentType } })`.
- Réponse 200 : `{ "url": "<publicBase>/<key>", "key": "<key>", "size": 12345, "storage": "r2" }`.
- Ne jamais renvoyer le contenu du fichier, ne jamais accepter de clé
  arbitraire, ne jamais servir un type non autorisé.

### GET /api/xchange/media/:key

- Lecture publique, sans authentification (les posts sont publics).
- Valider la clé avec le même motif qu'à l'envoi, sinon 404.
- `XCHANGE_MEDIA.get(key)` ; 404 si absent.
- En-têtes : `Content-Type` d'origine, `Cache-Control: public, max-age=31536000, immutable`,
  `Access-Control-Allow-Origin: *` (lecture seule).
- Ne jamais servir de média privé ici : les messages chiffrés et les
  fichiers Drive ne passent jamais par cette route.

### DELETE /api/xchange/media/:key

- Auth session, et la clé doit appartenir au `handle` de la session
  (ou rôle `owner`), sinon 403. 200 `{ "deleted": true }`, 404 si absente.
- Appelée quand un post est effacé ou quand une photo de profil est
  remplacée (l'ancienne clé est supprimée pour libérer du quota).

## 3. Organisation des clés

```
post/<handle>/<mediaId>-<nom-nettoye>      médias des posts
photo/<handle>/<mediaId>-<nom-nettoye>     photo de profil
cover/<handle>/<mediaId>-<nom-nettoye>     photo de couverture
story/<handle>/<mediaId>-<nom-nettoye>     stories
```

Le client propose la clé (`r2Key()` dans `xchange-storage.js`) ; le serveur
la re-valide et peut la remplacer par une clé serveur (il renvoie alors
la clé effective dans sa réponse — le client utilise la réponse, pas sa
proposition).

## 4. Quotas par utilisateur (proposition — à valider par Steve)

| Badge | Quota proposé |
|---|---|
| Standard (blanc) | 1 Go |
| Argent | 5 Go |
| Or | 10 Go |
| Bleu (gouvernements / organisations) | 10 Go |
| Vert (historiques décédés) | 0 Go (aucun envoi, comptes gérés par Steve) |
| Diamant | 25 Go |

Plafond dur : les 10 Go gratuits du bucket, tous utilisateurs confondus.
Quand le bucket approche 9 Go, le serveur répond `enabled: false` avec
`reason: "bucket-plein"` sur `/status` et refuse les envois (413) : les
clients replient en local et Steve est alerté. Dépasser 10 Go exige le
plan payant R2 (0,015 $ / Go / mois) — décision de Steve, jamais
automatique. Compteur par utilisateur : table D1 `xchange_media_quota`
(`handle`, `bytes_used`, `badge`, mis à jour à chaque `put`/`delete`).

## 5. Google Drive — coffre froid 100 Go : configuration (v1, navigateur) et serveur (v2)

**Compte Google Drive désigné pour XchanGe (Steve, 8 déc. 2026) :
`4tedybear@gmail.com` — boîte de 100 Go disponibles (Steve, 8 déc. 2026,
20 h 38).** Le Drive XchanGe est le **coffre froid** : il garde les
**originaux**, les **archives ZIP** et les **sauvegardes**. Le site
(R2 / B2 / repli local) ne garde que la version **compressée**, jamais
l'original. Budgets (plafond dur côté serveur, alerte 80 % côté client)
: **originaux 60 Go, archives ZIP 25 Go, sauvegardes 15 Go**.
Capacité estimée : voir `docs/CAPACITE-100GO-XCHANGE.md` (~27 380 photos
4 Mo, ~4 314 clips 1080p 10 s ≈ 12,0 h, ~6 898 titres WAV 3 min ≈ 345 h
en originaux ; triangle R2 + Drive + B2 ≈ 232 Go d'originaux
équivalents). Client : `xchange-drive.js` v1.4.0
(`coldVaultStatus()`, `estimateCapacity()`, `uploadCompressed` /
`backupCompressed`, `uploadBackup`). C'est le compte avec lequel Steve se connecte
à Google dans XchanGe, et c'est dans ce Drive-là que le dossier
« XchanGe » est créé. Le client le pré-remplit à l'authentification
(`login_hint: "4tedybear@gmail.com"`) et l'affiche dans le panneau.
Ce n'est pas un secret : une adresse courriel n'est ni un mot de passe
ni un identifiant client OAuth. La connexion OAuth elle-même doit être
faite par Steve, dans le navigateur, avec ce compte — le client ne
peut pas se connecter à sa place. (OMEGA AI a son propre compte :
`famesofware@gmail.com` — un par un, XchanGe ensuite.)

### v1 — déjà livrée côté client

- `GET /api/xchange/drive/config` → 200 :
  `{ "enabled": true, "clientId": "<client ID OAuth public>", "folderName": "XchanGe" }`.
  Tant que la route répond 404, le panneau Drive est désactivé.
- Le client utilise Google Identity Services (GIS) avec la portée
  `https://www.googleapis.com/auth/drive.file` (fichiers créés par
  l'application seulement). Le jeton d'accès vit en mémoire seulement.
  L'authentification pré-remplit le compte désigné
  `4tedybear@gmail.com` (`login_hint`) : Steve n'a qu'à confirmer
  ce compte et autoriser XchanGe.
- Le `clientId` est public par nature (il apparaît dans la page) ; le
  `GOOGLE_CLIENT_SECRET` ne sort jamais du Worker.

### Création de l'app Google (action Steve + Kit1, une fois)

1. Se connecter à Google avec le compte **`4tedybear@gmail.com`**,
   puis https://console.cloud.google.com/apis/credentials → créer un
   projet « XchanGe » → identifiants OAuth 2.0 (application Web).
   Le projet Google appartient donc à ce compte ; c'est aussi ce
   compte qui se connectera ensuite dans XchanGe. Attention : OMEGA AI
   utilise un autre compte (`famesofware@gmail.com`) et donc un autre
   projet Google — créer des identifiants séparés par application
   (un projet Google par application) ou partager le même projet en
   ajoutant l'URI de redirection XchanGe — décision Kit1, à
   documenter ici.
2. Origines JavaScript autorisées : `https://thefamecorporation.github.io`.
   URI de redirection (v2) : `https://fame-server.thastevefame.workers.dev/api/xchange/drive/oauth/callback`.
3. Activer l'API Google Drive dans le projet.
4. Secrets Worker (jamais en chat, jamais dans GitHub) :
   `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `DRIVE_TOKEN_KEY`
   (clé 32 octets, pour chiffrer les jetons de rafraîchissement en D1).

### v2 — routes serveur (Kit1, après v1)

- `GET /api/xchange/drive/auth-url` → 302 vers Google (`access_type=offline`,
  `prompt=consent`, `scope=drive.file`, `state` signé).
- `GET /api/xchange/drive/oauth/callback` → échange le code contre
  `access_token` + `refresh_token` ; chiffre le `refresh_token` avec
  `DRIVE_TOKEN_KEY` (AES-256-GCM) et le stocke en D1
  (`xchange_drive_tokens` : `handle`, `refresh_token_chiffre`, `created_at`).
  Ne jamais stocker de jeton en clair.
- `POST /api/xchange/drive/upload` (auth session, `multipart/form-data`
  `file` + `kind`) → rafraîchit le jeton, envoie le fichier dans le
  dossier « XchanGe » du Drive de l'utilisateur, répond
  `{ "id": "<driveId>", "link": "https://drive.google.com/file/d/<id>/view" }`.
  `kind` = `original` | `zip` | `backup` | `compressed` (copie de
  restauration rapide). Refuser (413 + `{ "error": "quota-depasse" }`)
  quand le budget du `kind` est atteint (originaux 60 Go, ZIP 25 Go,
  sauvegardes 15 Go — voir `docs/CAPACITE-100GO-XCHANGE.md`).
  Enregistrer `appProperties` : `xchangeKind`, `xchangeVault: "froid"`.
  La compression maximale avant envoi est faite côté client : le serveur
  ne recompresse jamais un original avec perte.
- `DELETE /api/xchange/drive/disconnect` → supprime le jeton D1 et révoque
  côté Google (`https://oauth2.googleapis.com/revoke`).
- `GET /api/xchange/drive/status` → `{ "connected": true|false,
  "quotaBytes": 107374182400, "quotaUsedBytes": 123456,
  "budgets": { "original": 64424509440, "zip": 26843545600,
  "backup": 16106127360 }, "usedByKind": { "original": 0, "zip": 0,
  "backup": 0 } }` — **mesure réelle côté Drive** (à ajouter par Kit1 :
  tant que la route ne renvoie pas ces chiffres, le client affiche le
  quota annoncé par Steve, 100 Go, avec un comptage local seulement).
- `POST /api/xchange/drive/restore` (auth session, owner ou propriétaire)
  → recopie un fichier du Drive vers R2 quand il doit être ré-affiché
  (le froid ne sert jamais l'affichage public directement).

## 6. Sécurité — règles à ne jamais lever

- Aucune clé R2, aucun secret Google, aucun jeton dans le code client,
  dans GitHub ou dans les réponses d'API.
- Envoi R2 : authentification obligatoire, type et taille validés,
  clé validée, handle = session. Lecture R2 : publique, mais seulement
  les 4 préfixes ci-dessus.
- Drive : portée `drive.file` seulement (jamais `drive` complet) ;
  jetons de rafraîchissement chiffrés en D1, jamais en clair ;
  révocation à la déconnexion.
- Médias privés (messages chiffrés E2EE) : jamais dans R2 ni dans Drive.
- Journaliser les envois (handle, kind, taille, date) sans le contenu.

## 7. Checklist d'acceptation (Kit1 → Kit2)

- [ ] Bucket `xchange-media` créé, liaison `wrangler.toml` en place.
- [ ] `GET /api/xchange/media/status` → 200 `{ enabled: true, ... }`.
- [ ] `POST /api/xchange/media/upload` (photo 1 Mo, session valide) → 200 avec URL ; l'URL se charge dans un navigateur.
- [ ] Envoi sans session → 401 ; type `.exe` → 415 ; vidéo 150 Mo → 413 ; clé `../x` → 403/400.
- [ ] `GET /api/xchange/media/<key>` → 200 avec `Cache-Control` public.
- [ ] `DELETE /api/xchange/media/<key>` par un autre utilisateur → 403.
- [ ] `GET /api/xchange/drive/config` → 200 avec `clientId` (après création de l'app Google par Steve, compte `4tedybear@gmail.com`).
- [ ] Client : publier une photo avec R2 actif → le post contient l'URL R2 (pas de data URL) ; R2 coupé (route en 404) → repli local, message clair.
- [ ] Client : connecter Google Drive depuis le profil → compte pré-rempli `4tedybear@gmail.com` (`login_hint`), dossier « XchanGe » créé dans ce Drive, original copié, lien gardé ; déconnexion → jeton révoqué.
- [ ] `GET /api/xchange/drive/status` → 200 avec `quotaBytes` = 107374182400 (100 Go) et `quotaUsedBytes` mesurés ; budgets 60 / 25 / 15 Go ; dépassement d'un budget → 413 `{ "error": "quota-depasse" }`.
- [ ] Client : panneau de profil affiche « Coffre froid : X / 100 Go » et les budgets 60 / 25 / 15 Go ; `estimateCapacity()` → ~27 380 photos, ~4 314 clips (≈ 12,0 h), ~6 898 titres WAV (≈ 345 h).
- [ ] Client sans config (route en 404) → panneau Drive désactivé, message clair, rien de simulé.

## 8. Étapes pour Steve (une fois l'app Google + la route config en place)

La connexion OAuth doit être faite par Steve lui-même, dans le
navigateur, avec le compte `4tedybear@gmail.com` — le client ne
peut pas se connecter à sa place, et le compte n'est **pas** déjà
connecté aujourd'hui.

1. Ouvrir https://thefamecorporation.github.io/xchange/ et se connecter à XchanGe.
2. Aller dans « Profil » (formulaire de profil), section « Stockage de mes originaux — Google Drive », cliquer « Connecter Google Drive ».
3. Google propose le compte **`4tedybear@gmail.com`** (pré-rempli) :
   cliquer dessus — ou « Utiliser un autre compte » seulement si ce
   n'est pas le bon, puis saisir `4tedybear@gmail.com`.
4. Autoriser XchanGe (accès limité aux fichiers créés par XchanGe
   seulement, portée `drive.file`).
5. Le dossier « XchanGe » apparaît dans le Drive de
   `4tedybear@gmail.com` (coffre froid 100 Go) ; les originaux des
   prochaines publications (photos, vidéos) y sont copiés en
   arrière-plan, XchanGe ne garde que le lien. Le site, lui, ne garde
   que la version compressée.
6. « Déconnecter Google Drive » révoque l'accès.
