// Stailla Car360 — AI object detection (COCO-SSD via TensorFlow.js).
// Detects person / car / motorcycle / bicycle / bus / truck / dog / cat /
// bird etc. on the live camera feed and draws labelled boxes.
// Model loads from CDN on first use (needs internet once; ~5 MB).
// Buildings are NOT a COCO class — walls/buildings show as obstacles via
// ultrasonic distance, not detection. Honest limit, stated in UI.
(function (root) {
  "use strict";
  var model = null, loading = null, running = false, timer = null;
  var LABEL_MY = {
    person: "လူ", car: "ကား", motorcycle: "ဆိုင်ကယ်", bicycle: "စက်ဘီး",
    bus: "ဘတ်စ်ကား", truck: "ကုန်တင်ကား", dog: "ခွေး", cat: "ကြောင်",
    bird: "ငှက်", horse: "မြင်း", cow: "နွား", sheep: "သိုး",
    "traffic light": "မီးပွိုင့်", "stop sign": "ရပ်ဆိုင်း",
    chair: "ထိုင်ခုံ", bench: "ခုံတန်း", backpack: "ကျောပိုးအိတ်",
    umbrella: "ထီး", handbag: "လက်ကိုင်အိတ်", suitcase: "ခရီးဆောင်အိတ်"
  };
  var COLORS = { person: "#ff5252", car: "#2ee6c8", motorcycle: "#ffd740",
                 bicycle: "#ffd740", bus: "#40c4ff", truck: "#40c4ff",
                 dog: "#ffab40", cat: "#ffab40", bird: "#ffab40" };

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function load() {
    if (model) return Promise.resolve(model);
    if (loading) return loading;
    loading = Promise.race([
      loadScript("https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.17.0/dist/tf.min.js")
      .then(function () {
        return loadScript("https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js");
      })
      .then(function () { return root.cocoSsd.load({ base: "lite_mobilenet_v2" }); })
      .then(function (m) { model = m; return m; }),
      new Promise(function (_, rej) {
        setTimeout(function () { rej(new Error("model load timeout")); }, 45000);
      })
    ]);
    return loading;
  }

  // video: live <video>, overlay: canvas sized to stage, onResult(list)
  function start(video, overlay, onResult) {
    running = true;
    var ctx = overlay.getContext("2d");
    function tick() {
      if (!running) return;
      if (!model || !video.videoWidth || video.paused) {
        timer = setTimeout(tick, 300); return;
      }
      model.detect(video, 12, 0.45).then(function (preds) {
        draw(ctx, overlay, video, preds);
        if (onResult) onResult(preds);
        timer = setTimeout(tick, 120);
      }).catch(function () { timer = setTimeout(tick, 600); });
    }
    tick();
  }
  function draw(ctx, overlay, video, preds) {
    var W = overlay.width, H = overlay.height;
    ctx.clearRect(0, 0, W, H);
    // liveVideo uses object-fit: cover — map video coords accordingly.
    var scale = Math.max(W / video.videoWidth, H / video.videoHeight);
    var ox = (W - video.videoWidth * scale) / 2;
    var oy = (H - video.videoHeight * scale) / 2;
    preds.forEach(function (p) {
      var x = ox + p.bbox[0] * scale, y = oy + p.bbox[1] * scale;
      var w = p.bbox[2] * scale, h = p.bbox[3] * scale;
      var col = COLORS[p.class] || "#e8e8e2";
      ctx.strokeStyle = col; ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);
      var label = (LABEL_MY[p.class] || p.class) + " " +
                  Math.round(p.score * 100) + "%";
      ctx.font = "bold 16px system-ui";
      var tw = ctx.measureText(label).width + 12;
      ctx.fillStyle = col;
      ctx.fillRect(x, Math.max(0, y - 24), tw, 24);
      ctx.fillStyle = "#0a0e14"; ctx.textAlign = "left";
      ctx.fillText(label, x + 6, Math.max(17, y - 7));
    });
  }
  function stop(overlay) {
    running = false;
    if (timer) clearTimeout(timer);
    if (overlay) overlay.getContext("2d").clearRect(0, 0, overlay.width, overlay.height);
  }
  root.Car360Detect = { load: load, start: start, stop: stop,
                        labelMy: function (c) { return LABEL_MY[c] || c; } };
})(typeof window !== "undefined" ? window : globalThis);
