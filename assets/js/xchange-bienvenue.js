/* XchanGe — Message de bienvenue automatique v1.0.0 (8 déc. 2026).
 *
 * Ordre de Steve (8 déc. 2026) : à l'inscription, chaque nouvel
 * utilisateur reçoit AUTOMATIQUEMENT un message de bienvenue de XchanGe,
 * directement dans sa boîte de messages — en français ET en anglais —
 * qui explique la promotion du premier mois gratuit : pendant le premier
 * mois suivant son inscription, ses posts apparaissent sur tous les fils
 * d'actualités gratuitement, puis l'algorithme régulier reprend.
 *
 * FONCTIONNEMENT (local, en attendant le backend) :
 *   - À la création du compte (événement fame-pin:pins-set, created=true,
 *     fin de l'inscription), ce module enregistre UNE SEULE FOIS le
 *     message de bienvenue dans localStorage (« xchange-welcome-v1 »),
 *     avec sa date d'envoi. Jamais renvoyé, jamais écrasé.
 *   - La messagerie (xchange-messagerie.js v1.1.0) affiche alors une
 *     conversation « @XchanGe » dans la boîte de messages, avec ce
 *     message dedans. On ne peut pas répondre au compte système.
 *   - Ce message est un message SYSTÈME, identique pour tous les
 *     nouveaux utilisateurs, sans aucune donnée personnelle : il n'est
 *     PAS chiffré de bout en bout comme les échanges privés (il n'a
 *     rien de privé à protéger), et il n'est jamais envoyé à un serveur.
 *   - Côté serveur (Kit1, spec dans xchange-nouveaux-utilisateurs/) :
 *     le même message devra être envoyé par le serveur à l'inscription
 *     (POST /api/xchange/messages, expéditeur système @XchanGe) ; la
 *     copie locale reste le repli tant que la route répond 404.
 *
 * Textes (FR puis EN, dans le même message) :
 *   FR : « Bienvenue sur XchanGe ! Pendant le premier mois suivant ton
 *   inscription, tes posts apparaissent sur tous les fils d'actualités,
 *   gratuitement — comme si tu avais le badge Diamant. Après ce premier
 *   mois, l'algorithme régulier reprend : tes posts sont visibles selon
 *   ton badge. Publie, partage, échange — XchanGe est la clé. »
 *   EN : « Welcome to XchanGe! During the first month after you sign up,
 *   your posts appear on everyone's feed, free — as if you had the
 *   Diamond badge. After that first month, the regular algorithm takes
 *   over: your posts are shown according to your badge. Post, share,
 *   exchange — XchanGe is the key. »
 */
(function () {
  "use strict";

  var VERSION = "1.0.0";
  var WELCOME_KEY = "xchange-welcome-v1";
  var SYSTEM_HANDLE = "@XchanGe";

  var TEXT_FR = "Bienvenue sur XchanGe ! Pendant le premier mois suivant ton " +
    "inscription, tes posts apparaissent sur tous les fils d'actualités, " +
    "gratuitement — comme si tu avais le badge Diamant. Après ce premier " +
    "mois, l'algorithme régulier reprend : tes posts sont visibles selon " +
    "ton badge. Publie, partage, échange — XchanGe est la clé.";

  var TEXT_EN = "Welcome to XchanGe! During the first month after you sign up, " +
    "your posts appear on everyone's feed, free — as if you had the " +
    "Diamond badge. After that first month, the regular algorithm takes " +
    "over: your posts are shown according to your badge. Post, share, " +
    "exchange — XchanGe is the key.";

  function storeGet() {
    try {
      if (typeof window === "undefined" || !window.localStorage) return null;
      return window.localStorage.getItem(WELCOME_KEY);
    } catch (e) { return null; }
  }

  function storeSet(value) {
    try {
      if (typeof window === "undefined" || !window.localStorage) return false;
      window.localStorage.setItem(WELCOME_KEY, value);
      return true;
    } catch (e) { return false; }
  }

  /* Le message de bienvenue enregistré (null si jamais envoyé). */
  function get() {
    var raw = storeGet();
    if (!raw) return null;
    try {
      var rec = JSON.parse(raw);
      if (!rec || typeof rec.ts !== "number") return null;
      return { ts: rec.ts, read: rec.read === true, textFr: TEXT_FR, textEn: TEXT_EN };
    } catch (e) { return null; }
  }

  /* Enregistre le message de bienvenue, une seule fois. Retourne true
     si c'est un nouvel envoi, false si déjà envoyé (jamais de doublon). */
  function record(ts) {
    if (get()) return false;
    var ok = storeSet(JSON.stringify({ ts: ts || Date.now(), read: false }));
    if (ok) {
      try {
        document.dispatchEvent(new CustomEvent("xchange:bienvenue", {
          detail: { ts: ts || Date.now() }
        }));
      } catch (e) { /* anciens navigateurs */ }
    }
    return ok;
  }

  function markRead() {
    var raw = storeGet();
    if (!raw) return false;
    try {
      var rec = JSON.parse(raw);
      if (!rec || rec.read === true) return false;
      rec.read = true;
      return storeSet(JSON.stringify(rec));
    } catch (e) { return false; }
  }

  function isRead() {
    var rec = get();
    return rec ? rec.read : false;
  }

  var api = {
    VERSION: VERSION,
    WELCOME_KEY: WELCOME_KEY,
    SYSTEM_HANDLE: SYSTEM_HANDLE,
    TEXT_FR: TEXT_FR,
    TEXT_EN: TEXT_EN,
    get: get,
    record: record,
    markRead: markRead,
    isRead: isRead
  };

  if (typeof window !== "undefined") window.XchanGeBienvenue = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  /* Envoi automatique à l'inscription : l'événement fame-pin:pins-set
     (created=true) marque la fin de la création du compte. */
  if (typeof document !== "undefined") {
    document.addEventListener("fame-pin:pins-set", function (ev) {
      try {
        if (!ev || !ev.detail || ev.detail.created !== true) return;
        record(Date.now());
      } catch (e) { /* jamais de blocage de l'inscription */ }
    });
  }
})();
