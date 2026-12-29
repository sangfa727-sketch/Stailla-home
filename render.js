// Stailla Car360 — realistic rendering (Slice 6).
// Detailed top-down car (type/colour/plate, or the owner's own car photo),
// asphalt ground with parking bay, and a street scene for camera views.
// When real cameras are live the stitched ground replaces this scene —
// this is the simulator / no-camera fallback, drawn to look like the
// real thing instead of a cartoon.
(function (root) {
  "use strict";

  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.max(0, Math.round((n >> 16) * f)));
    var g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
    var b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
    return "rgb(" + r + "," + g + "," + b + ")";
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  // Deterministic pseudo-random so texture doesn't shimmer between frames.
  function rnd(seed) { var x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); }

  function drawGround(ctx, W, H, phase) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#3a3f45"); g.addColorStop(1, "#2c3036");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // asphalt speckle
    for (var i = 0; i < 900; i++) {
      var x = rnd(i) * W, y = rnd(i + 5000) * H;
      ctx.fillStyle = rnd(i + 9000) > 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.16)";
      ctx.fillRect(x, y, 2, 2);
    }
    // concrete seams
    ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 2;
    for (var sx = 0; sx <= W; sx += 220) {
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, H); ctx.stroke();
    }
    for (var sy = 0; sy <= H; sy += 220) {
      ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(W, sy); ctx.stroke();
    }
    // parking bay lines (worn white paint)
    ctx.strokeStyle = "rgba(240,240,235,.8)"; ctx.lineWidth = 5;
    ctx.setLineDash([]);
    var bx = W / 2 - 150, bw = 300;
    ctx.beginPath(); ctx.moveTo(bx, 24); ctx.lineTo(bx, H - 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx + bw, 24); ctx.lineTo(bx + bw, H - 24); ctx.stroke();
    ctx.strokeStyle = "rgba(240,240,235,.35)";
    ctx.beginPath(); ctx.moveTo(bx - 300, 24); ctx.lineTo(bx - 300, H - 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx + bw + 300, 24); ctx.lineTo(bx + bw + 300, H - 24); ctx.stroke();
    // wheel-stop bar
    ctx.fillStyle = "#22262c";
    rr(ctx, W / 2 - 90, 44, 180, 14, 4); ctx.fill();
    ctx.fillStyle = "rgba(245,181,68,.85)";
    for (var s = 0; s < 6; s++) ctx.fillRect(W / 2 - 84 + s * 30, 47, 15, 8);
  }

  function wheel(ctx, x, y, w, h) {
    ctx.fillStyle = "#101114"; rr(ctx, x, y, w, h, 6); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 1;
    for (var i = 1; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(x + 2, y + h * i / 5);
      ctx.lineTo(x + w - 2, y + h * i / 5); ctx.stroke();
    }
    ctx.fillStyle = "#9aa3ad";
    ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w * 0.22, h * 0.2, 0, 0, 7); ctx.fill();
  }

  function glass(ctx, x, y, w, h, r) {
    var g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, "#4d6a80"); g.addColorStop(0.35, "#22303c");
    g.addColorStop(0.55, "#5d7d94"); g.addColorStop(1, "#1a262f");
    ctx.fillStyle = g; rr(ctx, x, y, w, h, r); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.13)";
    ctx.beginPath();
    ctx.moveTo(x + w * 0.15, y + h); ctx.lineTo(x + w * 0.45, y);
    ctx.lineTo(x + w * 0.62, y); ctx.lineTo(x + w * 0.32, y + h);
    ctx.closePath(); ctx.fill();
  }

  // opts: {type: sedan|suv|pickup|van, color: "#rrggbb", plate: string, image: Image|null}
  function drawCarTop(ctx, cx, cy, w, h, opts) {
    opts = opts || {};
    var type = opts.type || "sedan", color = opts.color || "#c8ccd2";
    ctx.save();
    // ground shadow
    ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.beginPath(); ctx.ellipse(cx + 7, cy + 10, w * 0.56, h * 0.52, 0, 0, 7); ctx.fill();

    if (opts.image && opts.image.complete && opts.image.naturalWidth) {
      ctx.drawImage(opts.image, cx - w / 2, cy - h / 2, w, h);
      ctx.restore(); return;
    }

    var x = cx - w / 2, y = cy - h / 2;
    var cabinTop = type === "van" ? 0.10 : type === "suv" ? 0.20 : 0.24;
    var cabinBot = type === "pickup" ? 0.52 : type === "van" ? 0.92 : type === "suv" ? 0.86 : 0.78;

    // wheels (slightly proud of body)
    var ww = w * 0.13, wh = h * 0.15;
    wheel(ctx, x - ww * 0.35, y + h * 0.10, ww, wh);
    wheel(ctx, x + w - ww * 0.65, y + h * 0.10, ww, wh);
    wheel(ctx, x - ww * 0.35, y + h * 0.76, ww, wh);
    wheel(ctx, x + w - ww * 0.65, y + h * 0.76, ww, wh);

    // body with metallic gradient
    var bg = ctx.createLinearGradient(x, y, x + w, y);
    bg.addColorStop(0, shade(color, 0.62)); bg.addColorStop(0.18, shade(color, 1.05));
    bg.addColorStop(0.5, shade(color, 1.22)); bg.addColorStop(0.82, shade(color, 1.02));
    bg.addColorStop(1, shade(color, 0.58));
    ctx.fillStyle = bg;
    rr(ctx, x, y, w, h, w * 0.20); ctx.fill();
    ctx.strokeStyle = shade(color, 0.45); ctx.lineWidth = 1.5; ctx.stroke();

    // hood + trunk shut lines
    ctx.strokeStyle = "rgba(0,0,0,.28)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + w * 0.08, y + h * (cabinTop - 0.015));
    ctx.quadraticCurveTo(cx, y + h * (cabinTop - 0.05), x + w * 0.92, y + h * (cabinTop - 0.015));
    ctx.stroke();
    if (type === "sedan") {
      ctx.beginPath(); ctx.moveTo(x + w * 0.08, y + h * 0.86);
      ctx.quadraticCurveTo(cx, y + h * 0.83, x + w * 0.92, y + h * 0.86); ctx.stroke();
    }

    // pickup bed
    if (type === "pickup") {
      ctx.fillStyle = shade(color, 0.72);
      rr(ctx, x + w * 0.07, y + h * 0.56, w * 0.86, h * 0.38, 8); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.35)";
      for (var i = 1; i < 6; i++) {
        ctx.beginPath(); ctx.moveTo(x + w * 0.07 + w * 0.86 * i / 6, y + h * 0.57);
        ctx.lineTo(x + w * 0.07 + w * 0.86 * i / 6, y + h * 0.93); ctx.stroke();
      }
    }

    // cabin glasshouse
    var gx = x + w * 0.10, gw = w * 0.80;
    var gy = y + h * cabinTop, gh = h * (cabinBot - cabinTop);
    glass(ctx, gx, gy, gw, gh * 0.30, 14);                       // windshield
    // roof
    var rg = ctx.createLinearGradient(gx, gy, gx + gw, gy);
    rg.addColorStop(0, shade(color, 0.8)); rg.addColorStop(0.5, shade(color, 1.18));
    rg.addColorStop(1, shade(color, 0.78));
    ctx.fillStyle = rg;
    rr(ctx, gx + 3, gy + gh * 0.30, gw - 6, gh * 0.42, 10); ctx.fill();
    glass(ctx, gx + gw * 0.22, gy + gh * 0.36, gw * 0.56, gh * 0.28, 8); // sunroof
    if (type !== "pickup") glass(ctx, gx, gy + gh * 0.72, gw, gh * 0.28, 14); // rear glass
    // side glass strips
    glass(ctx, gx - 2, gy + gh * 0.30, 7, gh * 0.42, 3);
    glass(ctx, gx + gw - 5, gy + gh * 0.30, 7, gh * 0.42, 3);

    // mirrors
    ctx.fillStyle = shade(color, 0.85);
    rr(ctx, x - w * 0.09, y + h * (cabinTop + 0.02), w * 0.11, h * 0.045, 5); ctx.fill();
    rr(ctx, x + w - w * 0.02, y + h * (cabinTop + 0.02), w * 0.11, h * 0.045, 5); ctx.fill();

    // door lines + handles
    ctx.strokeStyle = "rgba(0,0,0,.30)"; ctx.lineWidth = 1.2;
    [0.42, 0.62].forEach(function (f) {
      ctx.beginPath(); ctx.moveTo(x + 3, y + h * f); ctx.lineTo(x + w * 0.10, y + h * f); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + w - 3, y + h * f); ctx.lineTo(x + w * 0.90, y + h * f); ctx.stroke();
    });
    ctx.fillStyle = shade(color, 0.55);
    [0.40, 0.60].forEach(function (f) {
      rr(ctx, x + 4, y + h * f, w * 0.055, 4, 2); ctx.fill();
      rr(ctx, x + w - 4 - w * 0.055, y + h * f, w * 0.055, 4, 2); ctx.fill();
    });

    // headlights / taillights / grille
    var hg = ctx.createLinearGradient(x, y, x, y + 16);
    hg.addColorStop(0, "#fff6d8"); hg.addColorStop(1, "#c9b98a");
    ctx.fillStyle = hg;
    rr(ctx, x + w * 0.06, y + 3, w * 0.26, 11, 5); ctx.fill();
    rr(ctx, x + w * 0.68, y + 3, w * 0.26, 11, 5); ctx.fill();
    ctx.fillStyle = "#2a2d31";
    rr(ctx, x + w * 0.36, y + 3, w * 0.28, 9, 4); ctx.fill();
    var tg = ctx.createLinearGradient(x, y + h - 14, x, y + h);
    tg.addColorStop(0, "#ff7a6e"); tg.addColorStop(1, "#a31f18");
    ctx.fillStyle = tg;
    rr(ctx, x + w * 0.06, y + h - 14, w * 0.30, 11, 5); ctx.fill();
    rr(ctx, x + w * 0.64, y + h - 14, w * 0.30, 11, 5); ctx.fill();

    // plate
    if (opts.plate) {
      ctx.fillStyle = "#f4f6f8";
      rr(ctx, cx - w * 0.17, y + h - 30, w * 0.34, 15, 3); ctx.fill();
      ctx.fillStyle = "#173a6b"; ctx.font = "bold 10px system-ui"; ctx.textAlign = "center";
      ctx.fillText(opts.plate, cx, y + h - 19);
    }
    ctx.restore();
  }

  function tree(ctx, x, y, s) {
    ctx.fillStyle = "#4a3826"; ctx.fillRect(x - 3 * s, y - 26 * s, 6 * s, 26 * s);
    var cols = ["#2e5d33", "#386f3d", "#44854a"];
    for (var i = 0; i < 7; i++) {
      ctx.fillStyle = cols[i % 3];
      ctx.beginPath();
      ctx.arc(x + (rnd(i + x) - 0.5) * 44 * s, y - (34 + rnd(i + y) * 30) * s,
              (15 + rnd(i) * 12) * s, 0, 7);
      ctx.fill();
    }
  }

  function building(ctx, x, yBase, w, h, seed) {
    var cols = ["#8d99a6", "#a79a8a", "#7d8a99", "#99877a"];
    ctx.fillStyle = cols[Math.floor(rnd(seed) * 4)];
    ctx.fillRect(x, yBase - h, w, h);
    ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(x + w * 0.7, yBase - h, w * 0.3, h);
    for (var fy = 0; fy < Math.floor(h / 26); fy++)
      for (var fx = 0; fx < Math.floor(w / 24); fx++) {
        ctx.fillStyle = rnd(seed + fy * 10 + fx) > 0.35
          ? "rgba(190,220,240,.85)" : "rgba(40,55,70,.8)";
        ctx.fillRect(x + 6 + fx * 24, yBase - h + 8 + fy * 26, 14, 16);
      }
  }

  // Rear of another car (the obstacle), scale by distance.
  function obstacleCar(ctx, cx, groundY, s, color) {
    var w = 190 * s, h = 150 * s, x = cx - w / 2, y = groundY - h;
    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.beginPath(); ctx.ellipse(cx, groundY + 4, w * 0.54, 10 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#141518";
    rr(ctx, x + 6 * s, groundY - 34 * s, 26 * s, 34 * s, 6 * s); ctx.fill();
    rr(ctx, x + w - 32 * s, groundY - 34 * s, 26 * s, 34 * s, 6 * s); ctx.fill();
    var bg = ctx.createLinearGradient(x, y, x + w, y);
    bg.addColorStop(0, shade(color, 0.6)); bg.addColorStop(0.5, shade(color, 1.15));
    bg.addColorStop(1, shade(color, 0.58));
    ctx.fillStyle = bg;
    rr(ctx, x, y + h * 0.34, w, h * 0.62, 16 * s); ctx.fill();
    rr(ctx, x + w * 0.10, y, w * 0.80, h * 0.42, 18 * s); ctx.fill();
    glass(ctx, x + w * 0.16, y + h * 0.06, w * 0.68, h * 0.30, 12 * s);
    var tg = ctx.createLinearGradient(x, y, x, y + h);
    tg.addColorStop(0, "#ff8a7a"); tg.addColorStop(1, "#b3241c");
    ctx.fillStyle = tg;
    rr(ctx, x + w * 0.04, y + h * 0.52, w * 0.24, h * 0.11, 6 * s); ctx.fill();
    rr(ctx, x + w * 0.72, y + h * 0.52, w * 0.24, h * 0.11, 6 * s); ctx.fill();
    ctx.fillStyle = "#f4f6f8";
    rr(ctx, cx - w * 0.14, y + h * 0.66, w * 0.28, h * 0.13, 3 * s); ctx.fill();
    ctx.fillStyle = "#22262c";
    rr(ctx, x + w * 0.08, y + h * 0.86, w * 0.84, h * 0.10, 6 * s); ctx.fill();
  }

  // Street scene for a single camera view.
  function drawScene(ctx, W, H, view, dist, phase) {
    var horizon = H * 0.42;
    var sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#7fb2dd"); sky.addColorStop(0.8, "#cfe4f2"); sky.addColorStop(1, "#e8f0e9");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, horizon);
    // sun + clouds
    ctx.fillStyle = "rgba(255,246,200,.95)";
    ctx.beginPath(); ctx.arc(W * 0.82, H * 0.10, 26, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.9)";
    [[0.18, 0.10, 1], [0.55, 0.06, 0.7], [0.36, 0.16, 0.55]].forEach(function (c) {
      for (var i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(W * c[0] + i * 34 * c[2], H * c[1] + (i % 2) * 6, 20 * c[2], 0, 7);
        ctx.fill();
      }
    });
    // buildings + trees along horizon
    building(ctx, W * 0.02, horizon, 110, 150, 3);
    building(ctx, W * 0.16, horizon, 84, 105, 7);
    building(ctx, W * 0.78, horizon, 96, 132, 11);
    building(ctx, W * 0.90, horizon, 80, 96, 13);
    tree(ctx, W * 0.30, horizon + 4, 0.9);
    tree(ctx, W * 0.68, horizon + 4, 1.0);
    tree(ctx, W * 0.08, horizon + 10, 1.2);
    tree(ctx, W * 0.94, horizon + 10, 1.15);

    // ground: grass verges + asphalt road in perspective
    ctx.fillStyle = "#5d7d46"; ctx.fillRect(0, horizon, W, H - horizon);
    var roadTopW = W * 0.30, roadBotW = W * 1.25;
    var rg = ctx.createLinearGradient(0, horizon, 0, H);
    rg.addColorStop(0, "#4a4e54"); rg.addColorStop(1, "#33373d");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(W / 2 - roadTopW / 2, horizon); ctx.lineTo(W / 2 + roadTopW / 2, horizon);
    ctx.lineTo(W / 2 + roadBotW / 2, H); ctx.lineTo(W / 2 - roadBotW / 2, H);
    ctx.closePath(); ctx.fill();
    // asphalt speckle in perspective bands
    for (var i = 0; i < 260; i++) {
      var t = rnd(i + 300); var yy = horizon + t * t * (H - horizon);
      var half = (roadTopW + (roadBotW - roadTopW) * t) / 2;
      ctx.fillStyle = rnd(i) > 0.5 ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.18)";
      ctx.fillRect(W / 2 + (rnd(i + 700) - 0.5) * 2 * half, yy, 3, 2);
    }
    // edge lines + moving centre dashes
    ctx.strokeStyle = "rgba(245,245,240,.85)"; ctx.lineWidth = 4;
    [-1, 1].forEach(function (side) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + side * roadTopW * 0.46, horizon);
      ctx.lineTo(W / 2 + side * roadBotW * 0.46, H); ctx.stroke();
    });
    ctx.fillStyle = "rgba(250,250,245,.9)";
    for (var dsh = 0; dsh < 7; dsh++) {
      var tt = ((dsh / 7) + (phase * 0.14) % (1 / 7));
      var y0 = horizon + tt * tt * (H - horizon);
      var y1 = horizon + Math.min(1, tt + 0.045) ** 2 * (H - horizon);
      var wdt = 3 + tt * 13;
      ctx.beginPath();
      ctx.moveTo(W / 2 - wdt / 2, y0); ctx.lineTo(W / 2 + wdt / 2, y0);
      ctx.lineTo(W / 2 + wdt * 0.7, y1); ctx.lineTo(W / 2 - wdt * 0.7, y1);
      ctx.closePath(); ctx.fill();
    }
    // obstacle car ahead, sized by real distance
    if (dist !== null && dist !== undefined) {
      var s = Math.max(0.35, Math.min(2.1, 2.6 / (dist + 0.7)));
      var gy = horizon + (H - horizon) * Math.min(0.92, 0.34 + 0.62 / (dist + 0.55));
      obstacleCar(ctx, W / 2, gy, s, view === "rear" ? "#7a4a52" : "#4a6076");
    }
    // own bonnet edge at bottom
    var bonnet = ctx.createLinearGradient(0, H * 0.93, 0, H);
    bonnet.addColorStop(0, "rgba(20,24,30,0)"); bonnet.addColorStop(1, "rgba(20,24,30,.55)");
    ctx.fillStyle = bonnet; ctx.fillRect(0, H * 0.93, W, H * 0.07);
  }

  var api = { drawGround: drawGround, drawCarTop: drawCarTop, drawScene: drawScene, shade: shade };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.Car360Render = api;
})(typeof window !== "undefined" ? window : globalThis);
