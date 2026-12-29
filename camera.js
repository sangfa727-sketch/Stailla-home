// Stailla Car360 — real camera layer (Slice 2).
// Uses getUserMedia: built-in cameras and USB UVC cameras that the
// browser/OS exposes. Requires HTTPS or localhost. Android head units
// whose WebView hides USB cameras will need the native Kotlin slice.
(function () {
  "use strict";
  var L = window.Car360Logic;
  var streams = {};   // slot -> MediaStream
  var recorders = {}; // slot -> {rec, chunks}

  function supported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }

  function listDevices() {
    if (!supported() || !navigator.mediaDevices.enumerateDevices)
      return Promise.resolve([]);
    return navigator.mediaDevices.enumerateDevices().then(function (devs) {
      return devs.filter(function (d) { return d.kind === "videoinput"; });
    });
  }

  function start(slot, deviceId) {
    if (!L.isSlot(slot)) return Promise.reject(new Error("bad slot " + slot));
    if (!supported()) return Promise.reject(new Error("getUserMedia not supported"));
    stop(slot);
    var video = deviceId
      ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
      : { facingMode: { ideal: "environment" },
          width: { ideal: 1280 }, height: { ideal: 720 } };
    return navigator.mediaDevices.getUserMedia({ video: video, audio: false })
      .then(function (stream) {
        streams[slot] = stream;
        return stream;
      });
  }

  function stop(slot) {
    if (recorders[slot]) stopRecording(slot);
    if (streams[slot]) {
      streams[slot].getTracks().forEach(function (t) { t.stop(); });
      delete streams[slot];
    }
  }

  function streamFor(slot) { return streams[slot] || null; }
  function occupied() {
    var o = {}; L.SLOTS.forEach(function (s) { o[s] = !!streams[s]; }); return o;
  }

  function download(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  function startRecording(slot) {
    var stream = streams[slot];
    if (!stream || recorders[slot] || typeof MediaRecorder === "undefined") return false;
    var rec = new MediaRecorder(stream);
    var entry = { rec: rec, chunks: [] };
    rec.ondataavailable = function (e) { if (e.data.size) entry.chunks.push(e.data); };
    rec.onstop = function () {
      download(new Blob(entry.chunks, { type: rec.mimeType || "video/webm" }),
               "car360-" + slot + "-" + Date.now() + ".webm");
      delete recorders[slot];
    };
    recorders[slot] = entry;
    rec.start(1000);
    return true;
  }
  function stopRecording(slot) {
    if (recorders[slot]) recorders[slot].rec.stop();
  }
  function isRecording(slot) { return !!recorders[slot]; }

  function snapshot(slot, videoEl) {
    if (!videoEl || !videoEl.videoWidth) return false;
    var c = document.createElement("canvas");
    c.width = videoEl.videoWidth; c.height = videoEl.videoHeight;
    c.getContext("2d").drawImage(videoEl, 0, 0);
    c.toBlob(function (b) { if (b) download(b, "car360-" + slot + "-" + Date.now() + ".png"); });
    return true;
  }

  window.Car360Camera = { supported: supported, listDevices: listDevices,
    start: start, stop: stop, streamFor: streamFor, occupied: occupied,
    startRecording: startRecording, stopRecording: stopRecording,
    isRecording: isRecording, snapshot: snapshot };
})();
