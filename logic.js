// Stailla Car360 — pure logic (shared by the web simulator and tests).
// Distances are metres from the car body. This is SIMULATION logic:
// real distance must come from ultrasonic/radar sensors, never from
// camera pixels alone.
(function (root) {
  "use strict";

  var ZONES = ["frontLeft", "front", "frontRight", "right",
               "rearRight", "rear", "rearLeft", "left"];

  // Warning level for a distance: 0 clear, 1 caution, 2 warning, 3 danger.
  function warningLevel(distanceM) {
    if (distanceM === null || distanceM === undefined || isNaN(distanceM)) return 0;
    if (distanceM <= 0.4) return 3;
    if (distanceM <= 0.8) return 2;
    if (distanceM <= 1.5) return 1;
    return 0;
  }

  function nearestZone(distances) {
    var best = null;
    for (var i = 0; i < ZONES.length; i++) {
      var d = distances[ZONES[i]];
      if (d === null || d === undefined || isNaN(d)) continue;
      if (best === null || d < best.distance) best = { zone: ZONES[i], distance: d };
    }
    return best;
  }

  // Which camera view the player should show.
  // gear: "D" | "R" | "N" | "P"; manual: user-picked view or null.
  // Reverse always wins over a manual pick (safety), like real head units.
  function activeView(gear, manual) {
    if (gear === "R") return "rear";
    if (manual) return manual;
    return "bird";
  }

  // Predicted path curvature from steering angle (degrees, -35..35).
  // Returns lateral offset in metres at a look-ahead distance.
  function pathOffset(steeringDeg, lookAheadM, wheelBaseM) {
    var wheelBase = wheelBaseM || 2.7;
    var steer = Math.max(-35, Math.min(35, steeringDeg)) * Math.PI / 180;
    if (Math.abs(steer) < 0.001) return 0;
    var radius = wheelBase / Math.tan(steer);
    var theta = lookAheadM / Math.abs(radius);
    return Math.sign(radius) * Math.abs(radius) * (1 - Math.cos(theta));
  }

  // Simulated obstacle distance for a zone given a scenario phase.
  // Deterministic so the simulator and tests agree.
  function simulatedDistance(zone, phase) {
    var base = {
      frontLeft: 2.6, front: 3.4, frontRight: 2.2, right: 1.8,
      rearRight: 1.1, rear: 0.9, rearLeft: 1.6, left: 2.4
    }[zone];
    if (base === undefined) return null;
    var wave = Math.sin(phase * 0.7 + ZONES.indexOf(zone) * 1.3) * 0.35;
    return Math.max(0.25, Math.round((base + wave) * 100) / 100);
  }

  var SLOTS = ["front", "rear", "left", "right"];

  function isSlot(name) { return SLOTS.indexOf(name) >= 0; }

  // First slot without a live camera, or null when all four are taken.
  function nextFreeSlot(occupied) {
    for (var i = 0; i < SLOTS.length; i++)
      if (!occupied || !occupied[SLOTS[i]]) return SLOTS[i];
    return null;
  }

  var api = { ZONES: ZONES, SLOTS: SLOTS, isSlot: isSlot, nextFreeSlot: nextFreeSlot,
              warningLevel: warningLevel, nearestZone: nearestZone,
              activeView: activeView, pathOffset: pathOffset,
              simulatedDistance: simulatedDistance };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.Car360Logic = api;
})(typeof window !== "undefined" ? window : globalThis);
