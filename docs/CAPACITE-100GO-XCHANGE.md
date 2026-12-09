# XchanGe — Capacité du coffre froid Drive 100 Go

Date : 8 déc. 2026. Décision de Steve (20 h 38) : **la boîte XchanGe a
maintenant 100 Go disponibles (compte `4tedybear@gmail.com`)**.
Le Drive XchanGe devient le **coffre froid** : originaux, archives ZIP
et sauvegardes. Le site ne garde que le compressé.

Module client : `assets/js/xchange-drive.js` **v1.4.0**
(`estimateCapacity()`, `coldVaultStatus()`, `coldVaultUsage()`).
Chiffres calculables en direct dans le navigateur, sans serveur.

## 1. Règle fixée par Steve (8 déc. 2026, 20 h 38)

| | Site (R2 / B2 / repli local) | Drive (coffre froid, 100 Go) |
|---|---|---|
| Contenu | Version COMPRESSÉE seulement | ORIGINAUX, archives ZIP, sauvegardes |
| Compression avant envoi | Avec perte maximale acceptable (WebP / VP9 720p / Opus) | ZIP sans perte à compression maximale (DEFLATE) ; un original seul part tel quel, jamais recompressé avec perte |
| Récupération | Affichage public direct | `downloadZip` (originaux à l'identique) / `downloadBlob` |

Cette règle remplace celle de la v1.3.0 (« l'original n'est jamais
envoyé, ni sur XchanGe ni sur Drive », poussée sur le dépôt distant
par un chantier parallèle). La v1.4.0 repart du distant v1.3.0 et
applique l'instruction de Steve du 8 déc. 2026 à 20 h 38 : les
originaux repartent vers le Drive, en coffre froid. Les fonctions
v1.3.0 (`uploadCompressed` / `backupCompressed`, blob déjà réduit)
sont gardées ; `compressThenUpload` (v1.4.0) compresse d'abord, puis
n'envoie que si la version réduite est vraiment plus petite.

## 2. Budgets du coffre froid (100 Go = 107 374 182 400 o)

| Type | Budget | Part | Contenu |
|---|---|---|---|
| Originaux | 60 Go | 60 % | Photos / vidéos / audios d'origine, copies compressées de restauration rapide (`uploadCompressed`) |
| Archives ZIP | 25 Go | 25 % | Plusieurs fichiers regroupés en un seul ZIP avant envoi (`uploadZip`, `backupOriginalsZip`) |
| Sauvegardes | 15 Go | 15 % | Exports JSON, instantanés, `.bak` (`uploadBackup`) — jamais des médias de posts |
| **Total** | **100 Go** | 100 % | |

Alerte à **80 %** d'un budget ou du quota (panneau de profil +
`coldVaultStatus().warn`). Le plafond dur est côté serveur (v2, Kit1) :
le client ne comptabilise que ses propres envois (liens enregistrés
localement) — il sous-estime si d'autres appareils ont envoyé.

## 3. Capacité effective à 100 Go

Ratios **mesurés** sur fichiers réels (8 déc. 2026,
`xchange-compression.js` v2.0.0) — pas des hypothèses :

| Fichier | Avant | Après | Ratio | Gain |
|---|---|---|---|---|
| Photo JPG 1600×2600 | 268 949 o | WebP 1600 q0.80 : 38 254 o | 7,03× | -86 % |
| Vidéo 1080p 10 s à 20 Mb/s | 25 384 218 o | 720p VP9 2,5 Mb/s + Opus 128k : 3 905 982 o | 6,50× | -85 % |
| Audio WAV 3 min stéréo 44,1 kHz | 15 876 078 o | Opus 96 kb/s : 2 615 895 o | 6,07× | -84 % |
| Texte JSON 6 143 o | 6 143 o | gzip -9 : 612 o | 10,04× | -90 % |
| Photo PNG 4000×3000 bruitée | 3 199 874 o | WebP 1600 q0.80 : 1 187 986 o | 2,69× | -63 % |

