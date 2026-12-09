/* XchanGe — Messagerie chiffrée de bout en bout v1.1.0 (8 déc. 2026).
   Interface de la messagerie : le texte en clair n'existe qu'en mémoire,
   le temps d'afficher un fil ouvert. Tout ce qui est stocké ou envoyé est
   une enveloppe chiffrée (voir xchange-e2ee.js).
   v1.1.0 — MESSAGE DE BIENVENUE AUTOMATIQUE (Steve, 8 déc. 2026) :
   à l'inscription, XchanGe envoie automatiquement un message de
   bienvenue (FR + EN, promotion du premier mois gratuit) dans la boîte
   de messages du nouvel utilisateur. Il apparaît comme une conversation
   « @XchanGe » en tête de liste. C'est un message SYSTÈME, identique
   pour tous — pas un échange privé : il n'est pas chiffré de bout en
   bout (rien de privé à protéger), on ne peut pas y répondre, et il
   reste lisible même messagerie verrouillée. Voir xchange-bienvenue.js.
   - 1-à-1 : chiffré de bout en bout. Groupes : PAS chiffrés en v1
     (clés de groupe v2, spec serveur) — l'interface l'affiche clairement.
   - Envoi serveur : POST /api/xchange/messages (enveloppe seule). Tant que
     la route répond 404, le message chiffré reste en file locale
     (xchange-e2ee-outbox-v1) avec le statut « en attente d'envoi » — il
     n'est jamais renvoyé en clair, jamais perdu. Réception : polling
     GET /api/xchange/messages/inbox (30 s) quand le serveur répond.
   - « Mes notes chiffrées » : conversation avec soi-même, qui fonctionne
     dès aujourd'hui, sans serveur (chiffrée avec sa propre clé).
   - Clé publique d'un contact : annuaire serveur quand il existe, sinon
     import hors ligne (le contact partage sa clé publique, jamais sa clé
     privée). Changement de clé = avertissement + blocage tant que
     l'utilisateur ne confirme pas la nouvelle empreinte.
   - Verrouillage : efface les clés de la mémoire et le texte en clair de
     l'écran. Déconnexion (FamePin) = verrouillage automatique.
   Aucun console.log du texte, aucun texte en clair dans localStorage,
   sessionStorage ou l'URL. */
