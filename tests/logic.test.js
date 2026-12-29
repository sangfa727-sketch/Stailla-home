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

// homography (stitch.js)
const S = require("../stitch.js");
const sq = [{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100}];
let H = S.homography(sq, sq);
assert.deepStrictEqual(S.applyH(H, 30, 40), { x: 30, y: 40 });
H = S.homography(sq, sq.map(p => ({ x: p.x + 50, y: p.y + 20 })));
assert.deepStrictEqual(S.applyH(H, 0, 0), { x: 50, y: 20 });
H = S.homography(sq, [{x:0,y:0},{x:200,y:0},{x:150,y:100},{x:50,y:100}]);
const c1 = S.applyH(H, 100, 0), c2 = S.applyH(H, 100, 100);
assert.ok(Math.abs(c1.x - 200) < 1e-6 && Math.abs(c2.x - 150) < 1e-6);
assert.strictEqual(S.homography(sq, sq.slice(0, 3)), null);
for (const slot of L.SLOTS) assert.strictEqual(S.defaultDst(slot).length, 4);

// sensors (sensors.js)
const Sen = require("../sensors.js");
let s = Sen.parseLine('{"front":1.234,"rear":null,"left":9.9,"bogus":1}');
assert.deepStrictEqual(s, { front: 1.23, rear: null, left: null });
assert.strictEqual(Sen.parseLine("not json"), null);
assert.strictEqual(Sen.parseLine(""), null);
s = Sen.parseLine("1.0,2.0,-1,1.5,0.5,0.4,0.6,2.5");
assert.strictEqual(s.frontLeft, 1.0);
assert.strictEqual(s.frontRight, null);
assert.strictEqual(s.rear, 0.4);
const sm = Sen.createSmoother();
sm.push({ front: 2.0 }); sm.push({ front: 2.1 });
assert.strictEqual(sm.push({ front: 0.1 }).front, 2.0); // spike killed by median
assert.strictEqual(sm.push({ front: null }).front, null);
assert.strictEqual(Sen.beepIntervalMs(2.0), 0);
assert.strictEqual(Sen.beepIntervalMs(0.2), 120);
assert.ok(Sen.beepIntervalMs(0.5) < Sen.beepIntervalMs(1.2));

console.log("Car360 logic tests: all passed");
