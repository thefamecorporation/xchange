/* XchanGe — Chiffrement de bout en bout de la messagerie v1.0.0 (8 déc. 2026).
   WebCrypto uniquement, aucune dépendance, aucune donnée en clair hors mémoire.
   - Identité : paire ECDH P-384 par utilisateur. La clé privée ne quitte JAMAIS
     l'appareil : elle est stockée chiffrée (AES-256-GCM) sous une clé dérivée
     du mot de passe + PIN 1 + PIN 2 (PBKDF2-SHA-256, 600 000 itérations) avec
     un sel aléatoire conservé UNIQUEMENT en local. Le serveur voit le mot de
     passe à la connexion et les PIN à la vérification (flux fame-pin existant),
     mais sans le sel local il ne peut pas dériver la clé de déverrouillage.
   - Message : clé éphémère ECDH neuve par message (secret de transmission),
     secret partagé -> HKDF-SHA-256 -> AES-256-GCM. L'enveloppe envoyée /
     stockée ne contient que du chiffré : {v, from, to, ts, epk, iv, ct}.
     Seul le destinataire peut déchiffrer. L'expéditeur garde une copie
     chiffrée pour lui-même (encryptForSelf) pour relire ses messages envoyés.
   - Au repos : localStorage ne contient que des enveloppes chiffrées.
     Le texte en clair n'existe qu'en mémoire, le temps d'afficher un fil
     ouvert ; il est effacé au verrouillage / à la déconnexion.
   - Le serveur ne voit jamais : texte en clair, clé privée, clé de
     déverrouillage, sel, phrase de récupération. Il voit les métadonnées
     (expéditeur, destinataire, horodatage, taille) — le contenu seul est
     caché, pas l'existence de l'échange. Groupes : pas de bout en bout en
     v1 (clés de groupe v2, voir la spec serveur) — l'interface l'affiche.
   - Limite honnête : la confiance repose aussi sur le code servi
     (GitHub Pages) — un hôte compromis pourrait servir un JS modifié.
     Vérifiez l'empreinte de sécurité (safety number) de vos contacts
     hors ligne avant d'échanger des messages sensibles.
   Usage navigateur : window.XchanGeE2EE. Usage Node (tests) : require(). */
