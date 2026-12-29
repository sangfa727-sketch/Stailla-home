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

  var ZONE_LABEL = { frontLeft: "ရှေ့-ဘယ်", front: "ရှေ့", frontRight: "ရှေ့-ညာ",
    right: "ညာ", rearRight: "နောက်-ညာ", rear: "နောက်", rearLeft: "နောက်-ဘယ်", left: "ဘယ်" };

  var Sensors = window.Car360Sensors;
  var smoother = Sensors.createSmoother();
  state.sensorDistances = null;
  state.sensorAt = 0;
  state.beepOn = true;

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
    ctx.save();
    ctx.fillStyle = "#d7dee9";
    roundRect(cx - w / 2, cy - h / 2, w, h, 26); ctx.fill();
    ctx.fillStyle = "#26313f";
    roundRect(cx - w / 2 + 12, cy - h / 2 + 34, w - 24, h * 0.34, 16); ctx.fill();
    ctx.fillStyle = "#39485c";
    roundRect(cx - w / 2 + 12, cy + h * 0.08, w - 24, h * 0.26, 14); ctx.fill();
    ctx.fillStyle = "#f5b544";
    ctx.fillRect(cx - w / 2 + 8, cy - h / 2 + 4, 18, 8);
    ctx.fillRect(cx + w / 2 - 26, cy - h / 2 + 4, 18, 8);
    ctx.fillStyle = "#f0564f";
    ctx.fillRect(cx - w / 2 + 8, cy + h / 2 - 12, 18, 8);
    ctx.fillRect(cx + w / 2 - 26, cy + h / 2 - 12, 18, 8);
    ctx.restore();
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function ground() {
    ctx.fillStyle = "#141a23"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(255,255,255,.06)"; ctx.lineWidth = 1;
    var off = (state.phase * 40) % 56;
    for (var x = -56; x < canvas.width + 56; x += 56) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (var y = -56 + off; y < canvas.height + 56; y += 56) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }
    // parking lines
    ctx.strokeStyle = "rgba(245,181,68,.75)"; ctx.lineWidth = 4;
    ctx.strokeRect(canvas.width / 2 - 150, 30, 300, canvas.height - 60);
  }

  function zoneArcs(cx, cy, d) {
    var angles = { front: -90, frontRight: -45, right: 0, rearRight: 45,
                   rear: 90, rearLeft: 135, left: 180, frontLeft: -135 };
    var cols = ["rgba(45,212,191,.20)", "rgba(245,181,68,.45)", "rgba(240,127,79,.55)", "rgba(240,86,79,.65)"];
    L.ZONES.forEach(function (z) {
      var lv = L.warningLevel(d[z]);
      var a = angles[z] * Math.PI / 180;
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
        return { x: p.x * video.videoWidth, y: p.y * video.videoHeight };
      });
      var H = Stitch.homography(src, Stitch.defaultDst(slot));
      if (H) Stitch.drawWarped(ctx, video, video.videoWidth, video.videoHeight, H);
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
    // Simulated single-camera feed: perspective ground + obstacle box.
    var g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, "#243447"); g.addColorStop(0.45, "#182230"); g.addColorStop(1, "#10161f");
    ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(255,255,255,.14)";
    for (var i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2 + i * 26, canvas.height * 0.45);
      ctx.lineTo(canvas.width / 2 + i * 150, canvas.height); ctx.stroke();
    }
    var zone = view === "front" ? "front" : view === "rear" ? "rear" : view;
    var dist = d[zone];
    var s = Math.max(40, 320 - dist * 62);
    ctx.fillStyle = "#3d4c61";
    roundRect(canvas.width / 2 - s / 2, canvas.height * 0.72 - s * 0.72, s, s * 0.72, 10); ctx.fill();
    ctx.fillStyle = "#e8edf5"; ctx.font = "bold 20px system-ui"; ctx.textAlign = "center";
    ctx.fillText("အတားအဆီး " + dist.toFixed(1) + " m",
                 canvas.width / 2, canvas.height * 0.72 - s * 0.72 - 14);
    // guide lines
    ctx.strokeStyle = L.warningLevel(dist) >= 2 ? "#f0564f" : "#2dd4bf"; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 70, canvas.height * 0.55);
    ctx.lineTo(canvas.width / 2 - 190, canvas.height); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 + 70, canvas.height * 0.55);
    ctx.lineTo(canvas.width / 2 + 190, canvas.height); ctx.stroke();
    var names = { front: "ရှေ့ CAMERA", rear: "နောက် CAMERA", left: "ဘယ် CAMERA", right: "ညာ CAMERA" };
    label(names[view]);
  }

  function label(txt) {
    ctx.fillStyle = "rgba(10,14,20,.78)";
    roundRect(16, 16, ctx.measureText(txt).width + 190, 38, 10); ctx.fill();
    ctx.fillStyle = "#2dd4bf"; ctx.font = "bold 17px system-ui"; ctx.textAlign = "left";
    ctx.fillText(txt, 30, 41);
  }

  function render() {
    var d = distances();
    state.view = L.activeView(state.gear, state.manual);
    if (state.view === "bird" && state.stitch) drawStitched(d);
    else if (state.view === "bird") drawBird(d);
    else drawCamera(state.view, d);
    // Live camera overlay: real feed replaces the simulated camera view.
    var live = document.getElementById("liveVideo");
    var liveLabel = document.getElementById("liveLabel");
    var stream = state.view !== "bird" ? Cam.streamFor(state.view) : null;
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
  if (new URLSearchParams(location.search).get("demo") === "1")
    document.getElementById("demoSensorBtn").click();
  if (new URLSearchParams(location.search).get("stitch") === "1")
    document.getElementById("stitchBtn").click();
  var auto = new URLSearchParams(location.search).get("autocam");
  if (auto && L.isSlot(auto)) {
    state.slot = auto; if (!state.stitch) state.manual = auto;
    document.getElementById("camStart").click();
  }
})();
