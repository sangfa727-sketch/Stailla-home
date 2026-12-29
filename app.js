// Stailla Car360 simulator — Slice 1.
// Draws a simulated bird view + 4 camera views on canvas.
// No real camera yet: ground/obstacles are drawn, distances simulated.
(function () {
  "use strict";
  var L = window.Car360Logic;
  var canvas = document.getElementById("view");
  var ctx = canvas.getContext("2d");
  var state = { view: "bird", manual: null, gear: "D", steer: 0, playing: false, phase: 0,
                slot: "front", deviceId: null };
  var Cam = window.Car360Camera;
  var Stitch = window.Car360Stitch;
  state.stitch = false;
  state.calibrating = null; // slot name while collecting 4 points
  state.calibPoints = [];
  var calib = {};
  try { calib = JSON.parse(localStorage.getItem("car360-calib") || "{}"); } catch (e) { calib = {}; }
  var Render = window.Car360Render;
  state.car = { type: "suv", color: "#8a929c", plate: "" };
  try { Object.assign(state.car, JSON.parse(localStorage.getItem("car360-car") || "{}")); } catch (e) {}
  state.carImage = null;
  var savedImg = localStorage.getItem("car360-car-image");
  if (savedImg) { state.carImage = new Image(); state.carImage.src = savedImg; }

  var ZONE_LABEL = { frontLeft: "ရှေ့-ဘယ်", front: "ရှေ့", frontRight: "ရှေ့-ညာ",
    right: "ညာ", rearRight: "နောက်-ညာ", rear: "နောက်", rearLeft: "နောက်-ဘယ်", left: "ဘယ်" };

  var Sensors = window.Car360Sensors;
  var smoother = Sensors.createSmoother();
  state.sensorDistances = null;
  state.sensorAt = 0;
  state.beepOn = true;
  state.yaw = -0.65; state.pitch = 0.45;

  function distances() {
    var d = {};
    L.ZONES.forEach(function (z) { d[z] = L.simulatedDistance(z, state.phase); });
    // Fresh sensor data (<1.5s old) overrides simulation zone by zone.
    if (state.sensorDistances && Date.now() - state.sensorAt < 1500) {
      L.ZONES.forEach(function (z) {
        if (z in state.sensorDistances) d[z] = state.sensorDistances[z];
      });
    }
    return d;
  }

  function onSensorLine(line) {
    var sample = Sensors.parseLine(line);
    if (!sample) return;
    state.sensorDistances = smoother.push(sample);
    state.sensorAt = Date.now();
    render();
  }

  function drawCar(cx, cy, w, h) {
    Render.drawCarTop(ctx, cx, cy, w, h, {
      type: state.car.type, color: state.car.color,
      plate: state.car.plate, image: state.carImage
    });
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function ground() {
    Render.drawGround(ctx, canvas.width, canvas.height, state.phase);
  }

  function zoneArcs(cx, cy, d) {
    var angles = { front: -90, frontRight: -45, right: 0, rearRight: 45,
                   rear: 90, rearLeft: 135, left: 180, frontLeft: -135 };
    var cols = ["rgba(45,212,191,.20)", "rgba(245,181,68,.45)", "rgba(240,127,79,.55)", "rgba(240,86,79,.65)"];
    L.ZONES.forEach(function (z) {
      var lv = L.warningLevel(d[z]);
      var a = angles[z] * Math.PI / 180;
      if (d[z] === null || d[z] === undefined) return;
      var r = 105 + Math.min(d[z], 3.5) * 42;
      ctx.strokeStyle = cols[lv]; ctx.lineWidth = 20;
      ctx.beginPath(); ctx.arc(cx, cy, r, a - 0.32, a + 0.32); ctx.stroke();
      ctx.fillStyle = "#e8edf5"; ctx.font = "bold 15px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(d[z].toFixed(1) + "m", cx + Math.cos(a) * (r + 26), cy + Math.sin(a) * (r + 26) + 5);
    });
  }

  function trajectory(cx, cy, dir) {
    ctx.strokeStyle = "rgba(45,212,191,.9)"; ctx.lineWidth = 4;
    ctx.setLineDash([12, 9]);
    [-52, 52].forEach(function (dx) {
      ctx.beginPath();
      for (var i = 0; i <= 20; i++) {
        var ahead = i * 0.35; // metres
        var off = L.pathOffset(state.steer, ahead) * 46;
        var x = cx + dx + off, y = cy + dir * (95 + ahead * 34);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
    ctx.setLineDash([]);
  }

  function drawBird(d) {
    ground();
    var cx = canvas.width / 2, cy = canvas.height / 2;
    zoneArcs(cx, cy, d);
    trajectory(cx, cy, state.gear === "R" ? 1 : -1);
    drawCar(cx, cy, 128, 250);
    label("အပေါ်စီး 360° BIRD VIEW");
  }

  function drawStitched(d) {
    ctx.fillStyle = "#10161f"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    var any = false;
    L.SLOTS.forEach(function (slot) {
      var video = document.getElementById("thumb-" + slot);
      if (!Cam.streamFor(slot) || !video.videoWidth) return;
      any = true;
      var srcFrac = calib[slot] || Stitch.defaultSrc();
      var src = srcFrac.map(function (p) {
        return Stitch.undistort(p.x * video.videoWidth, p.y * video.videoHeight,
                                video.videoWidth, video.videoHeight);
      });
      var dst = Stitch.defaultDst(slot);
      var H = Stitch.homography(src, dst);
      if (H) Stitch.drawWarpedFeathered(ctx, video, video.videoWidth, video.videoHeight, H, dst);
    });
    if (!any) {
      ctx.fillStyle = "#93a1b8"; ctx.font = "bold 20px system-ui"; ctx.textAlign = "center";
      ctx.fillText("Camera အရင် စတင်ပါ — stitch လုပ်စရာ feed မရှိသေးဘူး",
                   canvas.width / 2, canvas.height / 2);
    }
    var cx = canvas.width / 2, cy = canvas.height / 2;
    zoneArcs(cx, cy, d);
    drawCar(cx, cy, 128, 250);
    label("STITCHED 360° BIRD VIEW");
  }

  function drawCamera(view, d) {
    var zone = view === "front" ? "front" : view === "rear" ? "rear" : view;
    var dist = d[zone];
    Render.drawScene(ctx, canvas.width, canvas.height, view, dist, state.phase);
    if (dist !== null && dist !== undefined) {
      ctx.fillStyle = "rgba(10,14,20,.72)";
      roundRect(canvas.width / 2 - 110, canvas.height * 0.60, 220, 36, 10); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "bold 19px system-ui"; ctx.textAlign = "center";
      ctx.fillText("အတားအဆီး " + dist.toFixed(1) + " m", canvas.width / 2, canvas.height * 0.60 + 24);
    }
    // parking guide lines, bending with steering
    var bend = L.pathOffset(state.steer, 3) * 60;
    ctx.strokeStyle = dist !== null && L.warningLevel(dist) >= 2 ? "#f0564f" : "#2dd4bf";
    ctx.lineWidth = 5;
    [-1, 1].forEach(function (side) {
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2 + side * 70 + bend * 0.3, canvas.height * 0.55);
      ctx.quadraticCurveTo(canvas.width / 2 + side * 130 + bend * 0.7, canvas.height * 0.78,
                           canvas.width / 2 + side * 200 + bend, canvas.height);
      ctx.stroke();
    });
    var names = { front: "ရှေ့ CAMERA", rear: "နောက် CAMERA", left: "ဘယ် CAMERA", right: "ညာ CAMERA" };
    label(names[view]);
  }

  function label(txt) {
    ctx.fillStyle = "rgba(10,14,20,.78)";
    roundRect(16, 16, ctx.measureText(txt).width + 190, 38, 10); ctx.fill();
    ctx.fillStyle = "#2dd4bf"; ctx.font = "bold 17px system-ui"; ctx.textAlign = "left";
    ctx.fillText(txt, 30, 41);
  }


  // Stitched bird-view image used as the 3D ground texture: the real
  // surroundings come from the cameras, exactly like OEM 3D surround view.
  var texCanvas = document.createElement("canvas");
  texCanvas.width = 880; texCanvas.height = 620;
  function groundTexture() {
    var tctx = texCanvas.getContext("2d");
    tctx.fillStyle = "#2c3036"; tctx.fillRect(0, 0, 880, 620);
    var any = false;
    L.SLOTS.forEach(function (slot) {
      var video = document.getElementById("thumb-" + slot);
      if (!Cam.streamFor(slot) || !video.videoWidth) return;
      any = true;
      var srcFrac = calib[slot] || Stitch.defaultSrc();
      var src = srcFrac.map(function (p) {
        return Stitch.undistort(p.x * video.videoWidth, p.y * video.videoHeight,
                                video.videoWidth, video.videoHeight);
      });
      var dst = Stitch.defaultDst(slot);
      var H = Stitch.homography(src, dst);
      if (H) Stitch.drawWarpedFeathered(tctx, video, video.videoWidth, video.videoHeight, H, dst);
    });
    if (!any && new URLSearchParams(location.search).get("demo3d")) {
      // Synthetic top-down road texture, only to preview the OEM-style
      // camera-textured ground before real cameras are connected.
      tctx.fillStyle = "#3a3e45"; tctx.fillRect(0, 0, 880, 620);
      tctx.fillStyle = "#4c5a42"; tctx.fillRect(0, 0, 120, 620); tctx.fillRect(760, 0, 120, 620);
      for (var i = 0; i < 900; i++) {
        tctx.fillStyle = i % 2 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.12)";
        tctx.fillRect((i * 173) % 880, (i * 311) % 620, 3, 3);
      }
      tctx.fillStyle = "#e8e8e2";
      tctx.fillRect(150, 0, 7, 620); tctx.fillRect(723, 0, 7, 620);
      for (var y = 10; y < 620; y += 70) tctx.fillRect(436, y, 8, 38);
      tctx.strokeStyle = "#f2c14e"; tctx.lineWidth = 6;
      tctx.strokeRect(300, 150, 280, 320);
      return texCanvas;
    }
    return any ? texCanvas : null;
  }


  function anyCameraLive() {
    return L.SLOTS.some(function (s) { return !!Cam.streamFor(s); });
  }

  // OEM-style split: bird view left, selected/rear camera right.
  function drawSplit(d) {
    var W = canvas.width, H = canvas.height, half = W / 2;
    ctx.fillStyle = "#10161f"; ctx.fillRect(0, 0, W, H);
    // left: bird (stitched camera texture, or simulator ground)
    var tex = groundTexture();
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, half, H); ctx.clip();
    if (tex) ctx.drawImage(tex, 0, 0, half, H);
    else { ctx.translate(-half / 2, 0); drawBird(d); }
    ctx.restore();
    if (tex) { drawCar(half / 2, H / 2, 64, 125); }
    // right: camera
    var slot = state.gear === "R" ? "rear"
      : L.isSlot(state.manual) ? state.manual : "front";
    var video = document.getElementById("thumb-" + slot);
    ctx.save();
    ctx.beginPath(); ctx.rect(half, 0, half, H); ctx.clip();
    if (Cam.streamFor(slot) && video.videoWidth) {
      var scale = Math.max(half / video.videoWidth, H / video.videoHeight);
      var dw = video.videoWidth * scale, dh = video.videoHeight * scale;
      ctx.drawImage(video, half + (half - dw) / 2, (H - dh) / 2, dw, dh);
    } else {
      ctx.translate(half / 2, 0);
      Render.drawScene(ctx, W, H, slot, d[slot], state.phase);
    }
    ctx.restore();
    // divider + labels + rear distance
    ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(half - 1, 0, 2, H);
    label(tex ? "BIRD VIEW — camera အစစ်" : "BIRD VIEW — simulator");
    var dist = d[slot];
    ctx.fillStyle = "rgba(10,14,20,.72)";
    ctx.fillRect(half + 14, 14, 230, 34);
    ctx.fillStyle = "#2ee6c8"; ctx.font = "bold 17px system-ui"; ctx.textAlign = "left";
    ctx.fillText(ZONE_LABEL[slot] + " camera" +
      (dist === null || dist === undefined ? "" : " · " + dist.toFixed(1) + " m"),
      half + 26, 37);
  }

  function render() {
    var d = distances();
    state.view = state.gear === "R" ? "split"
      : (state.manual === "3d" || state.manual === "split")
        ? state.manual : L.activeView(state.gear, state.manual);
    if (state.view === "3d") {
      var tex = groundTexture();
      Render.draw3D(ctx, canvas.width, canvas.height, {
        type: state.car.type, color: state.car.color,
        yaw: state.yaw, pitch: state.pitch,
        distances: d, warningLevel: L.warningLevel,
        groundTexture: tex
      });
      label(tex ? "3D — camera ပတ်ဝန်းကျင် အစစ် · ဆွဲလှည့်ပါ"
                : "3D — camera မရှိသေး · ကား model သက်သက်");
    }
    else if (state.view === "split") drawSplit(d);
    else if (state.view === "bird" && (state.stitch || anyCameraLive())) drawStitched(d);
    else if (state.view === "bird") drawBird(d);
    else drawCamera(state.view, d);
    // Live camera overlay: real feed replaces the simulated camera view.
    var live = document.getElementById("liveVideo");
    var liveLabel = document.getElementById("liveLabel");
    var stream = L.isSlot(state.view) ? Cam.streamFor(state.view) : null;
    if (stream) {
      if (live.srcObject !== stream) live.srcObject = stream;
      live.classList.remove("hidden");
      liveLabel.textContent = "● LIVE " + ZONE_LABEL[state.view] + " CAMERA";
      liveLabel.classList.remove("hidden");
    } else {
      live.classList.add("hidden");
      liveLabel.classList.add("hidden");
    }
    document.querySelectorAll("#viewBtns button").forEach(function (b) {
      b.classList.toggle("active", b.dataset.view === state.view);
    });
    var ul = document.getElementById("zones");
    ul.innerHTML = L.ZONES.map(function (z) {
      return '<li class="lv' + L.warningLevel(d[z]) + '"><span>' + ZONE_LABEL[z] +
             "</span><b>" + (d[z] === null ? "—" : d[z].toFixed(1) + " m") + "</b></li>";
    }).join("");
    var near = L.nearestZone(d);
    var bar = document.getElementById("warnBar");
    if (near && L.warningLevel(near.distance) >= 3) {
      bar.textContent = "⚠ " + ZONE_LABEL[near.zone] + " အတားအဆီး " +
                        near.distance.toFixed(1) + " m — ရပ်ပါ";
      bar.classList.remove("hidden");
    } else bar.classList.add("hidden");
    scheduleBeep(near ? near.distance : null);
  }

  var audioCtx = null, beepTimer = null, lastBeepAt = 0;
  function scheduleBeep(nearest) {
    var interval = state.beepOn ? Sensors.beepIntervalMs(nearest) : 0;
    if (!interval) return;
    var now = Date.now();
    if (now - lastBeepAt < interval) return;
    lastBeepAt = now;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.frequency.value = nearest <= 0.3 ? 1400 : 1000;
      gain.gain.value = 0.08;
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(); osc.stop(audioCtx.currentTime + 0.09);
    } catch (e) { /* audio needs a user gesture first */ }
  }

  document.querySelectorAll("#viewBtns button").forEach(function (b) {
    b.addEventListener("click", function () { state.manual = b.dataset.view; render(); });
  });
  document.querySelectorAll("#gearBtns button").forEach(function (b) {
    b.addEventListener("click", function () {
      state.gear = b.dataset.gear;
      document.querySelectorAll("#gearBtns button").forEach(function (x) {
        x.classList.toggle("active", x === b);
      });
      render();
    });
  });
  document.getElementById("steer").addEventListener("input", function (e) {
    state.steer = Number(e.target.value);
    document.getElementById("steerVal").textContent = state.steer + "°";
    render();
  });
  var timer = null;
  document.getElementById("playBtn").addEventListener("click", function () {
    state.playing = !state.playing;
    this.textContent = state.playing ? "⏸ ရပ်ရန်" : "▶ Scenario စတင်";
    if (state.playing) timer = setInterval(function () { state.phase += 0.12; render(); }, 90);
    else clearInterval(timer);
  });

  // ---- Slice 2: real camera controls ----
  var camStatus = document.getElementById("camStatus");
  function setStatus(msg) { camStatus.textContent = msg; }

  function refreshDevices() {
    Cam.listDevices().then(function (devs) {
      var box = document.getElementById("deviceBtns");
      box.innerHTML = "";
      if (!devs.length) { setStatus("Camera မတွေ့သေးဘူး — စတင်ခလုတ် နှိပ်ပြီး permission ပေးပါ။"); return; }
      devs.forEach(function (dev, i) {
        var b = document.createElement("button");
        b.textContent = dev.label || ("Camera " + (i + 1));
        if (state.deviceId === dev.deviceId) b.classList.add("active");
        b.addEventListener("click", function () {
          state.deviceId = dev.deviceId; refreshDevices();
        });
        box.appendChild(b);
      });
    });
  }

  document.querySelectorAll("#slotBtns button").forEach(function (b) {
    b.addEventListener("click", function () {
      state.slot = b.dataset.slot;
      document.querySelectorAll("#slotBtns button").forEach(function (x) {
        x.classList.toggle("active", x === b);
      });
    });
  });

  document.getElementById("camStart").addEventListener("click", function () {
    if (!Cam.supported()) { setStatus("ဒီ browser/head unit က camera access မပေးဘူး (HTTPS လိုတယ်)။"); return; }
    setStatus("Camera ဖွင့်နေတယ်…");
    Cam.start(state.slot, state.deviceId).then(function (stream) {
      var thumb = document.getElementById("thumb-" + state.slot);
      thumb.srcObject = stream;
      setStatus(ZONE_LABEL[state.slot] + " camera live ဖြစ်ပြီ။ View ခလုတ်နဲ့ ကြည့်ပါ။");
      var badge = document.querySelector(".badge-sim");
      if (badge) badge.textContent = "● LIVE CAMERA ချိတ်ထားတယ်";
      var fishRange = document.getElementById("fishRange");
  var savedK = parseFloat(localStorage.getItem("car360-fisheye") || "0");
  fishRange.value = Math.round(savedK * 100);
  document.getElementById("fishVal").textContent = savedK.toFixed(2);
  Stitch.setFisheye(savedK);
  fishRange.addEventListener("input", function () {
    var k = fishRange.value / 100;
    Stitch.setFisheye(k);
    document.getElementById("fishVal").textContent = k.toFixed(2);
    localStorage.setItem("car360-fisheye", String(k));
    render();
  });

  // ---- AI object detection toggle ----
  var detectOn = false;
  document.getElementById("detectBtn").addEventListener("click", function () {
    var btn = this, overlay = document.getElementById("detectOverlay");
    var live = document.getElementById("liveVideo");
    if (detectOn) {
      detectOn = false;
      Car360Detect.stop(overlay);
      overlay.classList.add("hidden");
      btn.textContent = "🤖 AI ခွဲခြား: ပိတ်";
      return;
    }
    btn.textContent = "🤖 Model တင်နေတယ်…";
    Car360Detect.load().then(function () {
      detectOn = true;
      overlay.classList.remove("hidden");
      btn.textContent = "🤖 AI ခွဲခြား: ဖွင့်";
      setStatus("AI ခွဲခြားမှု ဖွင့်ပြီ — လူ/ကား/ဆိုင်ကယ်/တိရစ္ဆာန် ခွဲပြမယ်။ အဆောက်အအုံကတော့ model မှာ မပါဘူး။");
      Car360Detect.start(live, overlay, null);
    }).catch(function () {
      btn.textContent = "🤖 AI ခွဲခြား: ပိတ်";
      setStatus("AI model တင်လို့ မရဘူး — internet လိုတယ် (ပထမအကြိမ် ~5MB)။");
    });
  });

  // ---- frozen-frame watchdog ----
  var wdLastTime = -1, wdStuck = 0;
  setInterval(function () {
    var live = document.getElementById("liveVideo");
    var warn = document.getElementById("warnBar");
    if (!live.srcObject || live.classList.contains("hidden")) {
      wdStuck = 0; return;
    }
    if (live.currentTime === wdLastTime) wdStuck++;
    else { wdStuck = 0; wdLastTime = live.currentTime; }
    if (wdStuck >= 2) {
      warn.textContent = "⚠ Camera ပုံရပ်နေတယ် — feed ရပ်သွားနိုင်တယ်၊ မယုံကြည်ပါနဲ့";
      warn.classList.remove("hidden");
    }
  }, 1000);

  refreshDevices(); render();
    }).catch(function (err) {
      setStatus("Camera ဖွင့်မရဘူး: " + err.name + " — permission / USB ချိတ်ဆက်မှု စစ်ပါ။");
    });
  });

  document.getElementById("camStop").addEventListener("click", function () {
    Cam.stop(state.slot);
    document.getElementById("thumb-" + state.slot).srcObject = null;
    setStatus(ZONE_LABEL[state.slot] + " camera ရပ်လိုက်ပြီ။");
    render();
  });

  document.getElementById("recBtn").addEventListener("click", function () {
    if (Cam.isRecording(state.slot)) {
      Cam.stopRecording(state.slot);
      this.textContent = "● Record";
      setStatus("Recording သိမ်းပြီး download ကျလာမယ်။");
    } else if (Cam.startRecording(state.slot)) {
      this.textContent = "■ Record ရပ်";
      setStatus(ZONE_LABEL[state.slot] + " recording စပြီ…");
    } else setStatus("အရင် camera စတင်ပါ။");
  });

  document.getElementById("snapBtn").addEventListener("click", function () {
    var thumb = document.getElementById("thumb-" + state.slot);
    if (Cam.snapshot(state.slot, thumb)) setStatus("Snapshot download ကျလာမယ်။");
    else setStatus("အရင် camera စတင်ပါ။");
  });

  // ---- Slice 3: calibration + stitching ----
  var calibStatus = document.getElementById("calibStatus");
  var stitchTimer = null;
  document.getElementById("stitchBtn").addEventListener("click", function () {
    state.stitch = !state.stitch;
    this.classList.toggle("active", state.stitch);
    if (state.stitch) {
      state.manual = "bird";
      stitchTimer = setInterval(render, 100);
      calibStatus.textContent = "Stitch bird view ဖွင့်ထားတယ် — camera feed တွေကို မြေပြင်ပေါ် warp လုပ်ပြနေတယ်။";
    } else {
      clearInterval(stitchTimer);
      calibStatus.textContent = "Stitch ပိတ်လိုက်ပြီ။";
    }
    render();
  });

  document.getElementById("calibBtn").addEventListener("click", function () {
    if (!Cam.streamFor(state.slot)) {
      calibStatus.textContent = "အရင် " + ZONE_LABEL[state.slot] + " camera စတင်ပါ။";
      return;
    }
    state.calibrating = state.slot;
    state.calibPoints = [];
    state.manual = state.slot;
    calibStatus.textContent = ZONE_LABEL[state.slot] +
      " calibration: မြေပြင်အမှတ် ၁/၄ (ဘယ်အပေါ်) ကို ပုံပေါ် နှိပ်ပါ။";
    render();
  });

  document.getElementById("calibReset").addEventListener("click", function () {
    delete calib[state.slot];
    localStorage.setItem("car360-calib", JSON.stringify(calib));
    calibStatus.textContent = ZONE_LABEL[state.slot] + " calibration reset ပြီးပြီ (default သုံးမယ်)။";
    render();
  });

  document.getElementById("liveVideo").addEventListener("click", function (e) {
    if (!state.calibrating) return;
    var r = this.getBoundingClientRect();
    state.calibPoints.push({
      x: Math.round((e.clientX - r.left) / r.width * 1000) / 1000,
      y: Math.round((e.clientY - r.top) / r.height * 1000) / 1000
    });
    var names = ["ဘယ်အပေါ်", "ညာအပေါ်", "ညာအောက်", "ဘယ်အောက်"];
    if (state.calibPoints.length < 4) {
      calibStatus.textContent = "အမှတ် " + (state.calibPoints.length + 1) +
        "/၄ (" + names[state.calibPoints.length] + ") နှိပ်ပါ။";
    } else {
      calib[state.calibrating] = state.calibPoints;
      localStorage.setItem("car360-calib", JSON.stringify(calib));
      calibStatus.textContent = ZONE_LABEL[state.calibrating] +
        " calibration သိမ်းပြီးပြီ။ Stitch bird view မှာ စစ်ကြည့်ပါ။";
      state.calibrating = null;
      state.calibPoints = [];
    }
  });

  L.SLOTS.forEach(function (slot) {
    // ---- Slice 4: ultrasonic sensors ----
  var sensorStatus = document.getElementById("sensorStatus");
  document.getElementById("serialBtn").addEventListener("click", function () {
    if (!navigator.serial) {
      sensorStatus.textContent = "ဒီ browser မှာ Web Serial မရှိဘူး — desktop Chrome သုံးပါ (Android head unit = native slice)။";
      return;
    }
    navigator.serial.requestPort().then(function (port) {
      return port.open({ baudRate: 115200 }).then(function () { return port; });
    }).then(function (port) {
      sensorStatus.textContent = "ESP32 ချိတ်ပြီးပြီ — sensor data ဖတ်နေတယ်…";
      var reader = port.readable.getReader();
      var decoder = new TextDecoder(), buf = "";
      (function read() {
        reader.read().then(function (res) {
          if (res.done) return;
          buf += decoder.decode(res.value, { stream: true });
          var lines = buf.split("\n");
          buf = lines.pop();
          lines.forEach(onSensorLine);
          read();
        }).catch(function (err) {
          sensorStatus.textContent = "Serial ပြတ်သွားတယ်: " + err.message;
        });
      })();
    }).catch(function (err) {
      sensorStatus.textContent = "ချိတ်မရဘူး: " + err.message;
    });
  });

  var demoTimer = null;
  document.getElementById("demoSensorBtn").addEventListener("click", function () {
    if (demoTimer) {
      clearInterval(demoTimer); demoTimer = null;
      this.textContent = "Demo sensor";
      sensorStatus.textContent = "Demo sensor ရပ်လိုက်ပြီ။";
      return;
    }
    this.textContent = "Demo ရပ်";
    sensorStatus.textContent = "Demo sensor feed — အစစ်နဲ့ လမ်းကြောင်းတူတူပဲ ဝင်တယ်။";
    var t = 0;
    var tick = function () {
      t += 0.12;
      var rear = Math.max(0.25, 1.6 - (t % 3) * 0.55);
      onSensorLine(JSON.stringify({
        frontLeft: 2.4, front: 3.1, frontRight: 2.2, right: 1.8,
        rearRight: +(rear + 0.3).toFixed(2), rear: +rear.toFixed(2),
        rearLeft: +(rear + 0.5).toFixed(2), left: 2.6
      }));
    };
    tick();
    demoTimer = setInterval(tick, 150);
  });

  document.getElementById("beepBtn").addEventListener("click", function () {
    state.beepOn = !state.beepOn;
    this.textContent = state.beepOn ? "🔔 Beep: ဖွင့်" : "🔕 Beep: ပိတ်";
  });

    document.getElementById("thumb-" + slot)
      .addEventListener("loadedmetadata", render);
  });

  refreshDevices();
  render();

  // Kiosk autostart: ?autocam=front (head unit boot)
  var viewParam = new URLSearchParams(location.search).get("view");
  if (viewParam && (L.isSlot(viewParam) || viewParam === "3d" || viewParam === "split")) { state.manual = viewParam; render(); }
  if (new URLSearchParams(location.search).get("demo") === "1")
    document.getElementById("demoSensorBtn").click();
  if (new URLSearchParams(location.search).get("stitch") === "1")
    document.getElementById("stitchBtn").click();
  var auto = new URLSearchParams(location.search).get("autocam");
  if (auto && L.isSlot(auto)) {
    state.slot = auto; if (!state.stitch && !viewParam) state.manual = auto;
    document.getElementById("camStart").click();
  }
})();