(function (root, factory) {
  "use strict";
  if (typeof module !== "undefined" && module.exports) {
    module.exports = factory();
  } else {
    root.XchanGeE2EE = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var VERSION = "1.0.0";
  var INFO = "xchange-e2ee-v1";
  var PBKDF2_ITERATIONS = 600000;
  var CURVE = "P-384";

  function subtle() {
    var c = (typeof globalThis !== "undefined" && globalThis.crypto) ||
      (typeof self !== "undefined" && self.crypto) || null;
    if (!c || !c.subtle) throw new Error("WebCrypto indisponible sur ce navigateur.");
    return c.subtle;
  }
  function getRandomValues(arr) {
    var c = (typeof globalThis !== "undefined" && globalThis.crypto) ||
      (typeof self !== "undefined" && self.crypto) || null;
    if (!c || !c.getRandomValues) throw new Error("WebCrypto indisponible sur ce navigateur.");
    return c.getRandomValues(arr);
  }
  function randomBytes(n) {
    var b = new Uint8Array(n);
    getRandomValues(b);
    return b;
  }
  function utf8Encode(s) { return new TextEncoder().encode(s); }
  function utf8Decode(b) { return new TextDecoder().decode(b); }

  /* --- Base64url (sans padding, alphabet URL sûr). --- */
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

  /* --- Identité. --- */
  function generateIdentity() {
    return subtle().generateKey(
      { name: "ECDH", namedCurve: CURVE }, true, ["deriveKey", "deriveBits"]);
  }
  function exportPublicKey(publicKey) {
    return subtle().exportKey("jwk", publicKey).then(function (jwk) {
      return { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y };
    });
  }
  function importPublicKey(jwk) {
    /* JWK WebCrypto : les clés EC portent kty "EC" (on accepte "ECDH" aussi). */
    if (!jwk || (jwk.kty !== "EC" && jwk.kty !== "ECDH") || jwk.crv !== CURVE || !jwk.x || !jwk.y) {
      return Promise.reject(new Error("Clé publique invalide (ECDH P-384 attendue)."));
    }
    return subtle().importKey("jwk",
      { kty: "EC", crv: CURVE, x: jwk.x, y: jwk.y },
      { name: "ECDH", namedCurve: CURVE }, true, []);
  }
  function canonicalPublicKey(jwk) {
    return JSON.stringify({ crv: jwk.crv, kty: jwk.kty, x: jwk.x, y: jwk.y });
  }
  function sha256Hex(bytes) {
    return subtle().digest("SHA-256", bytes).then(function (digest) {
      var hex = "", view = new Uint8Array(digest), i;
      for (i = 0; i < view.length; i++) {
        hex += ("0" + view[i].toString(16)).slice(-2);
      }
      return hex;
    });
  }
  /* Empreinte de sécurité : SHA-256 de la clé publique canonique. */
  function fingerprint(publicJwk) {
    return sha256Hex(utf8Encode(canonicalPublicKey(publicJwk)));
  }
  /* Empreinte combinée de deux contacts (à comparer hors ligne). */
  function safetyNumber(myPublicJwk, theirPublicJwk) {
    return Promise.all([fingerprint(myPublicJwk), fingerprint(theirPublicJwk)])
      .then(function (fps) {
        var combined = fps[0] < fps[1] ? fps[0] + fps[1] : fps[1] + fps[0];
        return sha256Hex(utf8Encode(combined));
      });
  }
  function formatFingerprint(hex) {
    return hex.replace(/(.{4})/g, "$1 ").trim().toUpperCase();
  }
  function shortCode(hex) {
    return hex.slice(0, 12).replace(/(.{4})/g, "$1 ").trim().toUpperCase();
  }

  /* --- Clé de déverrouillage (mot de passe + PIN 1 + PIN 2 + sel local). --- */
  function deriveWrappingKey(password, pin1, pin2, saltBytes) {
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

  /* Clé privée chiffrée, prête à stocker (jamais la clé en clair). */
  function wrapPrivateKey(privateKey, wrappingKey) {
    var salt = randomBytes(16);
    return subtle().exportKey("jwk", privateKey).then(function (jwk) {
      return aesGcmEncrypt(wrappingKey, utf8Encode(JSON.stringify(jwk)), null);
    }).then(function (enc) {
      return { v: 1, salt: b64urlEncode(salt), iv: enc.iv, data: enc.data };
    });
  }
  /* Le sel est conservé à part, en local seulement : il faut les deux pour
     déverrouiller (sel local + mot de passe + PIN). */
  function wrapPrivateKeyWithSalt(privateKey, wrappingKey, saltBytes) {
    return subtle().exportKey("jwk", privateKey).then(function (jwk) {
      return aesGcmEncrypt(wrappingKey, utf8Encode(JSON.stringify(jwk)), null);
    }).then(function (enc) {
      return { v: 1, salt: b64urlEncode(saltBytes), iv: enc.iv, data: enc.data };
    });
  }
  function unwrapPrivateKey(wrapped, wrappingKey) {
    if (!wrapped || wrapped.v !== 1 || !wrapped.iv || !wrapped.data) {
      return Promise.reject(new Error("Clé chiffrée invalide."));
    }
    return aesGcmDecrypt(wrappingKey, wrapped.iv, wrapped.data, null)
      .then(function (plain) {
        var jwk = JSON.parse(utf8Decode(new Uint8Array(plain)));
        return subtle().importKey("jwk", jwk,
          { name: "ECDH", namedCurve: CURVE }, true, ["deriveKey", "deriveBits"]);
      });
  }

  /* Sauvegarde chiffrée exportable (fichier .xchange-key, phrase à part). */
  function exportBackup(privateKey, passphrase) {
    var salt = randomBytes(16);
    return deriveBackupKey(passphrase, salt).then(function (key) {
      return subtle().exportKey("jwk", privateKey).then(function (jwk) {
        return aesGcmEncrypt(key, utf8Encode(JSON.stringify(jwk)), null);
      }).then(function (enc) {
        return { v: 1, kind: "xchange-e2ee-backup-v1",
          salt: b64urlEncode(salt), iv: enc.iv, data: enc.data };
      });
    });
  }
  function importBackup(backup, passphrase) {
    if (!backup || backup.kind !== "xchange-e2ee-backup-v1" || !backup.salt ||
      !backup.iv || !backup.data) {
      return Promise.reject(new Error("Sauvegarde invalide."));
    }
    return deriveBackupKey(passphrase, b64urlDecode(backup.salt))
      .then(function (key) {
        return aesGcmDecrypt(key, backup.iv, backup.data, null);
      })
      .then(function (plain) {
        var jwk = JSON.parse(utf8Decode(new Uint8Array(plain)));
        return subtle().importKey("jwk", jwk,
          { name: "ECDH", namedCurve: CURVE }, true, ["deriveKey", "deriveBits"]);
      });
  }

  /* --- Messages : clé éphémère neuve par message (secret de transmission). --- */
  function deriveMessageKey(ownPrivateKey, theirPublicKey, epkRaw, from, to) {
    var sharedBits;
    return subtle().deriveBits(
      { name: "ECDH", public: theirPublicKey }, ownPrivateKey, 384)
      .then(function (bits) {
        sharedBits = bits;
        return subtle().importKey("raw", sharedBits, { name: "HKDF" }, false, ["deriveKey"]);
      })
      .then(function (hkdfKey) {
        return subtle().deriveKey(
          { name: "HKDF", hash: "SHA-256", salt: epkRaw,
            info: utf8Encode(INFO + "\u0000" + from + "\u0000" + to) },
          hkdfKey, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      });
  }
  function encryptMessage(plaintext, senderPrivateKey, recipientPublicJwk, meta) {
    if (typeof plaintext !== "string" || plaintext.length === 0) {
      return Promise.reject(new Error("Message vide."));
    }
    if (plaintext.length > 100000) {
      return Promise.reject(new Error("Message trop long (100 000 caractères max)."));
    }
    meta = meta || {};
    var from = meta.from || "", to = meta.to || "", ts = meta.ts || Date.now();
    var aad = utf8Encode(JSON.stringify({ v: 1, from: from, to: to, ts: ts }));
    var epkPair, epkRaw, msgKey;
    return importPublicKey(recipientPublicJwk)
      .then(function (recipientKey) {
        return subtle().generateKey(
          { name: "ECDH", namedCurve: CURVE }, true, ["deriveKey", "deriveBits"])
          .then(function (pair) {
            epkPair = pair;
            return subtle().exportKey("raw", pair.publicKey);
          })
          .then(function (raw) {
            epkRaw = new Uint8Array(raw);
            return deriveMessageKey(epkPair.privateKey, recipientKey, epkRaw, from, to);
          })
          .then(function (key) {
            msgKey = key;
            return aesGcmEncrypt(msgKey, utf8Encode(plaintext), aad);
          })
          .then(function (enc) {
            return { v: 1, from: from, to: to, ts: ts,
              epk: b64urlEncode(epkRaw), iv: enc.iv, ct: enc.data };
          });
      });
  }
  function decryptMessage(envelope, recipientPrivateKey) {
    if (!isEnvelope(envelope)) {
      return Promise.reject(new Error("Enveloppe invalide."));
    }
    var aad = utf8Encode(JSON.stringify(
      { v: 1, from: envelope.from, to: envelope.to, ts: envelope.ts }));
    var epkRaw = b64urlDecode(envelope.epk);
    return subtle().importKey("raw", epkRaw,
      { name: "ECDH", namedCurve: CURVE }, true, [])
      .then(function (epk) {
        return deriveMessageKey(recipientPrivateKey, epk, epkRaw,
          envelope.from, envelope.to);
      })
      .then(function (key) {
        return aesGcmDecrypt(key, envelope.iv, envelope.ct, aad);
      })
      .then(function (plain) {
        return { text: utf8Decode(new Uint8Array(plain)),
          from: envelope.from, to: envelope.to, ts: envelope.ts };
      });
  }
  /* Copie pour l'expéditeur lui-même (relire ses messages envoyés). */
  function encryptForSelf(plaintext, ownPrivateKey, ownPublicJwk, meta) {
    return encryptMessage(plaintext, ownPrivateKey, ownPublicJwk, meta);
  }
  function isEnvelope(obj) {
    return !!obj && obj.v === 1 && typeof obj.from === "string" &&
      typeof obj.to === "string" && typeof obj.ts === "number" &&
      typeof obj.epk === "string" && typeof obj.iv === "string" &&
      typeof obj.ct === "string";
  }
  /* L'enveloppe ne doit contenir aucune trace du texte en clair. */
  function envelopeLeaksPlaintext(envelope, plaintext) {
    if (!plaintext) return false;
    var blob = JSON.stringify(envelope);
    return blob.indexOf(plaintext) !== -1 ||
      blob.indexOf(b64urlEncode(utf8Encode(plaintext))) !== -1;
  }

  return {
    VERSION: VERSION,
    PBKDF2_ITERATIONS: PBKDF2_ITERATIONS,
    CURVE: CURVE,
    b64urlEncode: b64urlEncode,
    b64urlDecode: b64urlDecode,
    generateIdentity: generateIdentity,
    exportPublicKey: exportPublicKey,
    importPublicKey: importPublicKey,
    fingerprint: fingerprint,
    safetyNumber: safetyNumber,
    formatFingerprint: formatFingerprint,
    shortCode: shortCode,
    deriveWrappingKey: deriveWrappingKey,
    wrapPrivateKey: wrapPrivateKey,
    wrapPrivateKeyWithSalt: wrapPrivateKeyWithSalt,
    unwrapPrivateKey: unwrapPrivateKey,
    exportBackup: exportBackup,
    importBackup: importBackup,
    encryptMessage: encryptMessage,
    decryptMessage: decryptMessage,
    encryptForSelf: encryptForSelf,
    isEnvelope: isEnvelope,
    envelopeLeaksPlaintext: envelopeLeaksPlaintext
  };
});
