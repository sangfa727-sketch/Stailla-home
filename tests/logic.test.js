const assert = require("assert");
const L = require("../logic.js");

// warning levels
assert.strictEqual(L.warningLevel(0.3), 3);
assert.strictEqual(L.warningLevel(0.4), 3);
assert.strictEqual(L.warningLevel(0.7), 2);
assert.strictEqual(L.warningLevel(1.2), 1);
assert.strictEqual(L.warningLevel(2.5), 0);
assert.strictEqual(L.warningLevel(null), 0);

// nearest zone
const d = {}; L.ZONES.forEach(z => d[z] = 3); d.rear = 0.6;
assert.deepStrictEqual(L.nearestZone(d), { zone: "rear", distance: 0.6 });

// reverse gear always wins over manual view
assert.strictEqual(L.activeView("R", "front"), "rear");
assert.strictEqual(L.activeView("D", "left"), "left");
assert.strictEqual(L.activeView("D", null), "bird");

// steering path: straight = 0, right steer bends right, left bends left
assert.strictEqual(L.pathOffset(0, 5), 0);
assert.ok(L.pathOffset(20, 5) > 0.3);
assert.ok(L.pathOffset(-20, 5) < -0.3);
assert.ok(Math.abs(L.pathOffset(20, 5) + L.pathOffset(-20, 5)) < 1e-9);

// simulated distances stay in a sane range
for (let p = 0; p < 20; p += 0.5)
  for (const z of L.ZONES) {
    const v = L.simulatedDistance(z, p);
    assert.ok(v >= 0.25 && v <= 4, z + " " + v);
  }

// camera slots
assert.ok(L.isSlot("front") && L.isSlot("rear") && !L.isSlot("bird"));
assert.strictEqual(L.nextFreeSlot({}), "front");
assert.strictEqual(L.nextFreeSlot({ front: true, rear: true }), "left");
assert.strictEqual(L.nextFreeSlot({ front: 1, rear: 1, left: 1, right: 1 }), null);

console.log("Car360 logic tests: all passed");
