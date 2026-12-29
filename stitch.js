// Stailla Car360 — calibration + bird-view stitching (Slice 3).
// Each camera is warped onto the ground plane with a homography solved
// from 4 calibration points (ground markers the installer clicks in the
// camera image, matched to known positions around the car).
// Fisheye undistortion: radial model r' = r(1 + k r^2), k adjustable
// per install (slider in calibration panel, stored in localStorage).
// Flat-ground assumption remains, as in OEM surround view.
(function (root) {
  "use strict";

  // Solve 8x8 linear system by Gaussian elimination.
  function solve(A, b) {
    var n = b.length, M = A.map(function (row, i) { return row.concat([b[i]]); });
    for (var col = 0; col < n; col++) {
      var piv = col;
      for (var r = col + 1; r < n; r++)
        if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      if (Math.abs(M[piv][col]) < 1e-12) return null;
      var tmp = M[col]; M[col] = M[piv]; M[piv] = tmp;
      for (var r2 = 0; r2 < n; r2++) {
        if (r2 === col) continue;
        var f = M[r2][col] / M[col][col];
        for (var c = col; c <= n; c++) M[r2][c] -= f * M[col][c];
      }
    }
    return M.map(function (row, i) { return row[n] / row[i]; });
  }

  // src/dst: arrays of 4 {x,y}. Returns 3x3 homography as [9] (h33=1) or null.
  function homography(src, dst) {
    if (!src || !dst || src.length !== 4 || dst.length !== 4) return null;
    var A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var x = src[i].x, y = src[i].y, u = dst[i].x, v = dst[i].y;
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    var h = solve(A, b);
    return h ? h.concat([1]) : null;
  }

  function applyH(H, x, y) {
    var w = H[6] * x + H[7] * y + H[8];
    return { x: (H[0] * x + H[1] * y + H[2]) / w,
             y: (H[3] * x + H[4] * y + H[5]) / w };
  }

  // Warp an image/video onto ctx through H by subdividing into a grid of
  // triangles, each drawn with an affine transform (canvas has no native
  // perspective warp). grid 12x9 is a good quality/speed balance.
  var fisheyeK = 0;
  function setFisheye(k) { fisheyeK = k || 0; }
  function undistort(x, y, w, h) {
    if (!fisheyeK) return { x: x, y: y };
    var cx = w / 2, cy = h / 2;
    var dx = (x - cx) / cx, dy = (y - cy) / cy;
    var r2 = dx * dx + dy * dy;
    var f = 1 + fisheyeK * r2;
    return { x: cx + dx * f * cx, y: cy + dy * f * cy };
  }

  function drawWarped(ctx, img, imgW, imgH, H, gridX, gridY) {
    gridX = gridX || 16; gridY = gridY || 12;
    var pts = [];
    for (var gy = 0; gy <= gridY; gy++) {
      pts.push([]);
      for (var gx = 0; gx <= gridX; gx++) {
        var u = undistort(gx / gridX * imgW, gy / gridY * imgH, imgW, imgH);
        pts[gy].push(applyH(H, u.x, u.y));
      }
    }
    for (var y = 0; y < gridY; y++)
      for (var x = 0; x < gridX; x++) {
        var sx = x / gridX * imgW, sy = y / gridY * imgH;
        var sw = imgW / gridX, sh = imgH / gridY;
        tri(ctx, img, sx, sy, sx + sw, sy, sx, sy + sh,
            pts[y][x], pts[y][x + 1], pts[y + 1][x]);
        tri(ctx, img, sx + sw, sy, sx + sw, sy + sh, sx, sy + sh,
            pts[y][x + 1], pts[y + 1][x + 1], pts[y + 1][x]);
      }
  }

  function tri(ctx, img, x0, y0, x1, y1, x2, y2, p0, p1, p2) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
    ctx.closePath(); ctx.clip();
    // Solve affine mapping src triangle -> dst triangle.
    var m = affine(x0, y0, x1, y1, x2, y2, p0, p1, p2);
    if (m) {
      ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
      ctx.drawImage(img, 0, 0);
    }
    ctx.restore();
  }

  function affine(x0, y0, x1, y1, x2, y2, p0, p1, p2) {
    var det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(det) < 1e-9) return null;
    var a = ((p1.x - p0.x) * (y2 - y0) - (p2.x - p0.x) * (y1 - y0)) / det;
    var b = ((p2.x - p0.x) * (x1 - x0) - (p1.x - p0.x) * (x2 - x0)) / det;
    var c = ((p1.y - p0.y) * (y2 - y0) - (p2.y - p0.y) * (y1 - y0)) / det;
    var d = ((p2.y - p0.y) * (x1 - x0) - (p1.y - p0.y) * (x2 - x0)) / det;
    return [a, c, b, d, p0.x - a * x0 - b * y0, p0.y - c * x0 - d * y0];
  }

  // Default ground rectangles (bird-view canvas coords) each camera covers.
  // Car occupies roughly x 376..504, y 185..435 on the 880x620 canvas.
  function defaultDst(slot) {
    switch (slot) {
      case "front": return [{x:190,y:20},{x:690,y:20},{x:560,y:200},{x:320,y:200}];
      case "rear":  return [{x:320,y:420},{x:560,y:420},{x:690,y:600},{x:190,y:600}];
      case "left":  return [{x:190,y:20},{x:376,y:185},{x:376,y:435},{x:190,y:600}];
      case "right": return [{x:504,y:185},{x:690,y:20},{x:690,y:600},{x:504,y:435}];
    }
    return null;
  }

  // Default source points (fractions of frame) before calibration.
  function defaultSrc() {
    return [{x:0.08,y:0.25},{x:0.92,y:0.25},{x:0.78,y:0.95},{x:0.22,y:0.95}];
  }

  // Feathered warp: render to temp canvas, fade alpha at destination
  // edges so neighbouring cameras blend at seams instead of hard lines.
  var featherTmp = null;
  function drawWarpedFeathered(ctx, img, imgW, imgH, H, dst, feather) {
    feather = feather || 46;
    var W = ctx.canvas.width, Hh = ctx.canvas.height;
    if (typeof document === "undefined") {
      drawWarped(ctx, img, imgW, imgH, H); return;
    }
    if (!featherTmp) featherTmp = document.createElement("canvas");
    featherTmp.width = W; featherTmp.height = Hh;
    var tctx = featherTmp.getContext("2d");
    tctx.clearRect(0, 0, W, Hh);
    drawWarped(tctx, img, imgW, imgH, H);
    // alpha mask: 1 inside dst shrunk by feather, 0 at dst edge.
    var xs = dst.map(function (p) { return p.x; });
    var ys = dst.map(function (p) { return p.y; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    tctx.globalCompositeOperation = "destination-in";
    function grad(xa, ya, xb, yb) {
      var g = tctx.createLinearGradient(xa, ya, xb, yb);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,1)");
      tctx.fillStyle = g; tctx.fillRect(0, 0, W, Hh);
    }
    grad(x0, 0, x0 + feather, 0);
    grad(x1, 0, x1 - feather, 0);
    grad(0, y0, 0, y0 + feather);
    grad(0, y1, 0, y1 - feather);
    tctx.globalCompositeOperation = "source-over";
    ctx.drawImage(featherTmp, 0, 0);
  }

  var api = { homography: homography, applyH: applyH, drawWarped: drawWarped,
              drawWarpedFeathered: drawWarpedFeathered,
              setFisheye: setFisheye, undistort: undistort,
              defaultDst: defaultDst, defaultSrc: defaultSrc };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.Car360Stitch = api;
})(typeof window !== "undefined" ? window : globalThis);
