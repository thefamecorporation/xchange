/* fame-compiled-data-e2ee.js — Données compilées XchanGe chiffrées de bout en bout v1.0.0 (8 déc. 2026).
   Ordre de Steve : toutes les informations compilées des utilisateurs
   (profils, messages, statistiques, historiques) doivent être ultra
   hyper cryptées, avec le chiffrement le plus fort disponible.
   Usage navigateur : window.FameCompiledDataE2EE (chargez
   xchange-e2ee.js AVANT ce fichier). Usage Node (tests) : require().
 *
 * CRYPTOGRAPHIE — identique à la messagerie XchanGe (xchange-e2ee.js) :
 * - Identité : paire ECDH P-384 par utilisateur (messagerie) ; clé privée
 *   jamais sur le serveur, stockée chiffrée sous clé dérivée du mot de
 *   passe + PIN 1 + PIN 2 (PBKDF2-SHA-256, 600 000 itérations, sel local).
 * - Coffre des données compilées : clé de données AES-256-GCM aléatoire
 *   par utilisateur (une seule clé de coffre, identifiant « kid »),
 *   enveloppée (AES-256-GCM) sous la clé de déverrouillage dérivée du
 *   mot de passe + PIN 1 + PIN 2 + sel local. La clé de coffre en clair
 *   n'existe qu'en mémoire, tant que le coffre est déverrouillé.
 * - Chaque enregistrement compilé = enveloppe AES-256-GCM (IV aléatoire
 *   96 bits neuf à chaque écriture, tag d'authentification 128 bits) avec
 *   données associées AAD = {v, kind, owner, kid} : le chiffré est lié à
 *   son propriétaire et à sa nature — impossible de le réattribuer à un
 *   autre utilisateur sans casser l'authentification.
 * - Au repos : localStorage ne contient que des enveloppes chiffrées.
 *   Rien en clair en local : les anciennes clés en clair sont migrées
 *   puis EFFACÉES par sealPlaintextLegacy(). En transit : le serveur ne
 *   reçoit que des enveloppes (jamais de clair) — voir la spec serveur.
 * - Rotation : rotateVaultKey() génère une nouvelle clé de coffre, re-
 *   chiffre chaque enveloppe, puis oublie l'ancienne clé. L'ancien « kid »
 *   est rejeté au déchiffrement.
 * - Sauvegarde : exportVaultBackup() chiffre la clé de coffre brute sous
 *   une phrase de récupération (PBKDF2-SHA-256, 600 000 itérations, sel
 *   aléatoire) — la phrase ne quitte jamais l'appareil de l'utilisateur.
 *
 * CE QUI EST CHIFFRÉ (données compilées, par propriétaire) :
 *   profil, posts, stories, messages-historique, statistiques
 *   personnelles, historique — un seul coffre par utilisateur, une
 *   enveloppe par nature de données.
 * CE QUI N'EST PAS CHIFFRÉ (par conception, c'est le produit) :
 *   nom public, identifiant, badge, photo de profil publique, posts
 *   publics, statistiques agrégées anonymes (En chiffres). Les chiffrer
 *   casserait le fil, la recherche et les profils. Les métadonnées
 *   (expéditeur, destinataire, horodatage, taille) restent visibles du
 *   serveur, comme pour la messagerie — le contenu seul est caché.
 * CE QUI NE PEUT PAS ÊTRE CHIFFRÉ CÔTÉ CLIENT SEUL :
 *   - Les données servies par le serveur : si le serveur renvoie les
 *     données d'autrui en clair, ce module ne peut pas les rechiffrer
 *     après coup — l'application serveur est indispensable (Kit1, spec).
 *   - Les groupes (v1) : pas de bout en bout, comme la messagerie.
 *   - La confiance dans le code servi (GitHub Pages) : un hôte compromis
 *     pourrait servir un JS modifié — même limite que la messagerie.
 *   - Perte des identifiants : mot de passe + PIN perdus = coffre
 *     irrécupérable par conception (aucune porte dérobée). Seule la
 *     sauvegarde par phrase de récupération permet de retrouver la clé.
 *   - Le sel local + mot de passe + PIN connus ensemble ouvriraient le
 *     coffre : le sel ne quitte jamais l'appareil, c'est la barrière.
 * RÈGLE DE PORTÉE (fame-privacy-lockdown.js) : on ne chiffre, ne
 * déchiffre et n'exporte que SES propres données. Le compte créateur
 * (@SteveFame) n'a aucun accès aux données compilées d'autrui. */
