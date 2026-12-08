/* ==========================================================================
   XchanGe — Compression automatique avant envoi v1.0.0 (8 déc. 2026, Steve)
   « Auto-réduire le plus possible la taille des fichiers envoyés par les
   utilisateurs avant de les mettre sur XchanGe, ce qui permet d'augmenter
   le volume total, au lieu de mettre et stocker les fichiers originaux. »
   - Images : redimensionnées + recompressées (WebP si le navigateur le
     supporte, sinon JPEG). Post 1600 px max q0.80, photo de profil
     512 px q0.82, couverture 1600 px q0.80.
   - Vidéos : ré-encodées (canvas + MediaRecorder) 1280x720 max,
     2,5 Mb/s vidéo + 128 kb/s audio, WebM VP9/Opus (VP8 en repli).
   - Audios : ré-encodés Opus 96 kb/s (WebM).
   - L'ORIGINAL N'EST JAMAIS STOCKÉ SUR XCHANGe : R2 et le repli local
     ne reçoivent que la version réduite. Seul Google Drive (option,
     xchange-drive.js) garde l'original — et seulement si l'utilisateur
     l'a connecté : la copie Drive se fait depuis le fichier d'origine,
     jamais depuis la version réduite.
   - On ne grossit jamais un fichier : si la version réduite est plus
     lourde que l'original (petite image déjà optimisée), on garde
     l'original. Les petits fichiers déjà optimisés ne sont pas retouchés.
   - Sans les API navigateur nécessaires (vieux navigateur, Node) :
     l'original est renvoyé tel quel avec reason "non-supporte" — la
     publication n'est jamais bloquée par la compression.
   Aucun secret, aucune donnée envoyée : tout se fait sur l'appareil.
   ========================================================================== */
