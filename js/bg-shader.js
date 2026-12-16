/*
 * Chinese Watercolor (Shuimo) Koi & Falling Water-Drop Pond — Layer 0 Canvas
 * Serene xuan rice-paper pond featuring:
 * - Hand-painted shuimo watercolor Koi fish (Kohaku, Sumi-Sanke, Yamabuki, Ink-Jade)
 *   with smooth sinuous spines, gossamer fins, dorsal ridge, barbels, and depth shadows
 * - Falling water droplets biased toward visible open water that strike with a pearl
 *   splash and bloom into multi-ring concentric water-surface ripples
 * - Organic scalloped watercolor lotus pads with curved veins & layered lotus blossom
 * - Click-to-ripple interaction, tab-visibility pause, and reduced-motion support
 */
(function () {
  var canvas = document.getElementById("bg-shader");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var w = 1, h = 1;
  var rafId = 0;
  var lastTime = performance.now();
  var nextDropAt = performance.now() + 700;
  var lastMoveRipple = 0;

  var drops = [];   // falling water droplets before hitting surface
  var ripples = []; // expanding concentric rings on water surface

  // Chinese shuimo watercolor Koi (Kohaku, Sumi-Sanke, Yamabuki Gold, Ink-Jade)
  var KOI_SPECS = [
    {
      // Classic Kohaku: warm ivory body with rich cinnabar-vermilion head crown & saddles
      x: 0.72, y: 0.27, ang: 2.86, spd: 20, scale: 1.18,
      base: "#efe9dc",
      patch1: "#c44532",
      patch2: "#b43a28",
      fin: "rgba(218, 128, 108, 0.34)",
      dorsal: "rgba(182, 68, 50, 0.42)",
      outline: "rgba(116, 46, 36, 0.22)",
      phase: 0.0, turnFreq: 0.21
    },
    {
      // Sumi-Sanke: misty sumi charcoal body with cinnabar shoulder & pale ink highlights
      x: 0.075, y: 0.56, ang: -1.12, spd: 18, scale: 1.04,
      base: "#3c4743",
      patch1: "#c8523d",
      patch2: "#242c29",
      fin: "rgba(74, 88, 82, 0.30)",
      dorsal: "rgba(38, 46, 43, 0.45)",
      outline: "rgba(26, 34, 31, 0.24)",
      phase: 2.1, turnFreq: 0.18
    },
    {
      // Yamabuki Gold: warm amber-ochre brush Koi with luminous cream fins
      x: 0.915, y: 0.62, ang: -1.96, spd: 19, scale: 1.10,
      base: "#d49752",
      patch1: "#b8682e",
      patch2: "#f5efe1",
      fin: "rgba(214, 158, 92, 0.34)",
      dorsal: "rgba(176, 108, 46, 0.40)",
      outline: "rgba(128, 78, 34, 0.20)",
      phase: 4.0, turnFreq: 0.23
    },
    {
      // Ink-Jade Shuimo Koi: pale celadon-charcoal ink wash
      x: 0.52, y: 0.14, ang: 0.14, spd: 15, scale: 0.90,
      base: "#5b6c65",
      patch1: "#333f3b",
      patch2: "#e6e2d5",
      fin: "rgba(96, 114, 106, 0.28)",
      dorsal: "rgba(52, 64, 60, 0.38)",
      outline: "rgba(42, 54, 50, 0.20)",
      phase: 1.3, turnFreq: 0.16
    }
  ];

  var koiList = KOI_SPECS.map(function (s) {
    return {
      x: s.x,
      y: s.y,
      ang: s.ang,
      spd: s.spd,
      scale: s.scale,
      base: s.base,
      patch1: s.patch1,
      patch2: s.patch2,
      fin: s.fin,
      dorsal: s.dorsal,
      outline: s.outline,
      phase: s.phase,
      turnFreq: s.turnFreq,
      tailPhase: s.phase
    };
  });

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(1, window.innerWidth);
    h = Math.max(1, window.innerHeight);
    var cw = Math.floor(w * dpr);
    var ch = Math.floor(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Pick a target mostly in open pond water (hero right, left/right gutters, card edges)
  function pickOpenWaterPoint() {
    var roll = Math.random();
    if (roll < 0.28) {
      // Upper-right calm pond beside hero stats
      return { x: (0.56 + Math.random() * 0.34) * w, y: (0.12 + Math.random() * 0.24) * h };
    }
    if (roll < 0.52) {
      // Left pond margin
      return { x: (0.04 + Math.random() * 0.085) * w, y: (0.34 + Math.random() * 0.54) * h };
    }
    if (roll < 0.76) {
      // Right pond margin
      return { x: (0.875 + Math.random() * 0.085) * w, y: (0.32 + Math.random() * 0.54) * h };
    }
    // Anywhere across the pond (ripples emerge gracefully from behind frosted cards)
    return { x: (0.12 + Math.random() * 0.76) * w, y: (0.14 + Math.random() * 0.76) * h };
  }

  function spawnFallingDrop(now, targetX, targetY) {
    var pt = (typeof targetX === "number" && typeof targetY === "number")
      ? { x: targetX, y: targetY }
      : pickOpenWaterPoint();
    drops.push({
      x: pt.x,
      y: pt.y - (115 + Math.random() * 95),
      targetY: pt.y,
      vy: 215 + Math.random() * 75,
      born: now
    });
  }

  function spawnRipple(x, y, now, strength) {
    if (ripples.length > 16) ripples.shift();
    ripples.push({
      x: x,
      y: y,
      born: now,
      dur: 4600 + Math.random() * 1400,
      maxR: (strength || 1) * (84 + Math.random() * 54),
      rings: 3
    });
  }

  // Gentle interactive ripples on click or slow pointer glide
  window.addEventListener("pointerdown", function (e) {
    if (reducedMotion) return;
    if (e.target && e.target.closest && e.target.closest("a, button, .modal-dialog")) return;
    spawnRipple(e.clientX, e.clientY, performance.now(), 1.25);
  }, { passive: true });

  window.addEventListener("pointermove", function (e) {
    if (reducedMotion) return;
    var now = performance.now();
    if (now - lastMoveRipple > 1150) {
      lastMoveRipple = now;
      spawnRipple(e.clientX, e.clientY, now, 0.72);
    }
  }, { passive: true });

  window.addEventListener("resize", function () {
    resize();
    if (reducedMotion) drawFrame(performance.now(), 0);
  }, { passive: true });

  // Soft xuan rice-paper base + celadon & warm tea watercolor washes
  function drawPaperPond() {
    var bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#f4f1e8");
    bg.addColorStop(0.55, "#edf0e7");
    bg.addColorStop(1, "#e2e8de");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Soft jade-celadon watercolor wash (upper-left)
    var w1 = ctx.createRadialGradient(w * 0.14, h * 0.18, 20, w * 0.14, h * 0.18, Math.max(w, h) * 0.52);
    w1.addColorStop(0, "rgba(122, 158, 142, 0.21)");
    w1.addColorStop(0.6, "rgba(148, 174, 160, 0.08)");
    w1.addColorStop(1, "transparent");
    ctx.fillStyle = w1;
    ctx.fillRect(0, 0, w, h);

    // Warm tea-amber watercolor wash (upper-right)
    var w2 = ctx.createRadialGradient(w * 0.86, h * 0.20, 20, w * 0.86, h * 0.20, Math.max(w, h) * 0.48);
    w2.addColorStop(0, "rgba(212, 178, 128, 0.22)");
    w2.addColorStop(0.55, "rgba(204, 176, 134, 0.07)");
    w2.addColorStop(1, "transparent");
    ctx.fillStyle = w2;
    ctx.fillRect(0, 0, w, h);

    // Subtle cool ink-mist pool wash (bottom-right)
    var w3 = ctx.createRadialGradient(w * 0.68, h * 0.88, 20, w * 0.68, h * 0.88, Math.max(w, h) * 0.50);
    w3.addColorStop(0, "rgba(92, 128, 120, 0.17)");
    w3.addColorStop(1, "transparent");
    ctx.fillStyle = w3;
    ctx.fillRect(0, 0, w, h);
  }

  // Organic scalloped watercolor lotus leaf path
  function traceOrganicPadPath(r, seed) {
    var steps = 44;
    var notchHalf = 0.16;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (var i = 0; i <= steps; i++) {
      var a = notchHalf + (i / steps) * (Math.PI * 2 - notchHalf * 2);
      var wobble =
        1 +
        0.042 * Math.sin(a * 5 + seed) +
        0.024 * Math.cos(a * 9 - seed * 1.3) +
        0.015 * Math.sin(a * 3 + seed * 0.7);
      // Softly curve inward right near the notch edges
      var edgeDist = Math.min(i, steps - i);
      var notchTaper = edgeDist < 3 ? 0.86 + (edgeDist / 3) * 0.14 : 1;
      var rad = r * wobble * notchTaper;
      ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
  }

  // Hand-painted watercolor lotus pads & layered lotus blossom framing outer edges
  function drawLotusCorners(t) {
    var pads = [
      { x: w * 0.042, y: h * 0.19, r: 48, rot: 0.42, seed: 1.1, inner: "rgba(116, 148, 126, 0.15)", rim: "rgba(74, 108, 90, 0.27)" },
      { x: w * 0.036, y: h * 0.305, r: 26, rot: 2.35, seed: 2.4, inner: "rgba(126, 156, 134, 0.13)", rim: "rgba(84, 118, 98, 0.23)" },
      { x: w * 0.945, y: h * 0.22, r: 56, rot: 3.65, seed: 3.7, inner: "rgba(110, 144, 122, 0.15)", rim: "rgba(68, 104, 86, 0.27)" },
      { x: w * 0.892, y: h * 0.145, r: 28, rot: 1.15, seed: 4.9, inner: "rgba(124, 154, 132, 0.13)", rim: "rgba(82, 116, 98, 0.22)" },
      { x: w * 0.050, y: h * 0.86, r: 44, rot: 5.20, seed: 6.2, inner: "rgba(114, 144, 124, 0.14)", rim: "rgba(74, 108, 90, 0.24)" },
      { x: w * 0.942, y: h * 0.85, r: 48, rot: 2.80, seed: 7.5, inner: "rgba(108, 140, 120, 0.14)", rim: "rgba(70, 104, 88, 0.25)" }
    ];

    pads.forEach(function (pd, i) {
      var ox = Math.sin(t * 0.30 + i * 1.4) * 3.2;
      var oy = Math.cos(t * 0.24 + i * 1.1) * 2.4;
      var ang = pd.rot + Math.sin(t * 0.20 + i) * 0.03;

      // Soft submerged water shadow beneath lotus pad
      ctx.save();
      ctx.translate(pd.x + ox + 5, pd.y + oy + 8);
      ctx.rotate(ang);
      traceOrganicPadPath(pd.r * 0.98, pd.seed);
      ctx.fillStyle = "rgba(46, 68, 58, 0.045)";
      ctx.fill();
      ctx.restore();

      // Main watercolor leaf with wet-edge pooling gradient
      ctx.save();
      ctx.translate(pd.x + ox, pd.y + oy);
      ctx.rotate(ang);

      traceOrganicPadPath(pd.r, pd.seed);
      var leafGrad = ctx.createRadialGradient(-pd.r * 0.12, -pd.r * 0.12, pd.r * 0.08, 0, 0, pd.r * 1.05);
      leafGrad.addColorStop(0, pd.inner);
      leafGrad.addColorStop(0.72, pd.inner);
      leafGrad.addColorStop(1, pd.rim);
      ctx.fillStyle = leafGrad;
      ctx.fill();

      // Subtle ink-wash contour
      ctx.strokeStyle = "rgba(54, 80, 66, 0.18)";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Curved organic leaf veins
      ctx.strokeStyle = "rgba(52, 78, 64, 0.13)";
      ctx.lineWidth = 0.75;
      for (var v = 1; v <= 6; v++) {
        var va = 0.42 + (v / 7) * (Math.PI * 2 - 0.84);
        var bend = (v % 2 === 0 ? 1 : -1) * 0.14;
        var midR = pd.r * 0.48;
        var endR = pd.r * 0.85;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(
          Math.cos(va + bend) * midR,
          Math.sin(va + bend) * midR,
          Math.cos(va) * endR,
          Math.sin(va) * endR
        );
        ctx.stroke();
      }

      // Tiny dark stem hub
      ctx.fillStyle = "rgba(58, 84, 68, 0.24)";
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Layered Chinese watercolor lotus blossom near upper-right pad
    var bx = w * 0.928 + Math.sin(t * 0.30 + 2.8) * 3;
    var by = h * 0.192 + Math.cos(t * 0.24 + 2.2) * 2;
    ctx.save();
    ctx.translate(bx, by);

    // Outer blush petals (8 pointed petals)
    for (var p = 0; p < 8; p++) {
      ctx.save();
      ctx.rotate((p / 8) * Math.PI * 2 + Math.sin(t * 0.22) * 0.02);
      var pg = ctx.createLinearGradient(0, 0, 24, 0);
      pg.addColorStop(0, "rgba(248, 240, 232, 0.42)");
      pg.addColorStop(0.65, "rgba(214, 134, 122, 0.28)");
      pg.addColorStop(1, "rgba(182, 78, 66, 0.34)");
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(12, -7.2, 24, 0);
      ctx.quadraticCurveTo(12, 7.2, 0, 0);
      ctx.fill();
      ctx.restore();
    }

    // Inner rose-vermilion petals (6 smaller offset petals)
    for (var p2 = 0; p2 < 6; p2++) {
      ctx.save();
      ctx.rotate((p2 / 6) * Math.PI * 2 + 0.32 + Math.sin(t * 0.22) * 0.02);
      var pg2 = ctx.createLinearGradient(0, 0, 16, 0);
      pg2.addColorStop(0, "rgba(252, 244, 234, 0.45)");
      pg2.addColorStop(1, "rgba(188, 76, 62, 0.36)");
      ctx.fillStyle = pg2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(8, -5.2, 16.5, 0);
      ctx.quadraticCurveTo(8, 5.2, 0, 0);
      ctx.fill();
      ctx.restore();
    }

    // Warm golden lotus stamen heart
    ctx.fillStyle = "rgba(216, 168, 78, 0.56)";
    ctx.beginPath();
    ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(166, 114, 38, 0.45)";
    for (var st = 0; st < 6; st++) {
      var sa = (st / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(sa) * 5.6, Math.sin(sa) * 5.6, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Smooth curve through an array of {x, y} points using quadratic midpoints
  function traceSmoothCurve(points, moveFirst) {
    if (moveFirst) ctx.moveTo(points[0].x, points[0].y);
    else ctx.lineTo(points[0].x, points[0].y);
    for (var i = 1; i < points.length - 1; i++) {
      var mx = (points[i].x + points[i + 1].x) * 0.5;
      var my = (points[i].y + points[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(points[i].x, points[i].y, mx, my);
    }
    var last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  }

  // Draw one hand-painted watercolor Koi with sinuous spine, gossamer fins, markings, and shadow
  function drawKoi(k, dt, t) {
    if (!reducedMotion && dt > 0) {
      k.ang += Math.sin(t * k.turnFreq + k.phase) * 0.32 * dt;
      k.tailPhase += dt * (2.5 + k.spd * 0.042);

      var px = k.x * w + Math.cos(k.ang) * k.spd * dt;
      var py = k.y * h + Math.sin(k.ang) * k.spd * dt;

      var margin = 135;
      if (px < -margin) px = w + margin;
      if (px > w + margin) px = -margin;
      if (py < -margin) py = h + margin;
      if (py > h + margin) py = -margin;
      k.x = px / w;
      k.y = py / h;
    }

    var cx = k.x * w;
    var cy = k.y * h;
    var s = k.scale;

    function renderFish(isShadow) {
      ctx.save();
      ctx.translate(cx + (isShadow ? 12 * s : 0), cy + (isShadow ? 16 * s : 0));
      ctx.rotate(k.ang);
      ctx.scale(s, s);

      // 9-segment graceful sinuous spine (elongated authentic Koi silhouette)
      var segLen = 8.2;
      var radii = [6.2, 9.5, 10.2, 9.0, 7.2, 5.2, 3.5, 2.1, 1.1];
      var pts = [];
      for (var i = 0; i < radii.length; i++) {
        var wave = Math.sin(k.tailPhase - i * 0.52) * (i * i * 0.22);
        pts.push({ x: 24 - i * segLen, y: wave, r: radii[i] });
      }

      // Swept translucent pectoral fins fanning at shoulders (segment 1-2)
      var p1 = pts[1];
      var finSweep = Math.sin(k.tailPhase - 0.5) * 0.14;
      [-1, 1].forEach(function (side) {
        ctx.save();
        ctx.translate(p1.x - 1, p1.y + side * 6.5);
        ctx.rotate(side * (0.58 + finSweep));
        ctx.fillStyle = isShadow ? "rgba(38, 52, 46, 0.045)" : k.fin;
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.quadraticCurveTo(-4, side * 14, -18, side * 13);
        ctx.quadraticCurveTo(-15, side * 4, -4, side * 1);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });

      // Delicate smaller ventral fins further back (segment 4)
      var p4 = pts[4];
      [-1, 1].forEach(function (side) {
        ctx.save();
        ctx.translate(p4.x, p4.y + side * 4.5);
        ctx.rotate(side * (0.72 + finSweep * 0.8));
        ctx.fillStyle = isShadow ? "rgba(38, 52, 46, 0.035)" : k.fin;
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.quadraticCurveTo(-4, side * 8.5, -11, side * 7.5);
        ctx.quadraticCurveTo(-8, side * 2, -2, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });

      // Flowing translucent twin-lobed gossamer veil tail
      var tailBase = pts[pts.length - 1];
      var tailSwing = Math.sin(k.tailPhase - 3.8) * 11.5;
      var tailMid = tailSwing * 0.55;
      ctx.fillStyle = isShadow ? "rgba(38, 52, 46, 0.055)" : k.fin;
      ctx.beginPath();
      ctx.moveTo(tailBase.x + 2, tailBase.y);
      ctx.quadraticCurveTo(tailBase.x - 12, tailBase.y + tailMid - 12, tailBase.x - 30, tailBase.y + tailSwing - 15);
      ctx.quadraticCurveTo(tailBase.x - 18, tailBase.y + tailMid, tailBase.x - 29, tailBase.y + tailSwing + 15);
      ctx.quadraticCurveTo(tailBase.x - 12, tailBase.y + tailMid + 12, tailBase.x + 2, tailBase.y);
      ctx.closePath();
      ctx.fill();

      // Build smooth left & right body contour arrays
      var leftPts = [{ x: pts[0].x + 7.5, y: pts[0].y }];
      var rightPts = [];
      for (var j = 0; j < pts.length; j++) {
        leftPts.push({ x: pts[j].x, y: pts[j].y - pts[j].r });
      }
      for (var j2 = pts.length - 1; j2 >= 0; j2--) {
        rightPts.push({ x: pts[j2].x, y: pts[j2].y + pts[j2].r });
      }
      rightPts.push({ x: pts[0].x + 7.5, y: pts[0].y });

      ctx.beginPath();
      traceSmoothCurve(leftPts, true);
      traceSmoothCurve(rightPts, false);
      ctx.closePath();

      if (isShadow) {
        ctx.fillStyle = "rgba(36, 52, 46, 0.068)";
        ctx.fill();
      } else {
        // Base watercolor ink fill
        ctx.globalAlpha = 0.64;
        ctx.fillStyle = k.base;
        ctx.fill();

        // Clip inside body to paint organic shuimo Kohaku/Sanke markings cleanly
        ctx.save();
        ctx.clip();

        // Tancho / head crown & shoulder brush blotch
        ctx.globalAlpha = 0.62;
        ctx.fillStyle = k.patch1;
        ctx.beginPath();
        ctx.ellipse(pts[0].x + 1, pts[0].y, 7.2, 5.0, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.56;
        ctx.beginPath();
        ctx.ellipse(pts[2].x - 1, pts[2].y - 1.5, 11.5, 6.8, -0.15, 0, Math.PI * 2);
        ctx.fill();

        // Secondary rear saddle patch
        ctx.globalAlpha = 0.50;
        ctx.fillStyle = k.patch2;
        ctx.beginPath();
        ctx.ellipse(pts[5].x, pts[5].y + 1, 8.2, 4.6, 0.12, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Delicate brush outline around body
        ctx.globalAlpha = 1;
        ctx.strokeStyle = k.outline;
        ctx.lineWidth = 0.75;
        ctx.stroke();

        // Subtle curved dorsal fin brush stroke along spine (segments 2 -> 6)
        ctx.strokeStyle = k.dorsal;
        ctx.lineWidth = 2.0;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(pts[2].x, pts[2].y);
        ctx.quadraticCurveTo(pts[4].x, pts[4].y + Math.sin(k.tailPhase - 2.0) * 2.2, pts[6].x, pts[6].y);
        ctx.stroke();

        // Tiny sumi-ink eyes & delicate Koi barbels near snout
        ctx.fillStyle = "rgba(28, 34, 32, 0.62)";
        ctx.beginPath();
        ctx.arc(pts[0].x + 2.2, pts[0].y - 4.3, 1.15, 0, Math.PI * 2);
        ctx.arc(pts[0].x + 2.2, pts[0].y + 4.3, 1.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = k.outline;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(pts[0].x + 6.4, pts[0].y - 2.2);
        ctx.quadraticCurveTo(pts[0].x + 10.5, pts[0].y - 5.2, pts[0].x + 8.5, pts[0].y - 8.2);
        ctx.moveTo(pts[0].x + 6.4, pts[0].y + 2.2);
        ctx.quadraticCurveTo(pts[0].x + 10.5, pts[0].y + 5.2, pts[0].x + 8.5, pts[0].y + 8.2);
        ctx.stroke();
      }

      ctx.restore();
    }

    renderFish(true);
    renderFish(false);
  }

  // Draw falling water droplets + surface splash crown + concentric water ripples
  function drawDropsAndRipples(dt, now) {
    if (!reducedMotion && now >= nextDropAt) {
      spawnFallingDrop(now);
      nextDropAt = now + 900 + Math.random() * 1150;
    }

    // Update & render falling water droplets
    var nextDrops = [];
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      d.y += d.vy * dt;
      if (d.y >= d.targetY) {
        spawnRipple(d.x, d.targetY, now, 1.0);
        continue;
      }
      nextDrops.push(d);

      var prog = 1 - Math.max(0, (d.targetY - d.y) / 180);
      var alphaTip = 0.28 + prog * 0.30;
      var grad = ctx.createLinearGradient(d.x, d.y - 30, d.x, d.y);
      grad.addColorStop(0, "rgba(62, 98, 88, 0)");
      grad.addColorStop(1, "rgba(62, 98, 88, " + alphaTip.toFixed(3) + ")");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(d.x, d.y - 30);
      ctx.lineTo(d.x, d.y);
      ctx.stroke();

      // Glistening falling water bead
      ctx.fillStyle = "rgba(66, 104, 94, " + (alphaTip * 0.9).toFixed(3) + ")";
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, 1.8, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(255, 253, 248, 0.72)";
      ctx.beginPath();
      ctx.arc(d.x - 0.5, d.y - 0.6, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    drops = nextDrops;

    // Update & render expanding concentric water-surface ripples
    var nextRipples = [];
    for (var rIdx = 0; rIdx < ripples.length; rIdx++) {
      var rp = ripples[rIdx];
      var age = now - rp.born;
      if (age >= rp.dur) continue;
      nextRipples.push(rp);

      var p = age / rp.dur;
      var ease = 1 - Math.pow(1 - p, 2.25);
      var baseRad = ease * rp.maxR;
      var fade = Math.pow(1 - p, 1.3);

      // Brief surface rebound droplet crown immediately after drop impact
      if (p < 0.09) {
        var crownT = p / 0.09;
        var bounceY = rp.y - Math.sin(crownT * Math.PI) * 9;
        ctx.fillStyle = "rgba(74, 110, 98, " + ((1 - crownT) * 0.45).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(rp.x, bounceY, 2.0 * (1 - crownT * 0.5), 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255, 253, 248, " + ((1 - crownT) * 0.80).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, 3.2 * (1 - crownT), 0, Math.PI * 2);
        ctx.fill();
      }

      for (var ring = 0; ring < rp.rings; ring++) {
        var rad = baseRad - ring * 15;
        if (rad <= 2) continue;
        var ringAlpha = fade * (ring === 0 ? 0.40 : ring === 1 ? 0.24 : 0.13);

        // Outer sumi-celadon water ring
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rad, rad * 0.66, 0, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(56, 88, 78, " + ringAlpha.toFixed(3) + ")";
        ctx.lineWidth = ring === 0 ? 1.35 : ring === 1 ? 1.0 : 0.75;
        ctx.stroke();

        // Sunlit warm rice-paper highlight along inner water crest
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y + 1, Math.max(1, rad - 1.6), Math.max(1, rad * 0.66 - 1.1), 0, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 253, 246, " + (ringAlpha * 0.78).toFixed(3) + ")";
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }
    }
    ripples = nextRipples;
  }

  function drawFrame(now, dt) {
    var t = now * 0.001;
    drawPaperPond();
    for (var i = 0; i < koiList.length; i++) {
      drawKoi(koiList[i], dt, t);
    }
    drawDropsAndRipples(dt, now);
    drawLotusCorners(t);
  }

  function loop(now) {
    var dt = Math.min(0.05, Math.max(0, (now - lastTime) * 0.001));
    lastTime = now;
    resize();
    drawFrame(now, dt);
    if (!reducedMotion && !document.hidden) {
      rafId = window.requestAnimationFrame(loop);
    }
  }

  document.addEventListener("visibilitychange", function () {
    if (reducedMotion) return;
    if (document.hidden) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!rafId) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(loop);
    }
  });

  resize();
  // Seed initial ripples & a visible falling water droplet in open pond margins
  var t0 = performance.now();
  spawnRipple(w * 0.80, h * 0.34, t0 - 1100, 1.05);
  spawnRipple(w * 0.085, h * 0.45, t0 - 1900, 0.95);
  spawnRipple(w * 0.91, h * 0.56, t0 - 650, 0.90);
  spawnFallingDrop(t0, w * 0.65, h * 0.24);
  drawFrame(t0, 0);
  if (!reducedMotion) {
    rafId = window.requestAnimationFrame(loop);
  }
})();
