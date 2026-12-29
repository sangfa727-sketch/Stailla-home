// Stailla Car360 — ultrasonic distance layer (Slice 4).
// ESP32/Arduino sends one JSON line per sample over USB serial:
//   {"frontLeft":1.20,"front":2.00,"frontRight":null,"right":0.80,
//    "rearRight":1.10,"rear":1.50,"rearLeft":2.20,"left":null}
// Keys = 8 zones, values = metres or null (no echo). Browser reads it via
// Web Serial (desktop Chrome; Android head unit = native slice later).
(function (root) {
  "use strict";
  var ZONES = ["frontLeft", "front", "frontRight", "right",
               "rearRight", "rear", "rearLeft", "left"];
  var MAX_RANGE = 4.0, MIN_RANGE = 0.02;

  function clean(v) {
    if (typeof v !== "number" || !isFinite(v)) return null;
    if (v < MIN_RANGE || v > MAX_RANGE) return null;
    return Math.round(v * 100) / 100;
  }

  // Parse one line -> {zone: metres|null} or null if not a sensor line.
  function parseLine(line) {
    if (!line) return null;
    line = String(line).trim();
    if (!line) return null;
    var obj = null;
    if (line[0] === "{") {
      try { obj = JSON.parse(line); } catch (e) { return null; }
    } else if (line.indexOf(",") > 0) {
      // CSV fallback: 8 numbers in ZONES order, -1/empty = no echo.
      var parts = line.split(",");
      if (parts.length !== 8) return null;
      obj = {};
      ZONES.forEach(function (z, i) {
        var n = parseFloat(parts[i]);
        obj[z] = isFinite(n) && n > 0 ? n : null;
      });
    } else return null;
    var out = {}, any = false;
    ZONES.forEach(function (z) {
      if (z in obj) { out[z] = clean(obj[z]); any = true; }
    });
    return any ? out : null;
  }

  // Median-of-3 smoothing per zone to kill ultrasonic spikes.
  function createSmoother() {
    var hist = {};
    return {
      push: function (sample) {
        var out = {};
        ZONES.forEach(function (z) {
          if (!(z in sample)) return;
          if (sample[z] === null) { out[z] = null; hist[z] = []; return; }
          hist[z] = (hist[z] || []).concat([sample[z]]).slice(-3);
          var s = hist[z].slice().sort(function (a, b) { return a - b; });
          out[z] = s[Math.floor(s.length / 2)];
        });
        return out;
      }
    };
  }

  // Parking beep interval: closer = faster, continuous under 0.3m.
  function beepIntervalMs(nearest) {
    if (nearest === null || nearest === undefined || nearest > 1.5) return 0;
    if (nearest <= 0.3) return 120;
    return Math.round(150 + (nearest - 0.3) / 1.2 * 650);
  }

  var api = { ZONES: ZONES, parseLine: parseLine,
              createSmoother: createSmoother, beepIntervalMs: beepIntervalMs };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.Car360Sensors = api;
})(typeof window !== "undefined" ? window : globalThis);