(function () {
  "use strict";

  var VERSION = "1.0.0";
  var PRESETS = {
    post:  { maxPx: 1600, quality: 0.80, skipUnderBytes: 200 * 1024 },
    photo: { maxPx: 512,  quality: 0.82, skipUnderBytes: 150 * 1024 },
    cover: { maxPx: 1600, quality: 0.80, skipUnderBytes: 200 * 1024 },
    story: { maxPx: 1080, quality: 0.80, skipUnderBytes: 200 * 1024 }
  };
  var VIDEO_MAX_W = 1280;
  var VIDEO_MAX_H = 720;
  var VIDEO_BITRATE = 2500000;   /* 2,5 Mb/s : ~19 Mo par minute */
  var VIDEO_AUDIO_BITRATE = 128000;
  var AUDIO_BITRATE = 96000;     /* Opus 96 kb/s : ~0,7 Mo par minute */
  var MAX_VIDEO_BYTES_R2 = 100 * 1024 * 1024;

  var _webpSupported = null; /* Promise<bool> | null */

  function formatBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + " o";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " Ko";
    if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " Mo";
    return (n / (1024 * 1024 * 1024)).toFixed(2) + " Go";
  }
  /* Dimensions cibles : on ne dépasse jamais maxPx sur le plus grand
     côté, proportions gardées, jamais d'agrandissement. */
  function targetDimensions(w, h, maxPx) {
    w = Math.max(1, Number(w) || 1);
    h = Math.max(1, Number(h) || 1);
    var scale = Math.min(1, maxPx / Math.max(w, h));
    return { width: Math.max(1, Math.round(w * scale)),
      height: Math.max(1, Math.round(h * scale)), scale: scale };
  }
  function newName(name, ext) {
    var base = String(name || "media").replace(/\.[A-Za-z0-9]{2,5}$/, "");
    if (!base) base = "media";
    return base + "." + ext;
  }
  function typeOfFile(file) {
    var t = String((file && file.type) || "");
    if (/^image\//.test(t)) return "image";
    if (/^video\//.test(t)) return "video";
    if (/^audio\//.test(t)) return "audio";
    return "other";
  }
  function result(blob, name, type, originalBytes, compressed, reason) {
    var cb = (blob && blob.size != null) ? blob.size : originalBytes;
    var saved = originalBytes > 0 ? Math.round((1 - cb / originalBytes) * 100) : 0;
    return { blob: blob, name: name, type: type,
      mime: (blob && blob.type) || "", originalBytes: originalBytes,
      compressedBytes: cb, savedPct: saved, compressed: !!compressed,
      reason: reason || (compressed ? "ok" : "inchange") };
  }
  function originalResult(file, reason) {
    return result(file, file ? file.name : "media", typeOfFile(file),
      file ? file.size : 0, false, reason || "inchange");
  }

  /* --- Détection des capacités (navigateur seulement). --- */
  function supportsCanvas() {
    try {
      return typeof document !== "undefined" &&
        !!document.createElement("canvas").getContext;
    } catch (e) { return false; }
  }
  function supportsWebP() {
    if (_webpSupported) return _webpSupported;
    if (!supportsCanvas()) {
      _webpSupported = Promise.resolve(false);
      return _webpSupported;
    }
    try {
      var c = document.createElement("canvas");
      _webpSupported = Promise.resolve(
        c.toDataURL("image/webp").indexOf("data:image/webp") === 0);
    } catch (e) {
      _webpSupported = Promise.resolve(false);
    }
    return _webpSupported;
  }
  function pickVideoMime() {
    if (typeof MediaRecorder === "undefined" ||
        !MediaRecorder.isTypeSupported) return "";
    var candidates = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus",
      "video/webm;codecs=vp9", "video/webm"];
    for (var i = 0; i < candidates.length; i++) {
      try { if (MediaRecorder.isTypeSupported(candidates[i])) return candidates[i]; } catch (e) {}
    }
    return "";
  }
  function pickAudioMime() {
    if (typeof MediaRecorder === "undefined" ||
        !MediaRecorder.isTypeSupported) return "";
    var candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"];
    for (var i = 0; i < candidates.length; i++) {
      try { if (MediaRecorder.isTypeSupported(candidates[i])) return candidates[i]; } catch (e) {}
    }
    return "";
  }

  /* --- Images : redimensionnement + WebP/JPEG. --- */
  function loadImage(blob) {
    return new Promise(function (resolve, reject) {
      if (typeof Image === "undefined" || typeof FileReader === "undefined") {
        reject(new Error("non-supporte"));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error("lecture-impossible")); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error("image-invalide")); };
        img.onload = function () { resolve(img); };
        img.src = reader.result;
      };
      reader.readAsDataURL(blob);
    });
  }
  function canvasToBlob(canvas, mime, quality) {
    return new Promise(function (resolve) {
      if (canvas.toBlob) {
        canvas.toBlob(function (b) { resolve(b); }, mime, quality);
        return;
      }
      try {
        var dataUrl = canvas.toDataURL(mime, quality);
        var parts = dataUrl.split(",");
        var bin = typeof atob !== "undefined" ? atob(parts[1]) : "";
        var u8 = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        resolve(new Blob([u8], { type: mime }));
      } catch (e) { resolve(null); }
    });
  }
  function compressImage(blob, presetName) {
    var preset = PRESETS[presetName] || PRESETS.post;
    var originalBytes = blob ? blob.size : 0;
    if (!blob || !/^image\//.test(blob.type || "")) {
      return Promise.resolve(originalResult(blob, "pas-une-image"));
    }
    if (!supportsCanvas()) return Promise.resolve(originalResult(blob, "non-supporte"));
    return supportsWebP().then(function (webp) {
      return loadImage(blob).then(function (img) {
        var dims = targetDimensions(img.width, img.height, preset.maxPx);
        if (dims.scale === 1 && originalBytes <= preset.skipUnderBytes &&
            /^(image\/jpeg|image\/webp)$/.test(blob.type)) {
          return originalResult(blob, "deja-optimise");
        }
        var canvas = document.createElement("canvas");
        canvas.width = dims.width;
        canvas.height = dims.height;
        canvas.getContext("2d").drawImage(img, 0, 0, dims.width, dims.height);
        var mime = webp ? "image/webp" : "image/jpeg";
        var ext = webp ? "webp" : "jpg";
        return canvasToBlob(canvas, mime, preset.quality).then(function (out) {
          if (!out || out.size >= originalBytes) {
            return originalResult(blob, "pas-plus-petit");
          }
          return result(out, newName(blob.name, ext), "image",
            originalBytes, true, "ok");
        });
      });
    }).catch(function () { return originalResult(blob, "non-supporte"); });
  }

  /* --- Vidéos : ré-encodage 720p max, 2,5 Mb/s (canvas + MediaRecorder). --- */
  function supportsVideoRecompress() {
    try {
      return supportsCanvas() && typeof MediaRecorder !== "undefined" &&
        typeof document !== "undefined" &&
        !!document.createElement("canvas").captureStream &&
        typeof URL !== "undefined" && !!URL.createObjectURL;
    } catch (e) { return false; }
  }
  function compressVideo(file) {
    var originalBytes = file ? file.size : 0;
    if (!file || !/^video\//.test(file.type || "")) {
      return Promise.resolve(originalResult(file, "pas-une-video"));
    }
    if (!supportsVideoRecompress()) return Promise.resolve(originalResult(file, "non-supporte"));
    return new Promise(function (resolve) {
      var url = null;
      var settled = false;
      var done = function (r) {
        if (settled) return;
        settled = true;
        if (url) { try { URL.revokeObjectURL(url); } catch (e) {} }
        resolve(r);
      };
      try {
        url = URL.createObjectURL(file);
      } catch (e) { done(originalResult(file, "non-supporte")); return; }
      var video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.preload = "auto";
      video.src = url;
      var guard = setTimeout(function () { done(originalResult(file, "delai-depasse")); }, 600000);
      video.onerror = function () { clearTimeout(guard); done(originalResult(file, "video-invalide")); };
      video.onloadedmetadata = function () {
        var dims = targetDimensions(video.videoWidth, video.videoHeight, VIDEO_MAX_W);
        if (dims.height > VIDEO_MAX_H) {
          dims = targetDimensions(video.videoWidth, video.videoHeight,
            Math.floor(VIDEO_MAX_H * video.videoWidth / Math.max(1, video.videoHeight)));
        }
        var canvas = document.createElement("canvas");
        canvas.width = dims.width;
        canvas.height = dims.height;
        var ctx = canvas.getContext("2d");
        var stream;
        try {
          stream = canvas.captureStream(30);
        } catch (e) { clearTimeout(guard); done(originalResult(file, "non-supporte")); return; }
        var audioCtx = null;
        try {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (AC) {
            audioCtx = new AC();
            var srcNode = audioCtx.createMediaElementSource(video);
            var dest = audioCtx.createMediaStreamDestination();
            srcNode.connect(dest);
            dest.stream.getAudioTracks().forEach(function (tr) { stream.addTrack(tr); });
          }
        } catch (e) { /* vidéo sans piste audio utilisable : on continue muet */ }
        var mime = pickVideoMime();
        var rec;
        try {
          rec = mime
            ? new MediaRecorder(stream, { mimeType: mime,
                videoBitsPerSecond: VIDEO_BITRATE,
                audioBitsPerSecond: VIDEO_AUDIO_BITRATE })
            : new MediaRecorder(stream, { videoBitsPerSecond: VIDEO_BITRATE,
                audioBitsPerSecond: VIDEO_AUDIO_BITRATE });
        } catch (e) { clearTimeout(guard); done(originalResult(file, "non-supporte")); return; }
        var chunks = [];
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onerror = function () { clearTimeout(guard); done(originalResult(file, "enregistrement-impossible")); };
        rec.onstop = function () {
          clearTimeout(guard);
          if (audioCtx) { try { audioCtx.close(); } catch (e) {} }
          var blob = new Blob(chunks, { type: rec.mimeType || "video/webm" });
          if (!blob.size || blob.size >= originalBytes) {
            done(originalResult(file, "pas-plus-petit"));
            return;
          }
          done(result(blob, newName(file.name, "webm"), "video",
            originalBytes, true, "ok"));
        };
        var drawTimer = null;
        var draw = function () {
          try { ctx.drawImage(video, 0, 0, dims.width, dims.height); } catch (e) {}
        };
        if (video.requestVideoFrameCallback) {
          var tick = function () {
            draw();
            if (!video.ended) { try { video.requestVideoFrameCallback(tick); } catch (e) {} }
          };
          try { video.requestVideoFrameCallback(tick); } catch (e) {}
        } else {
          drawTimer = setInterval(function () {
            if (video.ended) { clearInterval(drawTimer); return; }
            draw();
          }, 33);
        }
        video.onended = function () {
          if (drawTimer) clearInterval(drawTimer);
          try { rec.stop(); } catch (e) { done(originalResult(file, "enregistrement-impossible")); }
        };
        try {
          rec.start(500);
          var play = video.play();
          if (play && play.catch) play.catch(function () { done(originalResult(file, "lecture-impossible")); });
        } catch (e) { clearTimeout(guard); done(originalResult(file, "non-supporte")); }
      };
    });
  }

  /* --- Audios : ré-encodage Opus 96 kb/s (Web Audio + MediaRecorder). --- */
  function compressAudio(file) {
    var originalBytes = file ? file.size : 0;
    if (!file || !/^audio\//.test(file.type || "")) {
      return Promise.resolve(originalResult(file, "pas-un-audio"));
    }
    var AC = (typeof window !== "undefined") &&
      (window.AudioContext || window.webkitAudioContext);
    if (!AC || typeof MediaRecorder === "undefined" ||
        typeof file.arrayBuffer !== "function") {
      return Promise.resolve(originalResult(file, "non-supporte"));
    }
    var audioCtx;
    try { audioCtx = new AC(); } catch (e) {
      return Promise.resolve(originalResult(file, "non-supporte"));
    }
    return file.arrayBuffer().then(function (buf) {
      return audioCtx.decodeAudioData(buf);
    }).then(function (audioBuf) {
      return new Promise(function (resolve) {
        var settled = false;
        var done = function (r) {
          if (settled) return;
          settled = true;
          try { audioCtx.close(); } catch (e) {}
          resolve(r);
        };
        var guard = setTimeout(function () { done(originalResult(file, "delai-depasse")); },
          Math.min(600000, audioBuf.duration * 1000 + 15000));
        var src = audioCtx.createBufferSource();
        src.buffer = audioBuf;
        var dest = audioCtx.createMediaStreamDestination();
        src.connect(dest);
        var mime = pickAudioMime();
        var rec;
        try {
          rec = mime
            ? new MediaRecorder(dest.stream, { mimeType: mime, audioBitsPerSecond: AUDIO_BITRATE })
            : new MediaRecorder(dest.stream, { audioBitsPerSecond: AUDIO_BITRATE });
        } catch (e) { clearTimeout(guard); done(originalResult(file, "non-supporte")); return; }
        var chunks = [];
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onerror = function () { clearTimeout(guard); done(originalResult(file, "enregistrement-impossible")); };
        rec.onstop = function () {
          clearTimeout(guard);
          var blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
          if (!blob.size || blob.size >= originalBytes) {
            done(originalResult(file, "pas-plus-petit"));
            return;
          }
          done(result(blob, newName(file.name, "webm"), "audio",
            originalBytes, true, "ok"));
        };
        src.onended = function () { try { rec.stop(); } catch (e) { done(originalResult(file, "enregistrement-impossible")); } };
        try {
          rec.start(500);
          src.start();
        } catch (e) { clearTimeout(guard); done(originalResult(file, "non-supporte")); }
      });
    }).catch(function () {
      try { audioCtx.close(); } catch (e) {}
      return originalResult(file, "non-supporte");
    });
  }

  /* --- Point d'entrée : compresse selon le type, jamais bloquant. --- */
  function compress(file, kind) {
    if (!file) return Promise.resolve(originalResult(file, "fichier-vide"));
    var t = typeOfFile(file);
    if (t === "image") return compressImage(file, kind || "post");
    if (t === "video") return compressVideo(file);
    if (t === "audio") return compressAudio(file);
    return Promise.resolve(originalResult(file, "type-non-pris-en-charge"));
  }

  var api = {
    VERSION: VERSION,
    PRESETS: PRESETS,
    VIDEO_MAX_W: VIDEO_MAX_W,
    VIDEO_MAX_H: VIDEO_MAX_H,
    VIDEO_BITRATE: VIDEO_BITRATE,
    AUDIO_BITRATE: AUDIO_BITRATE,
    MAX_VIDEO_BYTES_R2: MAX_VIDEO_BYTES_R2,
    compress: compress,
    compressImage: compressImage,
    compressVideo: compressVideo,
    compressAudio: compressAudio,
    targetDimensions: targetDimensions,
    formatBytes: formatBytes,
    typeOfFile: typeOfFile,
    newName: newName,
    supportsCanvas: supportsCanvas,
    supportsVideoRecompress: supportsVideoRecompress
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.XchanGeCompression = api;
})();
