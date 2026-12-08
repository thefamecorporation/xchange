/* ==========================================================================
   XchanGe — Édition du profil v1.1.0 (8 déc. 2026)
   Steve peut modifier TOUTES les informations de son profil :
   photo de couverture, photo, nom, identifiant, biographie, ville
   actuelle, date de naissance, numéro de téléphone, site Web et liens
   vers d'autres réseaux sociaux. L'affichage du profil (couverture,
   photo ronde, nom, infos, publications) est dans profils.html +
   xchange-pages.css. Les champs vides restent vides : rien n'est inventé.
   Sauvegarde locale seulement (localStorage, ce navigateur) — comme les
   publications, le backend serveur qui synchronisera les profils est à
   venir (Kit1). L'identifiant est vérifié avec XchanGeHandles.checkHandle
   quand le module est chargé : un identifiant bloqué ou réservé à un
   autre est refusé, avec le message du module. Exception : @SteveFame /
   @StevePronovost, réservés à Steve, acceptés ici car cet éditeur est
   celui de son propre profil (profil local seulement).
   Deux portées : "mine" (carte « Votre profil ») et "creator" (carte
   @SteveFame) — le même formulaire sert aux deux.
   ========================================================================== */
(function () {
  "use strict";

  var KEY = "xchange-my-profile-v1";
  var CREATOR_KEY = "xchange-creator-profile-v1";
  var MAX_PHOTO_BYTES = 2 * 1024 * 1024;
  var MAX_PHOTO_PX = 320;

  var FIELDS = ["name", "handle", "bio", "photo", "cover", "city", "birthdate", "phone", "website"];

  function blankProfile() {
    return { name: "", handle: "", bio: "", photo: "", cover: "", city: "", birthdate: "",
      phone: "", website: "", social: ["", "", ""] };
  }

  function load(key) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      var p = JSON.parse(raw);
      if (!p || typeof p !== "object") return null;
      var out = blankProfile();
      FIELDS.forEach(function (f) { if (typeof p[f] === "string") out[f] = p[f]; });
      if (Array.isArray(p.social)) out.social = [p.social[0] || "", p.social[1] || "", p.social[2] || ""];
      return out;
    } catch (e) { return null; }
  }

  function save(key, profile) {
    try {
      profile.updatedAt = new Date().toISOString();
      localStorage.setItem(key, JSON.stringify(profile));
      return true;
    } catch (e) { return false; }
  }

  function clearStored(key) {
    try { localStorage.removeItem(key); } catch (e) {}
  }

  function normalizeHandle(h) {
    return String(h == null ? "" : h).trim().replace(/^@/, "");
  }

  /* Validation de l'identifiant. `checker` = XchanGeHandles.checkHandle
     quand il est chargé, sinon une validation de base (longueur). */
  function validateHandle(handle, checker) {
    var h = normalizeHandle(handle);
    if (h.length < 3) return { ok: false, code: "too_short",
      message: "Identifiant trop court : choisissez au moins 3 caractères." };
    if (h.length > 30) return { ok: false, code: "too_long",
      message: "Identifiant trop long : 30 caractères maximum." };
    if (/^stevefame$/i.test(h) || /^stevepronovost$/i.test(h)) {
      return { ok: true, code: "reserved_owner",
        message: "Identifiant créateur — réservé à Steve." };
    }
    if (typeof checker === "function") {
      var r = checker(h, { isOwner: false });
      if (r && r.status === "ok") return { ok: true, code: r.code || "ok", message: r.message || "" };
      return { ok: false, code: (r && r.code) || "blocked",
        message: (r && r.message) || "Cet identifiant ne peut pas être utilisé." };
    }
    return { ok: true, code: "ok_unchecked", message: "" };
  }

  function validUrl(v) {
    if (!v) return true;
    try { var u = new URL(v); return u.protocol === "http:" || u.protocol === "https:"; }
    catch (e) { return false; }
  }

  function validPhone(v) {
    if (!v) return true;
    return /^[+()\-.\s\d]{7,25}$/.test(v.trim());
  }

  /* Valide tout le formulaire. Retourne { ok, errors: { champ: message } }. */
  function validateProfile(p, checker) {
    var errors = {};
    var hv = validateHandle(p.handle, checker);
    if (!hv.ok) errors.handle = hv.message;
    if (p.name && p.name.length > 60) errors.name = "Nom trop long : 60 caractères maximum.";
    if (p.bio && p.bio.length > 280) errors.bio = "Biographie trop longue : 280 caractères maximum.";
    if (p.city && p.city.length > 60) errors.city = "Ville trop longue : 60 caractères maximum.";
    if (p.birthdate && !/^\d{4}-\d{2}-\d{2}$/.test(p.birthdate)) errors.birthdate = "Date de naissance invalide.";
    if (!validPhone(p.phone)) errors.phone = "Numéro de téléphone invalide.";
    if (!validUrl(p.website)) errors.website = "Site Web invalide : commencez par https://.";
    (p.social || []).forEach(function (s, i) {
      if (s && !validUrl(s)) errors["social" + i] = "Lien invalide : commencez par https://.";
    });
    if (p.photo && p.photo.length > 400000) errors.photo = "Photo trop lourde : choisissez une image plus petite.";
    if (p.cover && p.cover.length > 400000) errors.cover = "Photo de couverture trop lourde : choisissez une image plus petite.";
    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  /* Photo : fichier -> data URL JPEG (avatar 320 px max, couverture 1280 px max). */
  function fileToPhoto(file, done, maxPx) {
    if (!file) { done(null, null); return; }
    if (file.size > MAX_PHOTO_BYTES) { done(null, "Fichier trop lourd : 2 Mo maximum."); return; }
    if (!/^image\//.test(file.type || "")) { done(null, "Choisissez un fichier image."); return; }
    var limit = maxPx || MAX_PHOTO_PX;
    var reader = new FileReader();
    reader.onerror = function () { done(null, "Impossible de lire cette image."); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { done(null, "Impossible de lire cette image."); };
      img.onload = function () {
        try {
          var scale = Math.min(1, limit / Math.max(img.width, img.height));
          var c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.width * scale));
          c.height = Math.max(1, Math.round(img.height * scale));
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          done(c.toDataURL("image/jpeg", 0.85), null);
        } catch (e) { done(reader.result, null); }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function esc(s) { return String(s == null ? "" : s); }

  function lang() {
    return (typeof document !== "undefined" && document.documentElement.lang === "en") ? "en" : "fr";
  }
  function t(fr, en) { return lang() === "en" ? en : fr; }

  /* Remplit la carte « Votre profil » avec le profil enregistré. */
  function renderMyProfile(p) {
    var card = document.getElementById("my-profile-card");
    if (!card) return;
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v || ""; };
    /* Le nom est dans un h3 avec data-fr : on retire ces attributs une
       fois le nom affiché, sinon la bascule FR/EN l'écraserait. */
    var nameEl = document.getElementById("my-profile-name");
    if (nameEl) {
      nameEl.textContent = p.name || t("Votre profil", "Your profile");
      nameEl.removeAttribute("data-fr");
      nameEl.removeAttribute("data-en");
    }
    set("my-profile-handle", p.handle ? "@" + p.handle : "");
    set("my-profile-bio", p.bio);
    set("my-profile-city", p.city);
    set("my-profile-birthdate", p.birthdate);
    set("my-profile-phone", p.phone);
    var cover = document.getElementById("my-profile-cover");
    if (cover) { cover.src = p.cover || ""; cover.hidden = !p.cover; }
    var site = document.getElementById("my-profile-website");
    if (site) { site.textContent = p.website || ""; site.href = p.website || ""; }
    var social = document.getElementById("my-profile-social");
    if (social) {
      social.innerHTML = "";
      (p.social || []).filter(Boolean).forEach(function (url) {
        var a = document.createElement("a");
        a.href = url; a.textContent = url; a.rel = "noopener";
        social.appendChild(a);
        social.appendChild(document.createTextNode(" "));
      });
    }
    var photo = document.getElementById("my-profile-photo");
    if (photo) { photo.src = p.photo || ""; photo.hidden = !p.photo; }
    var empty = document.getElementById("my-profile-empty");
    if (empty) empty.hidden = true;
    var filled = document.getElementById("my-profile-filled");
    if (filled) filled.hidden = false;
  }

  /* Applique les modifications de Steve à sa carte créateur (ce navigateur). */
  function renderCreatorOverrides(p) {
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v || ""; };
    set("creator-name", p.name || "Steve Fame");
    set("creator-bio", p.bio);
    var photo = document.getElementById("creator-photo-img");
    if (photo && p.photo) photo.src = p.photo;
    var site = document.getElementById("creator-website");
    if (site) { site.textContent = p.website || ""; site.href = p.website || ""; if (!p.website) site.removeAttribute("href"); }
    var social = document.getElementById("creator-social");
    if (social) {
      social.innerHTML = "";
      (p.social || []).filter(Boolean).forEach(function (url) {
        var a = document.createElement("a");
        a.href = url; a.textContent = url; a.rel = "noopener";
        social.appendChild(a);
        social.appendChild(document.createTextNode(" "));
      });
    }
    var city = document.getElementById("creator-city");
    if (city) city.textContent = p.city || "";
    var phone = document.getElementById("creator-phone");
    if (phone) phone.textContent = p.phone || "";
    var cover = document.getElementById("creator-cover");
    if (cover) { cover.src = p.cover || ""; cover.hidden = !p.cover; }
  }

  /* « Mes publications » : les posts locaux de ce navigateur, sur le profil. */
  function renderMyPosts() {
    var list = document.getElementById("my-profile-posts-list");
    if (!list) return;
    var empty = document.getElementById("my-profile-posts-empty");
    var posts = [];
    try { posts = JSON.parse(localStorage.getItem("xchange-local-posts-v1") || "[]"); } catch (e) { posts = []; }
    if (!Array.isArray(posts)) posts = [];
    list.innerHTML = "";
    if (empty) empty.hidden = posts.length > 0;
    posts.slice(0, 20).forEach(function (p) {
      var art = document.createElement("article");
      art.className = "profile-post-item";
      var txt = document.createElement("p");
      txt.className = "profile-post-text";
      txt.textContent = p.text || "";
      art.appendChild(txt);
      if (Array.isArray(p.media) && p.media.length && p.media[0].src) {
        var thumb = document.createElement(p.media[0].type === "video" ? "video" : "img");
        thumb.className = "profile-post-thumb";
        thumb.src = p.media[0].src;
        if (p.media[0].type === "video") { thumb.muted = true; thumb.preload = "metadata"; }
        art.appendChild(thumb);
      }
      var when = document.createElement("time");
      when.textContent = p.date || "";
      art.appendChild(when);
      list.appendChild(art);
    });
  }

  function fillForm(form, p) {
    var set = function (name, v) { var el = form.querySelector('[name="' + name + '"]'); if (el) el.value = v || ""; };
    set("name", p.name); set("handle", p.handle); set("bio", p.bio);
    set("photoUrl", p.photo && p.photo.indexOf("data:") !== 0 ? p.photo : "");
    set("coverUrl", p.cover && p.cover.indexOf("data:") !== 0 ? p.cover : "");
    set("city", p.city); set("birthdate", p.birthdate); set("phone", p.phone);
    set("website", p.website);
    ["social0", "social1", "social2"].forEach(function (n, i) { set(n, (p.social || [])[i]); });
    var preview = form.querySelector("[data-photo-preview]");
    if (preview) { preview.src = p.photo || ""; preview.hidden = !p.photo; }
    var coverPreview = form.querySelector("[data-cover-preview]");
    if (coverPreview) { coverPreview.src = p.cover || ""; coverPreview.hidden = !p.cover; }
  }

  function readForm(form) {
    var val = function (name) { var el = form.querySelector('[name="' + name + '"]'); return el ? el.value.trim() : ""; };
    var p = blankProfile();
    p.name = val("name"); p.handle = normalizeHandle(val("handle")); p.bio = val("bio");
    p.photo = val("photoUrl"); p.cover = val("coverUrl");
    p.city = val("city"); p.birthdate = val("birthdate");
    p.phone = val("phone"); p.website = val("website");
    p.social = [val("social0"), val("social1"), val("social2")];
    return p;
  }

  function init() {
    if (typeof document === "undefined") return;
    var form = document.getElementById("profile-edit-form");
    if (!form) return; /* pas sur profils.html : rien à faire */
    var status = document.getElementById("profile-edit-status");
    var scope = "mine";
    var say = function (msg, isError) {
      if (!status) return;
      status.textContent = msg;
      status.classList.toggle("profile-edit-error", !!isError);
      status.hidden = !msg;
    };

    var mine = load(KEY);
    if (mine) renderMyProfile(mine);
    var creator = load(CREATOR_KEY);
    if (creator) renderCreatorOverrides(creator);
    renderMyPosts();

    var openBtn = document.getElementById("edit-my-profile-btn");
    var creatorBtn = document.getElementById("edit-creator-profile-btn");
    var cancelBtn = document.getElementById("profile-edit-cancel");
    var clearBtn = document.getElementById("profile-edit-clear");
    var fileInput = form.querySelector('[name="photoFile"]');
    var coverInput = form.querySelector('[name="coverFile"]');
    var preview = form.querySelector("[data-photo-preview]");
    var coverPreview = form.querySelector("[data-cover-preview]");

    function openEditor(which) {
      scope = which;
      var title = document.getElementById("profile-edit-title");
      if (title) title.textContent = which === "creator"
        ? t("Modifier le profil de Steve Fame", "Edit Steve Fame's profile")
        : t("Modifier mon profil", "Edit my profile");
      if (which === "creator") {
        var base = load(CREATOR_KEY) || { name: "Steve Fame", handle: "SteveFame", bio: "", photo: "", cover: "", city: "", birthdate: "", phone: "", website: "", social: ["", "", ""] };
        fillForm(form, base);
      } else {
        fillForm(form, load(KEY) || blankProfile());
      }
      form.hidden = false;
      form.scrollIntoView({ behavior: "smooth", block: "start" });
      var first = form.querySelector('[name="name"]');
      if (first) first.focus();
    }
    if (openBtn) openBtn.addEventListener("click", function () { openEditor("mine"); });
    if (creatorBtn) creatorBtn.addEventListener("click", function () { openEditor("creator"); });
    if (cancelBtn) cancelBtn.addEventListener("click", function () { form.hidden = true; say(""); });
    if (clearBtn) clearBtn.addEventListener("click", function () {
      clearStored(scope === "creator" ? CREATOR_KEY : KEY);
      fillForm(form, blankProfile());
      say(t("Profil effacé dans ce navigateur.", "Profile cleared in this browser."));
      if (scope === "mine") { var e = document.getElementById("my-profile-empty"); if (e) e.hidden = false; var f = document.getElementById("my-profile-filled"); if (f) f.hidden = true; }
    });
    if (fileInput) fileInput.addEventListener("change", function () {
      var file = fileInput.files && fileInput.files[0];
      fileToPhoto(file, function (dataUrl, err) {
        if (err) { say(err, true); return; }
        if (preview) { preview.src = dataUrl || ""; preview.hidden = !dataUrl; }
        var urlInput = form.querySelector('[name="photoUrl"]');
        if (urlInput && dataUrl) urlInput.value = "";
        form.dataset.photoData = dataUrl || "";
        say("");
      });
    });
    if (coverInput) coverInput.addEventListener("change", function () {
      var file = coverInput.files && coverInput.files[0];
      fileToPhoto(file, function (dataUrl, err) {
        if (err) { say(err, true); return; }
        if (coverPreview) { coverPreview.src = dataUrl || ""; coverPreview.hidden = !dataUrl; }
        var urlInput = form.querySelector('[name="coverUrl"]');
        if (urlInput && dataUrl) urlInput.value = "";
        form.dataset.coverData = dataUrl || "";
        say("");
      }, 1280);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var p = readForm(form);
      if (form.dataset.photoData) p.photo = form.dataset.photoData;
      if (form.dataset.coverData) p.cover = form.dataset.coverData;
      var checker = (typeof window !== "undefined" && window.XchanGeHandles) ? window.XchanGeHandles.checkHandle : null;
      var v = validateProfile(p, checker);
      if (!v.ok) {
        var first = Object.keys(v.errors)[0];
        say(v.errors[first], true);
        var bad = form.querySelector('[name="' + first.replace(/^social/, "social") + '"]');
        if (bad) bad.focus();
        return;
      }
      var key = scope === "creator" ? CREATOR_KEY : KEY;
      if (!save(key, p)) { say(t("Impossible d'enregistrer : stockage indisponible.", "Could not save: storage unavailable."), true); return; }
      form.dataset.photoData = "";
      form.dataset.coverData = "";
      if (scope === "creator") renderCreatorOverrides(p); else renderMyProfile(p);
      renderMyPosts();
      form.hidden = true;
      say(t("Profil enregistré dans ce navigateur.", "Profile saved in this browser."));
    });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { blankProfile: blankProfile, validateHandle: validateHandle,
      validateProfile: validateProfile, validUrl: validUrl, validPhone: validPhone,
      normalizeHandle: normalizeHandle };
  }
  if (typeof window !== "undefined") window.XchanGeProfileEdit = { validateProfile: validateProfile };
})();