(function () {
  "use strict";

  var VERSION = "1.1.0";
  var SERVER = "https://fame-server.thastevefame.workers.dev";
  var ID_KEY = "xchange-e2ee-identity-v1";
  var SALT_KEY = "xchange-e2ee-salt-v1";
  var MSGS_KEY = "xchange-messages-e2ee-v1";
  var OUTBOX_KEY = "xchange-e2ee-outbox-v1";
  var CONTACTS_KEY = "xchange-e2ee-contacts-v1";
  var PUBKEYS_KEY = "xchange-e2ee-pubkeys-v1";
  var SELF_HANDLE = "__self__";
  var SELF_LABEL = "Mes notes chiffrées";
  var SYSTEM_HANDLE = "@XchanGe";
  var SYSTEM_LABEL = "XchanGe";
  var WELCOME_KEY = "xchange-welcome-v1";
  var POLL_MS = 30000;

  var E2EE = null;
  var identity = null; /* {privateKey, publicJwk, fingerprint} — mémoire seulement */
  var wrappingSalt = null; /* Uint8Array — mémoire seulement */
  var openHandle = SELF_HANDLE;
  var plainCache = {}; /* handle -> [{from, to, ts, text, status}] mémoire seulement */
  var pollTimer = null;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function storeGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function storeSet(key, value) {
    try { window.localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }
  function storeDel(key) {
    try { window.localStorage.removeItem(key); } catch (e) {}
  }
  function loadJSON(key, fallback) {
    try {
      var raw = storeGet(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, value) { return storeSet(key, JSON.stringify(value)); }
  function myEmail() {
    try {
      if (window.FamePin && FamePin.getEmail) return FamePin.getEmail() || "";
    } catch (e) {}
    return "";
  }
  function authHeaders() {
    try {
      if (window.FamePin && FamePin.authHeaders) return FamePin.authHeaders() || {};
    } catch (e) {}
    return {};
  }
  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* Page de profil d'un identifiant (8 déc. 2026, Steve : photo de
     profil cliquable partout sur XchanGe) : mêmes règles que
     XchanGeProfileEdit.profilePageUrl (canonique, dans
     xchange-profile-edit.js) — recopiées ici car la messagerie se
     rend sans ce module dans les tests ; la version canonique prime
     quand elle est chargée (sauf pour __self__, propre à la
     messagerie : votre carte). */
  function profilePageUrl(handle) {
    if (handle === SELF_HANDLE) return "profils.html#my-profile-card";
    if (typeof window !== "undefined" && window.XchanGeProfileEdit &&
        typeof window.XchanGeProfileEdit.profilePageUrl === "function") {
      try { return window.XchanGeProfileEdit.profilePageUrl(handle); } catch (e) {}
    }
    var h = String(handle == null ? "" : handle).replace(/^@/, "").trim().toLowerCase();
    if (h === "stevefame" || h === "stevepronovost") return "profils.html#creator-profile";
    if (!h || h === "vous" || h === "you") return "profils.html#my-profile-card";
    var mine = loadJSON("xchange-my-profile-v1", null);
    if (mine && mine.handle && String(mine.handle).replace(/^@/, "").toLowerCase() === h) return "profils.html#my-profile-card";
    return "profils.html";
  }

  /* ---------- Annuaire des clés publiques (local + serveur quand il existe). ---------- */
  function loadPubkeys() { return loadJSON(PUBKEYS_KEY, {}); }
  function savePubkeys(map) { saveJSON(PUBKEYS_KEY, map); }
  function fetchServerPubkey(handle) {
    var url = SERVER + "/api/xchange/keys/" + encodeURIComponent(handle.replace(/^@/, ""));
    return fetch(url, { method: "GET", headers: authHeaders() }).then(function (res) {
      if (!res.ok) return null;
      return res.json();
    }).then(function (data) {
      if (!data || !data.publicKey) return null;
      return data.publicKey;
    }).catch(function () { return null; });
  }
  /* Renvoie {jwk, changed} — changed = la clé a changé depuis la première vue. */
  function resolvePubkey(handle) {
    var map = loadPubkeys();
    var cached = map[handle];
    if (handle === SELF_HANDLE) {
      if (!identity) return Promise.resolve(null);
      return Promise.resolve({ jwk: identity.publicJwk, changed: false, cached: true });
    }
    return fetchServerPubkey(handle).then(function (serverJwk) {
      if (serverJwk) {
        return E2EE.fingerprint(serverJwk).then(function (fp) {
          if (cached && cached.fingerprint && cached.fingerprint !== fp) {
            return { jwk: serverJwk, fingerprint: fp, changed: true, cached: true };
          }
          map[handle] = { jwk: serverJwk, fingerprint: fp,
            firstSeen: cached ? cached.firstSeen : Date.now(),
            verified: cached ? !!cached.verified : false };
          savePubkeys(map);
          return { jwk: serverJwk, fingerprint: fp, changed: false, cached: !!cached };
        });
      }
      if (cached) return { jwk: cached.jwk, fingerprint: cached.fingerprint, changed: false, cached: true };
      return null;
    });
  }
  function importPubkey(handle, jwk) {
    return E2EE.fingerprint(jwk).then(function (fp) {
      var map = loadPubkeys();
      var prev = map[handle];
      map[handle] = { jwk: jwk, fingerprint: fp,
        firstSeen: prev ? prev.firstSeen : Date.now(), verified: false };
      savePubkeys(map);
      return { fingerprint: fp, changed: !!(prev && prev.fingerprint !== fp) };
    });
  }

  /* ---------- Messages stockés : enveloppes chiffrées seulement. ---------- */
  /* Enveloppes chiffrées : stockées TELLES QUELLES en IndexedDB
     (8 déc. 2026, Steve : xchange-indexeddb.js) — opaques, jamais
     déchiffrées ici ; le chiffrement et les règles de blocage ne
     changent pas. Repli localStorage dans le module. */
  function loadEnvelopes() {
    if (typeof window !== "undefined" && window.XchanGeDB) {
      try { return window.XchanGeDB.messages(); } catch (e) {}
    }
    return loadJSON(MSGS_KEY, []);
  }
  function saveEnvelopes(list) {
    if (typeof window !== "undefined" && window.XchanGeDB) {
      try { window.XchanGeDB.saveMessages(list); return; } catch (e) {}
    }
    saveJSON(MSGS_KEY, list);
  }
  function loadOutbox() { return loadJSON(OUTBOX_KEY, []); }
  function saveOutbox(list) { saveJSON(OUTBOX_KEY, list); }
  function loadContacts() { return loadJSON(CONTACTS_KEY, [SELF_HANDLE]); }
  function saveContacts(list) { saveJSON(CONTACTS_KEY, list); }

  /* Message de bienvenue automatique de XchanGe (v1.1.0, Steve,
     8 déc. 2026) : enregistré à l'inscription par xchange-bienvenue.js.
     Message système identique pour tous — pas un échange privé chiffré. */
  function loadWelcome() {
    try {
      if (typeof window !== "undefined" && window.XchanGeBienvenue &&
          typeof window.XchanGeBienvenue.get === "function") {
        return window.XchanGeBienvenue.get();
      }
      var raw = storeGet(WELCOME_KEY);
      if (!raw) return null;
      var rec = JSON.parse(raw);
      if (!rec || typeof rec.ts !== "number") return null;
      return { ts: rec.ts, read: rec.read === true,
        textFr: (window.XchanGeBienvenue && window.XchanGeBienvenue.TEXT_FR) || "",
        textEn: (window.XchanGeBienvenue && window.XchanGeBienvenue.TEXT_EN) || "" };
    } catch (e) { return null; }
  }
  function markWelcomeRead() {
    try {
      if (typeof window !== "undefined" && window.XchanGeBienvenue &&
          typeof window.XchanGeBienvenue.markRead === "function") {
        window.XchanGeBienvenue.markRead();
      }
    } catch (e) { /* lecture seule : jamais de blocage */ }
  }

  /* ---------- Transport serveur (enveloppes seules, jamais de texte). ---------- */
  function serverSend(envelope) {
    return fetch(SERVER + "/api/xchange/messages", {
      method: "POST",
      headers: Object.assign({ "Content-Type": "application/json" }, authHeaders()),
      body: JSON.stringify({ envelope: envelope })
    }).then(function (res) {
      if (res.status === 404) return { queued: true, reason: "serveur-404" };
      if (!res.ok) return { queued: true, reason: "serveur-" + res.status };
      return { queued: false };
    }).catch(function () { return { queued: true, reason: "hors-ligne" }; });
  }
  function serverInbox() {
    return fetch(SERVER + "/api/xchange/messages/inbox", {
      method: "GET", headers: authHeaders()
    }).then(function (res) {
      if (!res.ok) return [];
      return res.json();
    }).then(function (data) {
      var list = (data && data.envelopes) || [];
      return list.filter(function (env) { return E2EE.isEnvelope(env); });
    }).catch(function () { return []; });
  }
  function flushOutbox() {
    var outbox = loadOutbox();
    if (!outbox.length) return Promise.resolve(0);
    var remaining = [];
    var chain = Promise.resolve(0);
    outbox.forEach(function (env) {
      chain = chain.then(function (sent) {
        return serverSend(env).then(function (r) {
          if (r.queued) { remaining.push(env); return sent; }
          return sent + 1;
        });
      });
    });
    return chain.then(function (sent) {
      saveOutbox(remaining);
      return sent;
    });
  }
  function pollInbox() {
    if (!identity) return;
    serverInbox().then(function (incoming) {
      if (!incoming.length) return;
      var stored = loadEnvelopes(), changed = false;
      var known = {};
      stored.forEach(function (e) { known[e.ct] = true; });
      var chain = Promise.resolve();
      incoming.forEach(function (env) {
        if (known[env.ct]) return;
        chain = chain.then(function () {
          return E2EE.decryptMessage(env, identity.privateKey).then(function (msg) {
            stored.push(env);
            changed = true;
            addPlain(env.from === myHandle() ? env.to : env.from, msg);
          }).catch(function () {
            /* Enveloppe illisible (clé changée, corrompue) : on la garde
               chiffrée, on affiche un avertissement, jamais le chiffré. */
            stored.push(env);
            changed = true;
            addPlain(env.from, { text: "", from: env.from, to: env.to,
              ts: env.ts, unreadable: true });
          });
        });
      });
      return chain.then(function () {
        if (changed) { saveEnvelopes(stored); renderThread(); }
      });
    }).catch(function () {});
  }
  function myHandle() {
    var email = myEmail();
    return email ? "@" + email.split("@")[0] : "@moi";
  }
  var loadedHandles = {};
  /* Re-déchiffre les enveloppes stockées d'un fil après déverrouillage.
     Les copies destinataire (chiffrées pour l'autre) ne se déchiffrent pas
     ici : la copie-pour-soi, mêmes from/to/ts, prend le relais. Les
     doublons (même ts + même texte) sont ignorés. */
  function decryptStoredFor(handle) {
    if (!identity || loadedHandles[handle]) return Promise.resolve();
    loadedHandles[handle] = true;
    var stored = loadEnvelopes().filter(function (env) {
      return (env.to === handle && env.from === myHandle()) ||
        (env.from === handle && env.to === myHandle()) ||
        (handle === SELF_HANDLE && env.to === SELF_HANDLE);
    });
    var seen = {};
    (plainCache[handle] || []).forEach(function (m) { seen[m.ts + "|" + m.text] = true; });
    var chain = Promise.resolve();
    stored.forEach(function (env) {
      chain = chain.then(function () {
        return E2EE.decryptMessage(env, identity.privateKey).then(function (msg) {
          if (!seen[msg.ts + "|" + msg.text]) {
            seen[msg.ts + "|" + msg.text] = true;
            addPlain(handle, { text: msg.text, from: msg.from, to: msg.to, ts: msg.ts,
              status: env.to === handle && env.from === myHandle() ? "envoyé, chiffré" : "" });
          }
        }).catch(function () { /* Copie destinataire : normale, on l'ignore. */ });
      });
    });
    return chain.then(function () {
      (plainCache[handle] || []).sort(function (a, b) { return a.ts - b.ts; });
    });
  }
  function addPlain(handle, msg) {
    if (!plainCache[handle]) plainCache[handle] = [];
    plainCache[handle].push(msg);
  }

  /* ---------- Identité : créer / déverrouiller / verrouiller / sauvegarder. ---------- */
  function hasIdentity() { return !!storeGet(ID_KEY); }
  function createIdentity(password, pin1, pin2) {
    var salt = new Uint8Array(16);
    (window.crypto || {}).getRandomValues
      ? window.crypto.getRandomValues(salt)
      : null;
    return E2EE.generateIdentity().then(function (pair) {
      return E2EE.deriveWrappingKey(password, pin1, pin2, salt).then(function (wkey) {
        return E2EE.wrapPrivateKeyWithSalt(pair.privateKey, wkey, salt).then(function (wrapped) {
          return E2EE.exportPublicKey(pair.publicKey).then(function (pubJwk) {
            return E2EE.fingerprint(pubJwk).then(function (fp) {
              if (!storeSet(SALT_KEY, E2EE.b64urlEncode(salt))) {
                throw new Error("Stockage local indisponible.");
              }
              if (!storeSet(ID_KEY, JSON.stringify(wrapped))) {
                storeDel(SALT_KEY);
                throw new Error("Stockage local indisponible.");
              }
              /* La clé publique n'est pas secrète : on la garde en clair. */
              storeSet("xchange-e2ee-public-v1", JSON.stringify(pubJwk));
              identity = { privateKey: pair.privateKey, publicJwk: pubJwk, fingerprint: fp };
              wrappingSalt = salt;
              return identity;
            });
          });
        });
      });
    });
  }
  function unlockIdentity(password, pin1, pin2) {
    var wrappedRaw = storeGet(ID_KEY), saltRaw = storeGet(SALT_KEY);
    if (!wrappedRaw || !saltRaw) return Promise.reject(new Error("Aucune clé sur cet appareil."));
    var salt = E2EE.b64urlDecode(saltRaw);
    var wrapped = JSON.parse(wrappedRaw);
    return E2EE.deriveWrappingKey(password, pin1, pin2, salt).then(function (wkey) {
      return E2EE.unwrapPrivateKey(wrapped, wkey);
    }).then(function (privKey) {
      /* La JWK privée ECDH contient x et y : la clé publique s'en dérive. */
      return window.crypto.subtle.exportKey("jwk", privKey).then(function (privJwk) {
        var pubJwk = { kty: privJwk.kty, crv: privJwk.crv, x: privJwk.x, y: privJwk.y };
        return E2EE.fingerprint(pubJwk).then(function (fp) {
          storeSet("xchange-e2ee-public-v1", JSON.stringify(pubJwk));
          identity = { privateKey: privKey, publicJwk: pubJwk, fingerprint: fp };
          wrappingSalt = salt;
          return identity;
        });
      });
    });
  }
  function lockIdentity() {
    identity = null;
    wrappingSalt = null;
    plainCache = {};
    loadedHandles = {};
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    renderAll();
  }

  /* ---------- Envoi. ---------- */
  function sendMessage(handle, text) {
    if (!identity || !identity.privateKey) {
      return Promise.reject(new Error("Messagerie verrouillée."));
    }
    var meta = { from: myHandle(), to: handle, ts: Date.now() };
    if (handle === SELF_HANDLE) {
      return E2EE.encryptForSelf(text, identity.privateKey, identity.publicJwk, meta)
        .then(function (env) {
          var stored = loadEnvelopes();
          stored.push(env);
          saveEnvelopes(stored);
          addPlain(SELF_HANDLE, { text: text, from: meta.from, to: SELF_HANDLE,
            ts: meta.ts, status: "chiffré" });
          renderThread();
          return { queued: false, self: true };
        });
    }
    return resolvePubkey(handle).then(function (resolved) {
      if (!resolved) throw new Error("Clé publique introuvable pour " + handle + ".");
      if (resolved.changed) {
        throw new Error("Clé publique changée pour " + handle +
          " — vérifiez l'empreinte avant d'envoyer.");
      }
      return E2EE.encryptMessage(text, identity.privateKey, resolved.jwk, meta)
        .then(function (env) {
          /* Copie pour soi : mêmes from/to/ts, chiffrée avec ma propre clé,
             pour relire mes messages envoyés après verrouillage. */
          return E2EE.encryptForSelf(text, identity.privateKey, identity.publicJwk, meta)
            .then(function (selfEnv) {
              var stored = loadEnvelopes();
              stored.push(env); stored.push(selfEnv);
              saveEnvelopes(stored);
              addPlain(handle, { text: text, from: meta.from, to: handle,
                ts: meta.ts, status: "chiffrement" });
              renderThread();
              return serverSend(env).then(function (r) {
                if (r.queued) {
                  var outbox = loadOutbox();
                  outbox.push(env);
                  saveOutbox(outbox);
                  markStatus(handle, meta.ts, "en attente d'envoi (serveur à venir)");
                  renderThread();
                } else {
                  markStatus(handle, meta.ts, "envoyé, chiffré");
                  renderThread();
                }
                return r;
              });
            });
        });
    });
  }
  function markStatus(handle, ts, status) {
    var list = plainCache[handle] || [];
    for (var i = list.length - 1; i >= 0; i--) {
      if (list[i].ts === ts) { list[i].status = status; break; }
    }
  }

  /* ---------- Rendu (texte en clair en mémoire seulement). ---------- */
  function setStatus(text) {
    var n = $("e2ee-status");
    if (n) n.textContent = text || "";
  }
  function renderKeyPanel() {
    var panel = $("e2ee-key-panel");
    if (!panel) return;
    panel.innerHTML = "";
    var title = el("h3", "e2ee-key-title",
      identity ? "🔒 Messagerie déverrouillée" : "🔒 Messagerie chiffrée de bout en bout");
    panel.appendChild(title);
    if (!hasIdentity()) {
      panel.appendChild(el("p", "e2ee-key-note",
        "Créez votre clé de chiffrement : elle est générée sur cet appareil, " +
        "protégée par votre mot de passe et vos deux PIN, et ne quitte jamais " +
        "cet appareil. Sans elle, personne — pas même le serveur — ne peut " +
        "lire vos messages. Pensez à exporter votre sauvegarde."));
      var form = el("div", "e2ee-key-form");
      form.innerHTML =
        '<label>Mot de passe <input id="e2ee-setup-password" type="password" autocomplete="off"></label>' +
        '<label>PIN 1 <input id="e2ee-setup-pin1" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label>' +
        '<label>PIN 2 <input id="e2ee-setup-pin2" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label>' +
        '<p class="e2ee-key-note">Saisis ici seulement, pour déverrouiller votre clé sur cet appareil. Jamais envoyés, jamais stockés.</p>' +
        '<button type="button" id="e2ee-create-key" class="e2ee-btn e2ee-btn-primary">Créer ma clé de chiffrement</button>';
      panel.appendChild(form);
      var btn = form.querySelector("#e2ee-create-key");
      btn.addEventListener("click", function () {
        var pw = $("e2ee-setup-password").value;
        var p1 = $("e2ee-setup-pin1").value;
        var p2 = $("e2ee-setup-pin2").value;
        setStatus("Création de votre clé…");
        createIdentity(pw, p1, p2).then(function () {
          setStatus("Clé créée. Exportez votre sauvegarde maintenant.");
          renderAll();
        }).catch(function (err) { setStatus("Erreur : " + err.message); });
      });
      return;
    }
    if (!identity) {
      panel.appendChild(el("p", "e2ee-key-note",
        "Votre clé est sur cet appareil, chiffrée. Déverrouillez-la avec " +
        "votre mot de passe et vos deux PIN pour lire et envoyer des messages."));
      var form2 = el("div", "e2ee-key-form");
      form2.innerHTML =
        '<label>Mot de passe <input id="e2ee-unlock-password" type="password" autocomplete="off"></label>' +
        '<label>PIN 1 <input id="e2ee-unlock-pin1" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label>' +
        '<label>PIN 2 <input id="e2ee-unlock-pin2" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label>' +
        '<button type="button" id="e2ee-unlock-key" class="e2ee-btn e2ee-btn-primary">Déverrouiller ma messagerie</button>' +
        '<button type="button" id="e2ee-import-backup" class="e2ee-btn">Restaurer depuis une sauvegarde</button>';
      panel.appendChild(form2);
      form2.querySelector("#e2ee-unlock-key").addEventListener("click", function () {
        var pw = $("e2ee-unlock-password").value;
        var p1 = $("e2ee-unlock-pin1").value;
        var p2 = $("e2ee-unlock-pin2").value;
        setStatus("Déverrouillage…");
        unlockIdentity(pw, p1, p2).then(function () {
          setStatus("Messagerie déverrouillée.");
          startPolling();
          renderAll();
        }).catch(function () {
          setStatus("Mot de passe ou PIN incorrect — impossible de déverrouiller.");
        });
      });
      form2.querySelector("#e2ee-import-backup").addEventListener("click", function () {
        openBackupImport();
      });
      return;
    }
    /* Déverrouillé : empreinte, sauvegarde, verrouillage, révocation. */
    var fp = el("p", "e2ee-safety");
    fp.innerHTML = "Empreinte de sécurité : <code>" +
      escapeHtml(E2EE.formatFingerprint(identity.fingerprint)) + "</code>";
    panel.appendChild(fp);
    panel.appendChild(el("p", "e2ee-key-note",
      "Partagez cette empreinte avec vos contacts hors ligne pour vérifier " +
      "que personne ne se fait passer pour vous. Code court : " +
      E2EE.shortCode(identity.fingerprint) + "."));
    var actions = el("div", "e2ee-key-actions");
    actions.innerHTML =
      '<button type="button" id="e2ee-export-backup" class="e2ee-btn">Exporter ma sauvegarde chiffrée</button>' +
      '<button type="button" id="e2ee-lock" class="e2ee-btn">🔒 Verrouiller</button>' +
      '<button type="button" id="e2ee-revoke" class="e2ee-btn e2ee-btn-danger">Révoquer ma clé</button>';
    panel.appendChild(actions);
    actions.querySelector("#e2ee-export-backup").addEventListener("click", openBackupExport);
    actions.querySelector("#e2ee-lock").addEventListener("click", function () {
      lockIdentity();
      setStatus("Messagerie verrouillée. Les messages en clair ont été effacés de l'écran.");
    });
    actions.querySelector("#e2ee-revoke").addEventListener("click", function () {
      if (!window.confirm("Révoquer votre clé ? Tous vos messages chiffrés " +
        "deviendront illisibles, même pour vous. Cette action est définitive.")) return;
      storeDel(ID_KEY); storeDel(SALT_KEY);
      storeDel("xchange-e2ee-public-v1");
      lockIdentity();
      setStatus("Clé révoquée. Créez une nouvelle clé pour recommencer.");
    });
  }
  function openBackupExport() {
    var phrase = window.prompt("Choisissez une phrase de récupération (8 caractères minimum).\n" +
      "Elle seule pourra rouvrir votre sauvegarde — ne la perdez pas, " +
      "personne ne peut la récupérer pour vous.");
    if (!phrase) return;
    E2EE.exportBackup(identity.privateKey, phrase).then(function (backup) {
      var blob = new Blob([JSON.stringify(backup, null, 2)],
        { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "xchange-cle-chiffrement.xchange-key";
      a.click();
      setStatus("Sauvegarde exportée. Gardez le fichier et la phrase ensemble, hors de cet appareil.");
    }).catch(function (err) { setStatus("Erreur : " + err.message); });
  }
  function openBackupImport() {
    var input = document.createElement("input");
    input.type = "file";
    input.accept = ".xchange-key,application/json";
    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var backup;
        try { backup = JSON.parse(reader.result); } catch (e) {
          setStatus("Fichier de sauvegarde invalide."); return;
        }
        var phrase = window.prompt("Phrase de récupération de cette sauvegarde :");
        if (!phrase) return;
        E2EE.importBackup(backup, phrase).then(function (privKey) {
          /* La clé est restaurée : on la re-protège avec le mot de passe
             et les PIN actuels (nouveau sel local), puis on la stocke. */
          var pw = window.prompt("Mot de passe pour protéger la clé restaurée sur cet appareil :");
          if (!pw) throw new Error("Restauration annulée.");
          var p1 = window.prompt("PIN 1 (4 chiffres) :");
          var p2 = window.prompt("PIN 2 (4 chiffres, différent du PIN 1) :");
          return createIdentityFromKey(privKey, pw, p1, p2);
        }).then(function () {
          setStatus("Sauvegarde restaurée. Messagerie déverrouillée.");
          startPolling();
          renderAll();
        }).catch(function (err) {
          setStatus("Restauration impossible : " + err.message);
        });
      };
      reader.readAsText(file);
    });
    input.click();
  }
  /* Stocke une clé privée existante (restauration) sous une nouvelle
     protection mot de passe + PIN + sel local neuf. */
  function createIdentityFromKey(privKey, password, pin1, pin2) {
    var salt = new Uint8Array(16);
    window.crypto.getRandomValues(salt);
    return E2EE.deriveWrappingKey(password, pin1, pin2, salt).then(function (wkey) {
      return E2EE.wrapPrivateKeyWithSalt(privKey, wkey, salt);
    }).then(function (wrapped) {
      return window.crypto.subtle.exportKey("jwk", privKey).then(function (privJwk) {
        var pubJwk = { kty: privJwk.kty, crv: privJwk.crv, x: privJwk.x, y: privJwk.y };
        return E2EE.fingerprint(pubJwk).then(function (fp) {
          if (!storeSet(SALT_KEY, E2EE.b64urlEncode(salt)) ||
            !storeSet(ID_KEY, JSON.stringify(wrapped))) {
            throw new Error("Stockage local indisponible.");
          }
          storeSet("xchange-e2ee-public-v1", JSON.stringify(pubJwk));
          identity = { privateKey: privKey, publicJwk: pubJwk, fingerprint: fp };
          wrappingSalt = salt;
          return identity;
        });
      });
    });
  }
  function renderContacts() {
    var list = $("e2ee-conv-list");
    if (!list) return;
    list.innerHTML = "";
    var contacts = loadContacts();
    /* Conversation système XchanGe (message de bienvenue automatique) :
       en tête de liste quand le message a été envoyé à l'inscription. */
    var welcome = loadWelcome();
    var shown = contacts.slice();
    if (welcome && shown.indexOf(SYSTEM_HANDLE) === -1) shown.unshift(SYSTEM_HANDLE);
    shown.forEach(function (handle) {
      var label = handle === SELF_HANDLE ? SELF_LABEL
        : handle === SYSTEM_HANDLE ? SYSTEM_LABEL : handle;
      var unread = handle === SYSTEM_HANDLE && welcome && !welcome.read ? " ●" : "";
      var item = el("button", "e2ee-conv" + (handle === openHandle ? " e2ee-conv-open" : ""),
        (handle === SELF_HANDLE ? "🔒 " : handle === SYSTEM_HANDLE ? "" : "") + label + unread);
      /* Photo de l'expéditeur dans la liste (Steve, 8 déc. 2026) : le
         logo XchanGe devant la conversation système, comme la photo de
         profil devant chaque message. */
      if (handle === SYSTEM_HANDLE) {
        item.innerHTML = '<img class="e2ee-conv-photo" src="assets/img/xchange-logo.webp" alt="" onerror="this.style.display=\'none\'">' +
          '<span>' + label + unread + '</span>';
        /* Photo cliquable (8 déc. 2026, Steve) : un clic sur la photo
           ouvre la page du compte, sans ouvrir la conversation (la
           photo est dans un bouton : navigation par code, pas de lien
           imbriqué dans un bouton). */
        var convPhoto = item.querySelector(".e2ee-conv-photo");
        if (convPhoto) convPhoto.addEventListener("click", function (ev) {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          window.location.href = profilePageUrl(handle);
        });
      }
      item.type = "button";
      item.addEventListener("click", function () {
        openHandle = handle;
        renderContacts();
        renderThread();
      });
      list.appendChild(item);
    });
    var empty = document.querySelector("#messagerie .empty-state");
    if (empty) empty.hidden = contacts.length > 1;
  }
  function renderThread() {
    var thread = $("e2ee-thread");
    if (!thread) return;
    thread.innerHTML = "";
    var handle = openHandle;
    var label = handle === SELF_HANDLE ? SELF_LABEL
      : handle === SYSTEM_HANDLE ? SYSTEM_LABEL : handle;
    var head = el("div", "e2ee-thread-head");
    head.appendChild(el("h3", "", (handle === SYSTEM_HANDLE ? "✉ " : "🔒 ") + label));
    var sub = el("p", "e2ee-thread-sub",
      handle === SELF_HANDLE
        ? "Chiffré de bout en bout — lisible par vous seul, sur cet appareil."
        : handle === SYSTEM_HANDLE
        ? "Message automatique de XchanGe — envoyé à votre inscription."
        : "Chiffré de bout en bout — seul " + handle + " peut lire ces messages.");
    head.appendChild(sub);
    thread.appendChild(head);
    /* Conversation système XchanGe (message de bienvenue automatique) :
       lisible sans déverrouiller la clé — ce n'est pas un échange privé
       chiffré, mais un message système identique pour tous. Pas de
       compositeur : on ne répond pas au compte système. */
    if (handle === SYSTEM_HANDLE) {
      var welcome = loadWelcome();
      if (!welcome) {
        thread.appendChild(el("p", "e2ee-thread-empty", "Aucun message de XchanGe pour l'instant."));
        return;
      }
      markWelcomeRead();
      /* Identité de l'expéditeur (Steve, 8 déc. 2026) : comme tous les
         messages, le message de bienvenue affiche la photo, le nom,
         l'identifiant et le badge de l'expéditeur — ici XchanGe, badge
         Diamant (produit de Fame Software, diamant gratuit). La
         pastille est reliée à l'identifiant seulement (8 déc. 2026,
         Steve, capture 6692_41_arjd.jpg) : dans l'identifiant,
         jamais après le nom. */
      var byline = el("div", "e2ee-byline");
      /* Photo cliquable (8 déc. 2026, Steve) : un clic sur la photo de
         profil de l'expéditeur ouvre sa page (lien réel). */
      byline.innerHTML =
        '<a class="e2ee-byline-photo-link" href="' + profilePageUrl(SYSTEM_HANDLE) + '" aria-label="Voir le profil de XchanGe">' +
        '<img class="e2ee-byline-photo" src="assets/img/xchange-logo.webp" alt="XchanGe" onerror="this.style.display=\'none\'">' +
        '</a>' +
        '<span class="e2ee-byline-names"><span class="e2ee-byline-name">XchanGe</span>' +
        '<span class="e2ee-byline-handle">@XchanGe<span class="e2ee-badge-pill"><span class="e2ee-badge-xg">XG</span> Diamant</span></span></span>';
      thread.appendChild(byline);
      var box = el("div", "e2ee-messages");
      var bubble = el("div", "e2ee-bubble e2ee-bubble-them");
      if (welcome.textFr) bubble.appendChild(el("p", "e2ee-bubble-text", welcome.textFr));
      if (welcome.textEn) bubble.appendChild(el("p", "e2ee-bubble-text", welcome.textEn));
      bubble.appendChild(el("p", "e2ee-bubble-meta",
        new Date(welcome.ts).toLocaleString("fr-CA") + " — Message automatique de XchanGe"));
      box.appendChild(bubble);
      thread.appendChild(box);
      thread.appendChild(el("p", "e2ee-thread-note",
        "Message système de XchanGe, envoyé automatiquement à votre inscription. Vous ne pouvez pas répondre au compte système."));
      renderContacts();
      return;
    }
    if (!identity) {
      thread.appendChild(el("p", "e2ee-thread-locked",
        "Verrouillé : déverrouillez votre clé ci-dessus pour lire et envoyer des messages."));
      return;
    }
    if (!loadedHandles[handle]) {
      thread.appendChild(el("p", "e2ee-thread-empty", "Déchiffrement de vos messages…"));
      decryptStoredFor(handle).then(function () { renderThread(); });
      return;
    }
    var msgs = plainCache[handle] || [];
    var box = el("div", "e2ee-messages");
    if (!msgs.length) {
      box.appendChild(el("p", "e2ee-thread-empty", "Aucun message déchiffré pour l'instant."));
    }
    msgs.forEach(function (m) {
      var bubble = el("div", "e2ee-bubble " +
        (m.from === myHandle() ? "e2ee-bubble-me" : "e2ee-bubble-them"));
      if (m.unreadable) {
        bubble.appendChild(el("p", "e2ee-bubble-unreadable",
          "⚠ Message illisible (clé changée ou message corrompu)."));
      } else {
        bubble.appendChild(el("p", "e2ee-bubble-text", m.text));
      }
      var meta = el("p", "e2ee-bubble-meta",
        new Date(m.ts).toLocaleString("fr-CA") + (m.status ? " — " + m.status : ""));
      bubble.appendChild(meta);
      box.appendChild(bubble);
    });
    thread.appendChild(box);
    var composer = el("form", "e2ee-composer");
    composer.innerHTML =
      '<label class="sr-only" for="e2ee-composer-input">Message chiffré</label>' +
      '<textarea id="e2ee-composer-input" rows="2" placeholder="Message chiffré de bout en bout…"></textarea>' +
      '<button type="submit" class="e2ee-btn e2ee-btn-primary">Envoyer 🔒</button>';
    composer.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var input = $("e2ee-composer-input");
      var text = input.value;
      if (!text.trim()) return;
      input.value = "";
      sendMessage(handle, text).catch(function (err) {
        setStatus("Erreur : " + err.message);
      });
    });
    thread.appendChild(composer);
  }
  function renderNewConversation() {
    var wrap = $("e2ee-new-conv");
    if (!wrap || wrap.dataset.bound) return;
    wrap.dataset.bound = "1";
    wrap.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var input = $("e2ee-new-handle");
      var handle = (input.value || "").trim();
      if (!handle) return;
      if (handle.charAt(0) !== "@") handle = "@" + handle;
      if (!/^@[A-Za-z0-9_.\-]{1,64}$/.test(handle)) {
        setStatus("Identifiant invalide.");
        return;
      }
      if (window.XchanGeHandles && XchanGeHandles.checkHandle) {
        var check = XchanGeHandles.checkHandle(handle);
        if (check && (check.status === "blocked" || check.status === "reserved")) {
          setStatus("Identifiant bloqué — impossible d'ouvrir une conversation. Pour demander la vérification / le déblocage, écrivez à famesoftwaresupport@gmail.com.");
          return;
        }
      }
      if (handle.toLowerCase() === SYSTEM_HANDLE.toLowerCase()) {
        setStatus("Le compte système XchanGe ne reçoit pas de messages — il envoie seulement le message de bienvenue automatique.");
        return;
      }
      var contacts = loadContacts();
      if (contacts.indexOf(handle) === -1) {
        contacts.push(handle);
        saveContacts(contacts);
      }
      input.value = "";
      openHandle = handle;
      setStatus("Pour envoyer à " + handle + ", il faut d'abord sa clé publique : " +
        "demandez-lui de vous la partager, ou attendez l'annuaire serveur.");
      renderContacts();
      renderThread();
    });
  }
  function renderAll() {
    renderKeyPanel();
    renderContacts();
    renderThread();
    renderNewConversation();
  }
  function startPolling() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(pollInbox, POLL_MS);
    flushOutbox().then(function (sent) {
      if (sent) setStatus(sent + " message(s) chiffré(s) envoyé(s) depuis la file d'attente.");
    });
    pollInbox();
  }
  function init() {
    E2EE = window.XchanGeE2EE;
    if (!E2EE) {
      setStatus("Chiffrement indisponible : ce navigateur ne supporte pas WebCrypto.");
      return;
    }
    try {
      if (!window.crypto || !window.crypto.subtle) {
        setStatus("Chiffrement indisponible : WebCrypto non supporté sur ce navigateur.");
        return;
      }
    } catch (e) {
      setStatus("Chiffrement indisponible sur ce navigateur.");
      return;
    }
    if (window.FamePin && FamePin.onLogout) {
      try { FamePin.onLogout(lockIdentity); } catch (e) {}
    }
    document.addEventListener("fame-pin-logout", lockIdentity);
    /* Message de bienvenue (v1.1.0) : s'il arrive pendant que la page
       est déjà ouverte (inscription dans la boîte de connexion), la
       conversation @XchanGe apparaît dans la liste sans recharger. */
    document.addEventListener("xchange:bienvenue", function () { renderContacts(); });
    renderAll();
  }

  window.XchanGeMessagerie = {
    VERSION: VERSION,
    init: init,
    lock: lockIdentity,
    send: sendMessage,
    resolvePubkey: resolvePubkey,
    importPubkey: importPubkey
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
