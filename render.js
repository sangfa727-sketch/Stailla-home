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


  // ---- 3D orbit view: tiny painter's-algorithm renderer, no library ----
  // World: x right, y forward (front of car = +y), z up. Metres.
  function project(p, cam, W, H) {
    var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
    var x1 = p[0] * cy - p[1] * sy;
    var y1 = p[0] * sy + p[1] * cy;
    var cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    // pitch 0 = side view (z up), pitch PI/2 = top view (forward up)
    var up = p[2] * cp - y1 * sp;
    var depth = y1 * cp + p[2] * sp; // larger = farther from viewer
    var scale = cam.scale * Math.max(0.55, 1 - depth * 0.035);
    return { x: W / 2 + x1 * scale, y: H * 0.58 - up * scale, depth: depth };
  }

  function faceNormal(pts) {
    var a = pts[0], b = pts[1], c = pts[2];
    var u = [b[0]-a[0], b[1]-a[1], b[2]-a[2]];
    var v = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
    var n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
    var len = Math.hypot(n[0], n[1], n[2]) || 1;
    return [n[0]/len, n[1]/len, n[2]/len];
  }

  // Extrude a side profile [[y,z],...] across width x0..x1.
  function extrude(faces, profile, x0, x1, color, kind) {
    var n = profile.length;
    faces.push({ pts: profile.map(function (p) { return [x0, p[0], p[1]]; }), color: color, kind: kind });
    faces.push({ pts: profile.slice().reverse().map(function (p) { return [x1, p[0], p[1]]; }), color: color, kind: kind });
    for (var i = 0; i < n; i++) {
      var a = profile[i], b = profile[(i + 1) % n];
      faces.push({ pts: [[x0, a[0], a[1]], [x0, b[0], b[1]], [x1, b[0], b[1]], [x1, a[0], a[1]]],
                   color: color, kind: kind });
    }
  }

  function box(faces, cx, cy, cz, sx, sy, sz, color, kind) {
    var x0 = cx - sx/2, x1 = cx + sx/2, y0 = cy - sy/2, y1 = cy + sy/2;
    var z0 = cz, z1 = cz + sz;
    var quads = [
      [[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],
      [[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],
      [[x1,y0,z0],[x0,y0,z0],[x0,y0,z1],[x1,y0,z1]],
      [[x1,y1,z0],[x1,y0,z0],[x1,y0,z1],[x1,y1,z1]],
      [[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]]
    ];
    quads.forEach(function (q) { faces.push({ pts: q, color: color, kind: kind }); });
  }


  // Loft: rings of (x,z) points at successive y stations -> smooth body.
  function loft(faces, stations, segKinds, color) {
    for (var s = 0; s < stations.length - 1; s++) {
      var A = stations[s], B = stations[s + 1];
      for (var i = 0; i < A.ring.length; i++) {
        var j = (i + 1) % A.ring.length;
        faces.push({
          pts: [[A.ring[i][0], A.y, A.ring[i][1]], [A.ring[j][0], A.y, A.ring[j][1]],
                [B.ring[j][0], B.y, B.ring[j][1]], [B.ring[i][0], B.y, B.ring[i][1]]],
          color: color, kind: segKinds[i] || "body"
        });
      }
    }
    // end caps
    [stations[0], stations[stations.length - 1]].forEach(function (st) {
      faces.push({ pts: st.ring.map(function (pt) { return [pt[0], st.y, pt[1]]; }),
                   color: color, kind: "body" });
    });
  }
  function ring(w, zBot, zMid, zTop, topW) {
    return [[-w, zBot], [-w, zMid], [-w * 0.97, zTop - 0.10], [-topW, zTop],
            [topW, zTop], [w * 0.97, zTop - 0.10], [w, zMid], [w, zBot]];
  }

  function carFaces(type, color) {
    var faces = [];
    var L = type === "van" ? 5.0 : 4.6;
    var bodyTop = type === "suv" || type === "van" ? 0.98 : 0.86;
    // body stations: rear -> front, tapering nose and tail
    var st = [
      { y: -L/2,        w: 0.80, top: bodyTop - 0.10 },
      { y: -L/2 + 0.35, w: 0.92, top: bodyTop },
      { y: -0.9,        w: 0.94, top: bodyTop },
      { y: 0.7,         w: 0.94, top: bodyTop },
      { y: L/2 - 0.75,  w: 0.92, top: bodyTop - 0.04 },
      { y: L/2 - 0.28,  w: 0.86, top: bodyTop - 0.22 },
      { y: L/2,         w: 0.72, top: 0.52 }
    ].map(function (s) {
      return { y: s.y, ring: ring(s.w, 0.24, 0.55, s.top, s.w * 0.80) };
    });
    loft(faces, st, [], color);
    // cabin loft: glass sides, body-colour roof segment (index 3)
    var cabTop = type === "van" ? 1.95 : type === "suv" ? 1.74 : type === "pickup" ? 1.64 : 1.44;
    var cabSt;
    if (type === "van") cabSt = [[-L/2 + 0.12, 0.80, cabTop], [L/2 - 1.25, 0.80, cabTop], [L/2 - 0.62, 0.78, bodyTop + 0.05]];
    else if (type === "suv") cabSt = [[-L/2 + 0.42, 0.78, bodyTop + 0.06], [-L/2 + 0.72, 0.79, cabTop], [0.45, 0.79, cabTop], [1.38, 0.78, bodyTop + 0.04]];
    else if (type === "pickup") cabSt = [[-0.42, 0.79, bodyTop + 0.05], [-0.30, 0.80, cabTop], [0.68, 0.80, cabTop], [1.48, 0.78, bodyTop + 0.03]];
    else cabSt = [[-1.62, 0.77, bodyTop + 0.04], [-1.08, 0.78, cabTop], [0.30, 0.78, cabTop], [1.32, 0.77, bodyTop + 0.03]];
    loft(faces, cabSt.map(function (s) {
      return { y: s[0], ring: ring(s[1], bodyTop - 0.04, (bodyTop + s[2]) / 2, s[2], s[1] * 0.78) };
    }), ["glass", "glass", "glass", "roof", "glass", "glass", "glass", "glass"], color);
    if (type === "pickup") box(faces, 0, -L/2 + 0.95, bodyTop - 0.02, 1.66, 1.8, 0.05, shade(color, 0.68), "body");
    // grille, bumpers, lights, mirrors, handles
    box(faces, 0, L/2 - 0.02, 0.40, 0.85, 0.10, 0.24, "#22262c", "trim");
    box(faces, 0, L/2 - 0.05, 0.22, 1.55, 0.14, 0.18, shade(color, 0.8), "body");
    box(faces, 0, -L/2 + 0.02, 0.24, 1.6, 0.12, 0.2, shade(color, 0.8), "body");
    box(faces, -0.60, L/2 - 0.10, 0.62, 0.46, 0.12, 0.15, "#fff2c4", "light");
    box(faces, 0.60, L/2 - 0.10, 0.62, 0.46, 0.12, 0.15, "#fff2c4", "light");
    box(faces, -0.58, -L/2 + 0.03, 0.66, 0.52, 0.09, 0.14, "#c22e24", "light");
    box(faces, 0.58, -L/2 + 0.03, 0.66, 0.52, 0.09, 0.14, "#c22e24", "light");
    box(faces, -1.02, 1.02, bodyTop + 0.14, 0.22, 0.13, 0.15, color, "body");
    box(faces, 1.02, 1.02, bodyTop + 0.14, 0.22, 0.13, 0.15, color, "body");
    [-0.35, 0.55].forEach(function (hy) {
      box(faces, -0.95, hy, 0.78, 0.03, 0.22, 0.045, shade(color, 0.5), "trim");
      box(faces, 0.95, hy, 0.78, 0.03, 0.22, 0.045, shade(color, 0.5), "trim");
    });
    // wheel-arch shadow discs behind wheels
    return faces;
  }

  function wheel3d(ctx, cx, cy, cz, r, cam, W, H) {
    // tyre as projected disc + hub
    var c = project([cx, cy, cz], cam, W, H);
    var edge = project([cx, cy + r, cz], cam, W, H);
    var top = project([cx, cy, cz + r], cam, W, H);
    var rx = Math.max(4, Math.abs(edge.x - c.x) + Math.abs(edge.y - c.y) * 0.4);
    var ry = Math.max(4, Math.abs(top.y - c.y));
    ctx.fillStyle = "#121315";
    ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#aab2bb";
    ctx.beginPath(); ctx.ellipse(c.x, c.y, rx * 0.45, ry * 0.45, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#6d757e"; ctx.lineWidth = Math.max(2, rx * 0.14);
    for (var sp2 = 0; sp2 < 5; sp2++) {
      var ang = sp2 / 5 * Math.PI * 2 + 0.5;
      ctx.beginPath(); ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x + Math.cos(ang) * rx * 0.42, c.y + Math.sin(ang) * ry * 0.42);
      ctx.stroke();
    }
    ctx.fillStyle = "#3a3f45";
    ctx.beginPath(); ctx.ellipse(c.x, c.y, rx * 0.16, ry * 0.16, 0, 0, 7); ctx.fill();
    return c.depth;
  }


  function cone(faces, cx, cy, color) {
    box(faces, cx, cy, 0, 0.42, 0.42, 0.05, shade(color, 0.8), "obstacle");
    var seg = 10;
    for (var i = 0; i < seg; i++) {
      var a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      faces.push({ pts: [[cx + Math.cos(a0) * 0.20, cy + Math.sin(a0) * 0.20, 0.05],
                         [cx + Math.cos(a1) * 0.20, cy + Math.sin(a1) * 0.20, 0.05],
                         [cx, cy, 0.72]], color: color, kind: "obstacle" });
      // white reflective band
      faces.push({ pts: [[cx + Math.cos(a0) * 0.135, cy + Math.sin(a0) * 0.135, 0.30],
                         [cx + Math.cos(a1) * 0.135, cy + Math.sin(a1) * 0.135, 0.30],
                         [cx + Math.cos(a1) * 0.095, cy + Math.sin(a1) * 0.095, 0.45],
                         [cx + Math.cos(a0) * 0.095, cy + Math.sin(a0) * 0.095, 0.45]],
                   color: "#f2f2ee", kind: "obstacle" });
    }
  }

  function tree3d(faces, cx, cy, s) {
    box(faces, cx, cy, 0, 0.16 * s, 0.16 * s, 1.1 * s, "#4a3826", "tree");
    var seg = 8;
    for (var i = 0; i < seg; i++) {
      var a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      faces.push({ pts: [[cx + Math.cos(a0) * 0.85 * s, cy + Math.sin(a0) * 0.85 * s, 1.0 * s],
                         [cx + Math.cos(a1) * 0.85 * s, cy + Math.sin(a1) * 0.85 * s, 1.0 * s],
                         [cx, cy, 2.6 * s]], color: i % 2 ? "#386f3d" : "#2e5d33", kind: "tree" });
    }
  }

  // opts: {type,color,yaw,pitch,distances:{zone:m}, warningLevel:fn}
  function draw3D(ctx, W, H, opts) {
    var cam = { yaw: opts.yaw || 0.7, pitch: opts.pitch || 0.52, scale: Math.min(W, H) * 0.108 };
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#8fb8dc"); sky.addColorStop(0.45, "#d7e6ef"); sky.addColorStop(0.46, "#6d7c5e");
    sky.addColorStop(1, "#4c5a42");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    var faces = [];
    // asphalt pad 13x13 with parking bay
    box(faces, 0, 0, -0.06, 13, 13, 0.06, "#383c42", "ground");
    // bay lines as thin boxes
    [[-1.5, 0, 0.09, 7.5], [1.5, 0, 0.09, 7.5]].forEach(function (ln) {
      box(faces, ln[0], ln[1], 0.001, ln[2], ln[3], 0.012, "#e8e8e2", "line");
    });
    box(faces, 0, 3.75, 0.001, 3.1, 0.09, 0.012, "#e8e8e2", "line");

    // obstacle blocks at zone distances
    var zonePos = { front: [0, 1], frontRight: [0.72, 0.72], right: [1, 0],
                    rearRight: [0.72, -0.72], rear: [0, -1], rearLeft: [-0.72, -0.72],
                    left: [-1, 0], frontLeft: [-0.72, 0.72] };
    var d = opts.distances || {};
    var obstacleMarks = [];
    Object.keys(zonePos).forEach(function (z) {
      var dist = d[z];
      if (dist === null || dist === undefined) return;
      var base = Math.abs(zonePos[z][0]) > 0.9 ? 1.0 : Math.abs(zonePos[z][1]) > 0.9 ? 2.35 : 1.9;
      var r = base + Math.min(dist, 3.2);
      var lv = opts.warningLevel ? opts.warningLevel(dist) : 0;
      var col = ["#5d6b7a", "#c9a13c", "#d96f35", "#c22e24"][lv];
      obstacleMarks.push({ x: zonePos[z][0] * r, y: zonePos[z][1] * r, col: col, dist: dist });
    });


    faces = faces.concat(carFaces(opts.type || "suv", opts.color || "#8a929c"));

    var light = [0.45, 0.55, 0.75];
    var groundFaces = faces.filter(function (f) { return f.kind === "ground" || f.kind === "line"; });
    var restFaces = faces.filter(function (f) { return f.kind !== "ground" && f.kind !== "line"; });
    var drawn = groundFaces.concat(restFaces).map(function (f) {
      var pts = f.pts.map(function (p) { return project(p, cam, W, H); });
      var depth = pts.reduce(function (s, p) { return s + p.depth; }, 0) / pts.length;
      var n = faceNormal(f.pts);
      var diff = Math.abs(n[0] * light[0] + n[1] * light[1] + n[2] * light[2]);
      return { pts: pts, depth: depth, color: f.color, kind: f.kind, shadeF: 0.55 + diff * 0.65 };
    }); 
    var groundDrawn = drawn.slice(0, groundFaces.length);
    var restDrawn = drawn.slice(groundFaces.length)
      .sort(function (a, b) { return b.depth - a.depth; }); // far first
    drawn = groundDrawn.concat(restDrawn);

    // car shadow
    var sh = project([0.25, -0.2, 0.01], cam, W, H);
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.beginPath(); ctx.ellipse(sh.x, sh.y, cam.scale * 1.35, cam.scale * 0.62, 0, 0, 7); ctx.fill();

    var drawFace = function (f) {
      ctx.beginPath();
      f.pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.closePath();
      ctx.fillStyle = f.kind === "glass"
        ? shade("#3d5a70", f.shadeF + 0.35)
        : shade(f.color[0] === "#" ? f.color : "#888888", f.shadeF);
      if (f.color[0] !== "#") ctx.fillStyle = f.color;
      ctx.fill();
      if (f.kind === "body" || f.kind === "glass") {
        ctx.strokeStyle = "rgba(0,0,0,.22)"; ctx.lineWidth = 1; ctx.stroke();
      }
    };
    groundDrawn.forEach(drawFace);

    // Real surroundings: stitched camera texture mapped onto the ground plane.
    if (opts.groundTexture) {
      var tex = opts.groundTexture;
      var gx0 = -3.2, gx1 = 3.2, gy0 = -3.7, gy1 = 3.7, cells = 14;
      for (var ix = 0; ix < cells; ix++) for (var iy = 0; iy < cells; iy++) {
        var wx0 = gx0 + (gx1 - gx0) * ix / cells, wx1 = gx0 + (gx1 - gx0) * (ix + 1) / cells;
        var wy0 = gy0 + (gy1 - gy0) * iy / cells, wy1 = gy0 + (gy1 - gy0) * (iy + 1) / cells;
        var corners = [[wx0, wy1], [wx1, wy1], [wx1, wy0], [wx0, wy0]];
        var uvs = [[ix / cells, iy / cells], [(ix + 1) / cells, iy / cells],
                   [(ix + 1) / cells, (iy + 1) / cells], [ix / cells, (iy + 1) / cells]];
        [[0, 1, 2], [0, 2, 3]].forEach(function (tri) {
          var p0 = project([corners[tri[0]][0], corners[tri[0]][1], 0.01], cam, W, H);
          var p1 = project([corners[tri[1]][0], corners[tri[1]][1], 0.01], cam, W, H);
          var p2 = project([corners[tri[2]][0], corners[tri[2]][1], 0.01], cam, W, H);
          var u0 = uvs[tri[0]][0] * tex.width, v0 = uvs[tri[0]][1] * tex.height;
          var u1 = uvs[tri[1]][0] * tex.width, v1 = uvs[tri[1]][1] * tex.height;
          var u2 = uvs[tri[2]][0] * tex.width, v2 = uvs[tri[2]][1] * tex.height;
          var den = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
          if (!den) return;
          ctx.save();
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
          ctx.closePath(); ctx.clip();
          ctx.transform((p1.x - p0.x) / den * (v2 - v0) - (p2.x - p0.x) / den * (v1 - v0),
                        (p1.y - p0.y) / den * (v2 - v0) - (p2.y - p0.y) / den * (v1 - v0),
                        -(p1.x - p0.x) / den * (u2 - u0) + (p2.x - p0.x) / den * (u1 - u0),
                        -(p1.y - p0.y) / den * (u2 - u0) + (p2.y - p0.y) / den * (u1 - u0),
                        p0.x, p0.y);
          ctx.translate(-u0, -v0);
          ctx.drawImage(tex, 0, 0);
          ctx.restore();
        });
      }
    }
    // obstacle distance rings + labels on the ground (sensor data, not scenery)
    obstacleMarks.forEach(function (m) {
      var c = project([m.x, m.y, 0.02], cam, W, H);
      ctx.strokeStyle = m.col; ctx.lineWidth = 3;
      ctx.beginPath();
      for (var a = 0; a <= 24; a++) {
        var ang = a / 24 * Math.PI * 2;
        var pp = project([m.x + Math.cos(ang) * 0.32, m.y + Math.sin(ang) * 0.32, 0.02], cam, W, H);
        if (a === 0) ctx.moveTo(pp.x, pp.y); else ctx.lineTo(pp.x, pp.y);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(10,14,20,.78)";
      var txt = m.dist.toFixed(1) + " m";
      ctx.font = "bold 13px system-ui"; ctx.textAlign = "center";
      var tw = ctx.measureText(txt).width + 12;
      ctx.fillRect(c.x - tw / 2, c.y - 26, tw, 18);
      ctx.fillStyle = "#fff"; ctx.fillText(txt, c.x, c.y - 13);
    });

    // wheels under bodywork so far wheels hide behind the car
    var L = opts.type === "van" ? 5.0 : 4.6;
    [[-0.95, L/2 - 0.95], [0.95, L/2 - 0.95], [-0.95, -L/2 + 0.95], [0.95, -L/2 + 0.95]]
      .forEach(function (wp) { wheel3d(ctx, wp[0], wp[1], 0.34, 0.34, cam, W, H); });
    restDrawn.forEach(drawFace);
  }

  var api = { drawGround: drawGround, drawCarTop: drawCarTop, drawScene: drawScene, draw3D: draw3D, shade: shade };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.Car360Render = api;
})(typeof window !== "undefined" ? window : globalThis);