Le ZIP sans perte (DEFLATE) sur un média déjà compressé (JPEG / MP4 /
WebP) ne gagne presque rien : ratio ~1,02×. C'est normal et voulu :
l'original doit rester récupérable à l'identique.

### 3.1 Originaux dans le coffre froid (ZIP ~1,02×)

Tailles typiques : photo JPEG téléphone ~4 Mo, clip 1080p 10 s
~25,4 Mo, titre WAV 3 min ~15,9 Mo.

| Contenu | Nombre dans 100 Go | Durée |
|---|---|---|
| Photos (4 Mo) | **27 380** | — |
| Clips 1080p 10 s (25,4 Mo) | **4 314** | **~12,0 h** de vidéo |
| Titres WAV 3 min (15,9 Mo) | **6 898** | **~345 h** d'audio |

### 3.2 Ce que 100 Go contiendraient en versions compressées (site)

| Contenu | Nombre dans 100 Go | Durée |
|---|---|---|
| Photos WebP 1600 (~0,57 Mo) | **188 710** | — |
| Clips 720p VP9 10 s (~3,9 Mo) | **27 494** | **~76,4 h** de vidéo |
| Titres Opus 96k 3 min (~2,6 Mo) | **41 053** | **~2 053 h** d'audio |

Autrement dit : 100 Go de coffre froid ≈ 100 Go d'originaux, mais les
mêmes originaux affichés sur le site n'occupent qu'environ 15 Go
(ratio moyen ~6,5×).

### 3.3 Triangle R2 + Drive + B2 : ~232 Go d'originaux équivalents

| Route | Brut | Contenu | Originaux équivalents |
|---|---|---|---|
| Cloudflare R2 (`xchange-media`) | 10 Go | Versions compressées (~6,5×) | ~65 Go |
| Google Drive (coffre froid, `4tedybear@gmail.com`) | **100 Go** | Originaux, ZIP, sauvegardes (~1,02×) | ~102 Go |
| Backblaze B2 (`xchange-media-b2`) | 10 Go | Versions compressées (~6,5×) | ~65 Go |
| **Total** | **120 Go bruts** | | **~232 Go** |

L'ancien objectif « 90 Go effectifs » (35 Go bruts × 2,6×) est
dépassé par le seul passage du Drive à 100 Go, sans même compter la
compression. Les ratios sont mesurés sur les fixtures du 8 déc. 2026 ;
ils doivent être confirmés sur les envois réels.

## 4. Ce qui reste à faire (Kit1, serveur)

- `GET /api/xchange/drive/status` doit renvoyer `quotaBytes` /
  `quotaUsedBytes` **mesurés** côté Drive (v2) : le client affichera
  alors la mesure réelle au lieu du comptage local. En attendant, le
  chiffre 100 Go est celui annoncé par Steve, pas une mesure serveur.
- Plafond dur par budget (60 / 25 / 15 Go) côté serveur : refuser
  (413 + `{ "error": "quota-depasse" }`) quand un budget est atteint.
- `POST /api/xchange/drive/upload` (v2) : envoyer l'original dans le
  dossier « XchanGe » ; `POST /api/xchange/drive/restore` : recopier
  Drive → R2 quand un fichier doit être ré-affiché.
- Détails : `docs/SPEC-serveur-stockage-r2-drive.md` §5,
  `docs/SPEC-serveur-triangulation-r2-drive-b2.md` §0.

## 5. Limites honnêtes

- 100 Go, c'est le compte désigné **de XchanGe** (`4tedybear@gmail.com`),
  pas 100 Go par utilisateur : les budgets sont globaux, pas par compte.
- Le comptage client (`coldVaultStatus`) ne voit que ce navigateur :
  un autre appareil peut remplir le Drive sans que ce compteur bouge.
- Sans la v2 serveur, rien ne mesure le Drive réellement ; la connexion
  OAuth doit toujours être faite par Steve, dans le navigateur, avec le
  compte `4tedybear@gmail.com`.
- Les chiffres de capacité supposent les tailles typiques ci-dessus ;
  des photos de 12 Mo ou des vidéos 4K les réduisent d'autant.