(function (root, factory) {
  "use strict";
  var E2EE = null, LOCKDOWN = null;
  if (typeof module !== "undefined" && module.exports) {
    try { E2EE = require("./xchange-e2ee.js"); } catch (e) { E2EE = null; }
    try { LOCKDOWN = require("./fame-privacy-lockdown.js"); } catch (e) { LOCKDOWN = null; }
    module.exports = factory(E2EE, LOCKDOWN);
  } else {
    E2EE = root.XchanGeE2EE || null;
    LOCKDOWN = root.FamePrivacyLockdown || null;
    root.FameCompiledDataE2EE = factory(E2EE, LOCKDOWN);
  }
})(typeof self !== "undefined" ? self : this, function (E2EE, LOCKDOWN) {
  "use strict";

  var VERSION = "1.0.0";
  var VAULT_KEY = "xchange-vault-key-v1";
  var VAULT_OWNER_KEY = "xchange-vault-owner-v1";
  var VAULT_BACKUP_KIND = "xchange-vault-backup-v1";
  var VAULT_PREFIX = "xchange-vault-";
  var MIGRATIONS_KEY = "xchange-vault-migrations-v1";
  var PBKDF2_ITERATIONS = 600000;
  var KINDS = ["profil", "posts", "stories", "messages-historique",
    "statistiques", "historique"];
  /* Anciennes clés locales en clair, à sceller puis effacer.
     « owner » = "own" (ses propres données) ou un identifiant normalisé. */
  var LEGACY_KEYS = [
    { key: "xchange-my-profile-v1", kind: "profil", owner: "own" },
    { key: "xchange-creator-profile-v1", kind: "profil", owner: "stevefame" },
    { key: "xchange-local-posts-v1", kind: "posts", owner: "own" },
    { key: "xchange-local-stories-v1", kind: "stories", owner: "own" }
  ];
  /* Déjà chiffrées : on ne les touche pas (enveloppes E2EE). */
  var ALREADY_ENCRYPTED_KEYS = ["xchange-messages-e2ee-v1",
    "xchange-e2ee-outbox-v1", "xchange-e2ee-identity-v1"];

  /* --- WebCrypto (navigateur ou Node 19+). --- */
  function subtle() {
    var c = (typeof globalThis !== "undefined" && globalThis.crypto) ||
      (typeof self !== "undefined" && self.crypto) || null;
    if (!c || !c.subtle) throw new Error("WebCrypto indisponible.");
    return c.subtle;
  }
  function getRandomValues(arr) {
    var c = (typeof globalThis !== "undefined" && globalThis.crypto) ||
      (typeof self !== "undefined" && self.crypto) || null;
    if (!c || !c.getRandomValues) throw new Error("WebCrypto indisponible.");
    return c.getRandomValues(arr);
  }
  function randomBytes(n) {
    var b = new Uint8Array(n);
    getRandomValues(b);
    return b;
  }
  function utf8Encode(s) { return new TextEncoder().encode(s); }
  function utf8Decode(b) { return new TextDecoder().decode(b); }
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  function b64urlEncode(bytes) {
    var out = "", i;
    for (i = 0; i + 2 < bytes.length; i += 3) {
      out += B64[bytes[i] >> 2] + B64[((bytes[i] & 3) << 4) | (bytes[i + 1] >> 4)] +
        B64[((bytes[i + 1] & 15) << 2) | (bytes[i + 2] >> 6)] + B64[bytes[i + 2] & 63];
    }
    if (i + 1 === bytes.length) {
      out += B64[bytes[i] >> 2] + B64[(bytes[i] & 3) << 4];
    } else if (i + 2 === bytes.length) {
      out += B64[bytes[i] >> 2] + B64[((bytes[i] & 3) << 4) | (bytes[i + 1] >> 4)] +
        B64[(bytes[i + 1] & 15) << 2];
    }
    return out;
  }
  function b64urlDecode(s) {
    if (typeof s !== "string" || /[^A-Za-z0-9\-_]/.test(s)) {
      throw new Error("Valeur base64url invalide.");
    }
    var out = [], i, c0, c1, c2, c3;
    for (i = 0; i + 3 < s.length; i += 4) {
      c0 = B64.indexOf(s[i]); c1 = B64.indexOf(s[i + 1]);
      c2 = B64.indexOf(s[i + 2]); c3 = B64.indexOf(s[i + 3]);
      out.push((c0 << 2) | (c1 >> 4), ((c1 & 15) << 4) | (c2 >> 2), ((c2 & 3) << 6) | c3);
    }
    if (s.length - i === 2) {
      c0 = B64.indexOf(s[i]); c1 = B64.indexOf(s[i + 1]);
      out.push((c0 << 2) | (c1 >> 4));
    } else if (s.length - i === 3) {
      c0 = B64.indexOf(s[i]); c1 = B64.indexOf(s[i + 1]); c2 = B64.indexOf(s[i + 2]);
      out.push((c0 << 2) | (c1 >> 4), ((c1 & 15) << 4) | (c2 >> 2));
    } else if (s.length - i === 1) {
      throw new Error("Valeur base64url invalide.");
    }
    return new Uint8Array(out);
  }
  function aesGcmEncrypt(key, plaintextBytes, aadBytes) {
    var iv = randomBytes(12);
    var params = { name: "AES-GCM", iv: iv };
    if (aadBytes) params.additionalData = aadBytes;
    return subtle().encrypt(params, key, plaintextBytes).then(function (ct) {
      return { iv: b64urlEncode(iv), data: b64urlEncode(new Uint8Array(ct)) };
    });
  }
  function aesGcmDecrypt(key, ivB64, dataB64, aadBytes) {
    var params = { name: "AES-GCM", iv: b64urlDecode(ivB64) };
    if (aadBytes) params.additionalData = aadBytes;
    return subtle().decrypt(params, key, b64urlDecode(dataB64));
  }
  function deriveWrappingKey(password, pin1, pin2, saltBytes) {
    if (E2EE && typeof E2EE.deriveWrappingKey === "function") {
      return E2EE.deriveWrappingKey(password, pin1, pin2, saltBytes);
    }
    if (!password || !pin1 || !pin2) {
      return Promise.reject(new Error("Mot de passe et deux PIN requis."));
    }
    if (!/^\d{4}$/.test(pin1) || !/^\d{4}$/.test(pin2) || pin1 === pin2) {
      return Promise.reject(new Error("Chaque PIN : 4 chiffres, PIN 1 différent du PIN 2."));
    }
    return subtle().importKey("raw", utf8Encode(password + "\n" + pin1 + "\n" + pin2),
      { name: "PBKDF2" }, false, ["deriveKey"])
      .then(function (base) {
        return subtle().deriveKey(
          { name: "PBKDF2", salt: saltBytes, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
          base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      });
  }
  function deriveBackupKey(passphrase, saltBytes) {
    if (!passphrase || passphrase.length < 8) {
      return Promise.reject(new Error("Phrase de récupération : 8 caractères minimum."));
    }
    return subtle().importKey("raw", utf8Encode(passphrase),
      { name: "PBKDF2" }, false, ["deriveKey"])
      .then(function (base) {
        return subtle().deriveKey(
          { name: "PBKDF2", salt: saltBytes, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
          base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      });
  }

  /* --- Stockage local (injectable pour les tests). --- */
  function storeOf(store) {
    if (store) return store;
    try {
      if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
    } catch (e) {}
    try {
      if (typeof globalThis !== "undefined" && globalThis.localStorage) return globalThis.localStorage;
    } catch (e) {}
    return null;
  }
  function storeGet(store, key) {
    try { return store ? store.getItem(key) : null; } catch (e) { return null; }
  }
  function storeSet(store, key, value) {
    try { if (store) store.setItem(key, value); return true; } catch (e) { return false; }
  }
  function storeDel(store, key) {
    try { if (store) store.removeItem(key); } catch (e) {}
  }
  function normHandle(h) {
    if (LOCKDOWN && typeof LOCKDOWN.normHandle === "function") return LOCKDOWN.normHandle(h);
    if (h === null || h === undefined) return "";
    return String(h).trim().replace(/^@/, "").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
  }
  function myHandle(store) {
    var s = storeOf(store);
    /* Ancrage d'identité : l'identifiant public seul (pas une donnée
       privée). Il survit au scellage, qui efface la clé du profil en
       clair — sans lui, le coffre ne saurait plus à qui il appartient
       après la migration. */
    try {
      var anchor = storeGet(s, VAULT_OWNER_KEY);
      if (anchor) return normHandle(anchor);
    } catch (e) {}
    if (LOCKDOWN && typeof LOCKDOWN.getCurrentUser === "function") {
      return LOCKDOWN.getCurrentUser(store).normalizedHandle || "";
    }
    try {
      var raw = storeGet(storeOf(store), "xchange-my-profile-v1");
      if (raw) { var p = JSON.parse(raw); if (p && p.handle) return normHandle(p.handle); }
    } catch (e) {}
    return "";
  }
  function isOwn(owner, store) {
    /* D'abord l'ancrage du coffre (identifiant public) : il survit au
       scellage, contrairement à la clé du profil en clair. */
    var me = myHandle(store);
    if (me && normHandle(owner) === me) return true;
    if (LOCKDOWN && typeof LOCKDOWN.isOwn === "function") return LOCKDOWN.isOwn(owner, store);
    return false;
  }
  function deny(action, target, store) {
    if (LOCKDOWN && typeof LOCKDOWN.logDenied === "function") {
      LOCKDOWN.logDenied(action, target, store);
    }
  }

  /* --- État du coffre : clé en mémoire seulement, jamais stockée en clair. --- */
  var vaultKey = null; /* CryptoKey AES-256-GCM, mémoire seulement */
  var vaultKid = "";
  function kidNew() { return b64urlEncode(randomBytes(8)); }
  function vaultKeyName(kind) { return VAULT_PREFIX + kind + "-v1"; }

  function readWrappedVaultKey(store) {
    var s = storeOf(store);
    try {
      var raw = storeGet(s, VAULT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function wrapVaultKey(key, wrappingKey) {
    var salt = randomBytes(16);
    return subtle().exportKey("raw", key).then(function (raw) {
      return aesGcmEncrypt(wrappingKey, new Uint8Array(raw), null);
    }).then(function (enc) {
      return { v: 1, kid: kidNew(), salt: b64urlEncode(salt),
        iv: enc.iv, data: enc.data };
    });
  }
  function unwrapVaultKey(wrapped, wrappingKey) {
    if (!wrapped || wrapped.v !== 1 || !wrapped.iv || !wrapped.data || !wrapped.salt) {
      return Promise.reject(new Error("Clé de coffre chiffrée invalide."));
    }
    return aesGcmDecrypt(wrappingKey, wrapped.iv, wrapped.data, null)
      .then(function (plain) {
        return subtle().importKey("raw", new Uint8Array(plain),
          { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
      });
  }
  /* Déverrouille le coffre (ou le crée au premier déverrouillage).
     Mot de passe + PIN 1 + PIN 2 : les mêmes que la connexion XchanGe. */
  function unlock(password, pin1, pin2, store) {
    var s = storeOf(store);
    function recordOwner() {
      var h = myHandle(s);
      if (h) storeSet(s, VAULT_OWNER_KEY, h);
    }
    var wrapped = readWrappedVaultKey(s);
    if (!wrapped) {
      var salt = randomBytes(16);
      return deriveWrappingKey(password, pin1, pin2, salt)
        .then(function (wrappingKey) {
          return subtle().generateKey(
            { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"])
            .then(function (key) {
              return wrapVaultKey(key, wrappingKey);
            })
            .then(function (fresh) {
              /* Le sel de création est celui de la clé enveloppée. */
              fresh.salt = b64urlEncode(salt);
              storeSet(s, VAULT_KEY, JSON.stringify(fresh));
              return { wrappingKey: wrappingKey, wrapped: fresh };
            });
        })
        .then(function (res) {
          return unwrapVaultKey(res.wrapped, res.wrappingKey);
        })
        .then(function (key) {
          vaultKey = key;
          vaultKid = wrapped ? wrapped.kid : readWrappedVaultKey(s).kid;
          recordOwner();
          return { kid: vaultKid, created: true };
        });
    }
    return deriveWrappingKey(password, pin1, pin2, b64urlDecode(wrapped.salt))
      .then(function (wrappingKey) {
        return unwrapVaultKey(wrapped, wrappingKey);
      })
      .then(function (key) {
        vaultKey = key;
        vaultKid = wrapped.kid;
        recordOwner();
        return { kid: vaultKid, created: false };
      });
  }
  function lock() {
    vaultKey = null;
    vaultKid = "";
  }
  function isUnlocked() { return !!vaultKey; }

  /* --- Enveloppes : une nature de données compilées, un propriétaire. --- */
  function envelopeAad(kind, owner, kid) {
    return utf8Encode(JSON.stringify({ v: 1, kind: kind, owner: owner, kid: kid }));
  }
  function encryptCompiled(kind, ownerHandle, object, store) {
    if (!isUnlocked()) {
      return Promise.reject(new Error("Coffre verrouillé : déverrouillez-le d'abord."));
    }
    if (KINDS.indexOf(kind) === -1) {
      return Promise.reject(new Error("Nature de données inconnue : " + kind));
    }
    var owner = normHandle(ownerHandle);
    if (!owner || !isOwn(owner, store)) {
      deny("chiffrement-autrui", owner);
      return Promise.reject(new Error(
        "Refusé : on ne chiffre que ses propres données compilées, jamais celles d'autrui."));
    }
    var plaintext;
    try { plaintext = JSON.stringify(object); } catch (e) {
      return Promise.reject(new Error("Données non sérialisables."));
    }
    var aad = envelopeAad(kind, owner, vaultKid);
    return aesGcmEncrypt(vaultKey, utf8Encode(plaintext), aad)
      .then(function (enc) {
        return { v: 1, kind: kind, owner: owner, kid: vaultKid,
          iv: enc.iv, ct: enc.data };
      });
  }
  function isEnvelope(obj) {
    return !!obj && obj.v === 1 && typeof obj.kind === "string" &&
      typeof obj.owner === "string" && typeof obj.kid === "string" &&
      typeof obj.iv === "string" && typeof obj.ct === "string";
  }
  function envelopeLeaksPlaintext(envelope, plaintext) {
    if (!plaintext) return false;
    var blob = JSON.stringify(envelope);
    return blob.indexOf(plaintext) !== -1 ||
      blob.indexOf(b64urlEncode(utf8Encode(plaintext))) !== -1;
  }
  function decryptCompiled(envelope, store) {
    if (!isUnlocked()) {
      return Promise.reject(new Error("Coffre verrouillé : déverrouillez-le d'abord."));
    }
    if (!isEnvelope(envelope)) {
      return Promise.reject(new Error("Enveloppe invalide."));
    }
    if (!isOwn(envelope.owner, store)) {
      deny("dechiffrement-autrui", envelope.owner);
      return Promise.reject(new Error(
        "Refusé : cette enveloppe appartient à un autre utilisateur."));
    }
    if (envelope.kid !== vaultKid) {
      return Promise.reject(new Error(
        "Clé tournée : cette enveloppe utilise un ancien identifiant de clé — relancez la rotation ou restaurez la sauvegarde."));
    }
    var aad = envelopeAad(envelope.kind, envelope.owner, envelope.kid);
    return aesGcmDecrypt(vaultKey, envelope.iv, envelope.ct, aad)
      .then(function (plain) {
        return JSON.parse(utf8Decode(new Uint8Array(plain)));
      });
  }
  function saveCompiled(kind, ownerHandle, object, store) {
    var s = storeOf(store);
    return encryptCompiled(kind, ownerHandle, object, s)
      .then(function (env) {
        storeSet(s, vaultKeyName(kind), JSON.stringify(env));
        return env;
      });
  }
  function loadCompiled(kind, ownerHandle, store) {
    var s = storeOf(store);
    var raw = storeGet(s, vaultKeyName(kind));
    if (!raw) return Promise.resolve(null);
    var env = null;
    try { env = JSON.parse(raw); } catch (e) {
      return Promise.reject(new Error("Enveloppe locale illisible : " + kind));
    }
    if (ownerHandle && normHandle(ownerHandle) !== normHandle(env.owner)) {
      deny("lecture-coffre-autrui", env.owner);
      return Promise.reject(new Error("Refusé : ce coffre appartient à un autre utilisateur."));
    }
    return decryptCompiled(env, s);
  }

  /* --- Scellage : chiffres les anciennes copies en clair, puis les efface. --- */
  function sealPlaintextLegacy(store) {
    var s = storeOf(store);
    if (!isUnlocked()) {
      return Promise.resolve({ error: "Coffre verrouillé : déverrouillez-le avant de sceller." });
    }
    var report = { migrated: [], strippedOther: [], skipped: [], alreadySealed: [] };
    /* L'identifiant du propriétaire est capturé UNE FOIS au début : la
       migration du profil efface la clé qui le contient — il ne faut
       pas le redemander ensuite pour les posts / stories. */
    var me = myHandle(s);
    var chain = Promise.resolve();
    LEGACY_KEYS.forEach(function (spec) {
      chain = chain.then(function () {
        var raw = storeGet(s, spec.key);
        if (!raw) { report.skipped.push(spec.key + " (absent)"); return; }
        var parsed = null;
        try { parsed = JSON.parse(raw); } catch (e) {
          report.skipped.push(spec.key + " (illisible, laissé tel quel)");
          return;
        }
        var owner = spec.owner === "own" ? me : normHandle(spec.owner);
        /* Comparaison directe à l'identifiant capturé au début (me) :
           isOwn() relirait le profil en local, déjà effacé par la
           migration de la première clé. */
        if (!owner || normHandle(owner) !== me) {
          /* Données d'autrui en clair : on ne les chiffre PAS dans mon
             coffre — on en retire les champs privés sur place. */
          if (LOCKDOWN && typeof LOCKDOWN.sanitizeProfile === "function" &&
            parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            storeSet(s, spec.key, JSON.stringify(LOCKDOWN.sanitizeProfile(parsed)));
            report.strippedOther.push(spec.key);
          } else {
            storeDel(s, spec.key);
            report.strippedOther.push(spec.key + " (effacé)");
          }
          return;
        }
        return saveCompiled(spec.kind, owner, parsed, s).then(function () {
          storeDel(s, spec.key);
          report.migrated.push(spec.key + " -> " + vaultKeyName(spec.kind));
        });
      });
    });
    return chain.then(function () {
      var done = [];
      try {
        var raw = storeGet(s, MIGRATIONS_KEY);
        done = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(done)) done = [];
      } catch (e) { done = []; }
      done.push({ ts: new Date().toISOString(), migrated: report.migrated,
        strippedOther: report.strippedOther });
      storeSet(s, MIGRATIONS_KEY, JSON.stringify(done));
      return report;
    });
  }
  function sealCheck(store) {
    var s = storeOf(store);
    var privateFields = (LOCKDOWN && LOCKDOWN.PRIVATE_FIELDS) ||
      ["email", "password", "pin", "phone", "birthdate", "city", "location",
        "device", "payment"];
    var stillPlain = [];
    LEGACY_KEYS.forEach(function (spec) {
      var raw = storeGet(s, spec.key);
      if (!raw) return;
      /* Une clé restante n'est « encore en clair » que si elle contient
         encore une donnée privée : le profil du créateur assaini reste
         en place (champs publics seulement), ce n'est plus du privé. */
      if (spec.key === "xchange-creator-profile-v1") {
        try {
          var obj = JSON.parse(raw);
          var hasPrivate = obj && typeof obj === "object" && !Array.isArray(obj) &&
            privateFields.some(function (f) {
              var v = obj[f];
              if (v === undefined || v === "" || v === null) return false;
              /* Valeur masquée (••• / ***) : ce n'est plus une donnée
                 privée en clair. */
              if (typeof v === "string" && (v.indexOf("••") !== -1 || v.indexOf("***") !== -1)) return false;
              return true;
            });
          if (hasPrivate) stillPlain.push(spec.key);
        } catch (e) { stillPlain.push(spec.key + " (illisible)"); }
        return;
      }
      stillPlain.push(spec.key);
    });
    var vaulted = [];
    KINDS.forEach(function (k) {
      if (storeGet(s, vaultKeyName(k))) vaulted.push(k);
    });
    return { stillPlaintext: stillPlain, vaultedKinds: vaulted,
      alreadyEncrypted: ALREADY_ENCRYPTED_KEYS.filter(function (k) { return !!storeGet(s, k); }) };
  }

  /* --- Rotation de la clé de coffre : nouvelle clé, tout re-chiffré. --- */
  function rotateVaultKey(password, pin1, pin2, store) {
    var s = storeOf(store);
    if (!isUnlocked()) {
      return Promise.reject(new Error("Coffre verrouillé : déverrouillez-le avant la rotation."));
    }
    var oldKid = vaultKid;
    var envs = [];
    KINDS.forEach(function (k) {
      var raw = storeGet(s, vaultKeyName(k));
      if (!raw) return;
      try { envs.push(JSON.parse(raw)); } catch (e) { /* enveloppe illisible : laissée */ }
    });
    var plains = [];
    var chain = Promise.resolve();
    envs.forEach(function (env) {
      chain = chain.then(function () {
        return decryptCompiled(env, s).then(function (obj) {
          plains.push({ kind: env.kind, owner: env.owner, object: obj });
        });
      });
    });
    return chain
      .then(function () {
        return subtle().generateKey(
          { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
      })
      .then(function (newKey) {
        var salt = randomBytes(16);
        return deriveWrappingKey(password, pin1, pin2, salt)
          .then(function (wrappingKey) {
            return wrapVaultKey(newKey, wrappingKey);
          })
          .then(function (fresh) {
            fresh.salt = b64urlEncode(salt);
            vaultKey = newKey;
            vaultKid = fresh.kid;
            storeSet(s, VAULT_KEY, JSON.stringify(fresh));
            return fresh;
          });
      })
      .then(function () {
        var seq = Promise.resolve();
        var reencrypted = [];
        plains.forEach(function (p) {
          seq = seq.then(function () {
            return encryptCompiled(p.kind, p.owner, p.object, s).then(function (env) {
              storeSet(s, vaultKeyName(p.kind), JSON.stringify(env));
              reencrypted.push(p.kind);
            });
          });
        });
        return seq.then(function () {
          return { oldKid: oldKid, kid: vaultKid, reencrypted: reencrypted };
        });
      });
  }

  /* --- Sauvegarde de la clé de coffre (phrase de récupération, à part). --- */
  function exportVaultBackup(passphrase, store) {
    if (!isUnlocked()) {
      return Promise.reject(new Error("Coffre verrouillé : déverrouillez-le avant d'exporter la sauvegarde."));
    }
    var salt = randomBytes(16);
    return deriveBackupKey(passphrase, salt)
      .then(function (bk) {
        return subtle().exportKey("raw", vaultKey).then(function (raw) {
          return aesGcmEncrypt(bk, new Uint8Array(raw), null);
        });
      })
      .then(function (enc) {
        return { v: 1, kind: VAULT_BACKUP_KIND, kid: vaultKid,
          salt: b64urlEncode(salt), iv: enc.iv, data: enc.data };
      });
  }
  function importVaultBackup(backup, passphrase, store) {
    var s = storeOf(store);
    if (!backup || backup.kind !== VAULT_BACKUP_KIND || !backup.salt ||
      !backup.iv || !backup.data) {
      return Promise.reject(new Error("Sauvegarde de coffre invalide."));
    }
    return deriveBackupKey(passphrase, b64urlDecode(backup.salt))
      .then(function (bk) {
        return aesGcmDecrypt(bk, backup.iv, backup.data, null);
      })
      .then(function (plain) {
        return subtle().importKey("raw", new Uint8Array(plain),
          { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
      })
      .then(function (key) {
        vaultKey = key;
        vaultKid = backup.kid || kidNew();
        var h = myHandle(s);
        if (h) storeSet(s, VAULT_OWNER_KEY, h);
        return { kid: vaultKid };
      });
  }

  /* --- Export (ses propres enveloppes seulement) et révocation. --- */
  function exportOwnCompiled(kind, ownerHandle, store) {
    var s = storeOf(store);
    if (!isOwn(ownerHandle, s)) {
      deny("export-coffre-autrui", ownerHandle, s);
      return Promise.reject(new Error(
        "Export refusé : les données compilées d'autrui ne peuvent pas être exportées, même par le compte créateur."));
    }
    var raw = storeGet(s, vaultKeyName(kind));
    if (!raw) return Promise.resolve(null);
    return Promise.resolve(raw);
  }
  function revokeVault(store) {
    var s = storeOf(store);
    var removed = [];
    lock();
    [VAULT_KEY, VAULT_OWNER_KEY, MIGRATIONS_KEY].concat(KINDS.map(vaultKeyName)).forEach(function (k) {
      if (storeGet(s, k)) { storeDel(s, k); removed.push(k); }
    });
    return { removed: removed };
  }
  function status(store) {
    var s = storeOf(store);
    var check = sealCheck(s);
    return { unlocked: isUnlocked(), kid: vaultKid,
      vaultedKinds: check.vaultedKinds, stillPlaintext: check.stillPlaintext };
  }

  return {
    VERSION: VERSION,
    VAULT_KEY: VAULT_KEY,
    VAULT_PREFIX: VAULT_PREFIX,
    KINDS: KINDS,
    LEGACY_KEYS: LEGACY_KEYS,
    ALREADY_ENCRYPTED_KEYS: ALREADY_ENCRYPTED_KEYS,
    unlock: unlock,
    lock: lock,
    isUnlocked: isUnlocked,
    encryptCompiled: encryptCompiled,
    decryptCompiled: decryptCompiled,
    isEnvelope: isEnvelope,
    envelopeLeaksPlaintext: envelopeLeaksPlaintext,
    saveCompiled: saveCompiled,
    loadCompiled: loadCompiled,
    sealPlaintextLegacy: sealPlaintextLegacy,
    sealCheck: sealCheck,
    rotateVaultKey: rotateVaultKey,
    exportVaultBackup: exportVaultBackup,
    importVaultBackup: importVaultBackup,
    exportOwnCompiled: exportOwnCompiled,
    revokeVault: revokeVault,
    status: status
  };
});
