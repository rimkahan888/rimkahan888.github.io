/* Misty Celadon. The paper wash is CSS, the lotus layer only repaints on
   resize, and the clear canvas between them carries the fish and rain. */
(function () {
  "use strict";
  const canvas = document.getElementById("bg-shader");
  const plants = document.querySelector(".lotus");
  const ctx = canvas.getContext("2d");
  const leaves = plants.getContext("2d");
  if (!ctx || !leaves) return;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reducedMotion = motion.matches;
  let w, h, pool, margin, heroTop, heroHeight;
  let rafId = 0, lastTime = 0, elapsed = 0, nextDropAt = 1200, lastMoveRipple = 0;
  let drops = [], ripples = [];
  const tau = Math.PI * 2;
  const { sin, cos, min, max } = Math;
  const hero = document.querySelector(".hero");
  const copy = hero.querySelector(".hero-copy");
  const stats = hero.querySelector(".hero-stats");

  function resize() {
    const dpr = min(window.devicePixelRatio || 1, 2);
    w = document.documentElement.clientWidth;
    h = window.innerHeight;
    for (const layer of [ctx, leaves]) {
      layer.canvas.width = Math.round(w * dpr);
      layer.canvas.height = Math.round(h * dpr);
      layer.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const box = hero.getBoundingClientRect();
    const text = copy.getBoundingClientRect();
    const figures = stats.getBoundingClientRect();
    const stacked = figures.top >= text.bottom;
    margin = box.left;
    heroTop = box.top + window.scrollY;
    heroHeight = box.height;
    // Swim in the negative space between the title and counters. On phones
    // the counters shift left and the pool takes the other half of the row.
    const start = stacked ? figures.right : text.right;
    const end = stacked ? min(box.right, start + 320) : figures.left;
    const width = max(1, end - start);
    const height = stacked ? figures.height + 22 : box.height - 20;
    pool = {
      x: (start + end) / 2,
      y: stacked ? figures.top + window.scrollY + figures.height / 2 : heroTop + box.height * .49,
      rx: min(width * .30, height * .45),
      ry: min(height * .295, width * .25),
      size: max(.42, min(width / 184, height / 146))
    };
    drops = [];
    ripples = [];
    spawnRipple(pool.x, pool.y, elapsed - 1300, .56);
    if (margin > 67) spawnRipple(margin * .55, h * .45, elapsed - 1850, .88);
    paintGarden();
    drawFrame(elapsed, 0);
  }

  function pickOpenWaterPoint() {
    if (margin < 68 || Math.random() < .48) {
      return {x: pool.x + (Math.random() - .5) * 2 * pool.rx, y: pool.y + (Math.random() - .5) * 2 * pool.ry};
    }
    const gap = (.22 + .58 * Math.random()) * margin;
    return {x: Math.random() < .5 ? gap : w - gap, y: (.24 + .64 * Math.random()) * h};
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
    spawnRipple(e.clientX, e.clientY, elapsed, 1.25);
  }, { passive: true });

  window.addEventListener("pointermove", function (e) {
    if (reducedMotion) return;
    var now = elapsed;
    if (now - lastMoveRipple > 1150) {
      lastMoveRipple = now;
      spawnRipple(e.clientX, e.clientY, now, 0.72);
    }
  }, { passive: true });

  // Pigment pools at the rim of each leaf. The same seed keeps the marks
  // and glints in place when a phone's browser chrome changes height.
  function paintGarden() {
    const g = leaves;
    let seed = 41;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function dot(x, y, r, color) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, r, 0, tau);
      g.fill();
    }
    function pad(x, y, radius, rotate, light) {
      g.save();
      g.translate(x, y);
      g.scale(radius, radius * .84);
      g.rotate(rotate);
      const phase = random() * tau;
      const rim = new Path2D();
      rim.moveTo(.09, 0);
      for (let i = 0; i <= 180; i++) {
        const a = .11 + i / 180 * (tau - .24);
        const r = 1 + .054 * sin(a * 5 + phase) + .026 * cos(a * 11) + .013 * sin(a * 21 + phase) + random() * .018;
        rim.lineTo(r * cos(a), r * sin(a));
      }
      rim.closePath();
      g.save();
      g.translate(.026, .11);
      g.fillStyle = "#173f3940";
      g.fill(rim);
      g.restore();
      const wash = g.createRadialGradient(-.17, .08, 0, 0, 0, 1.06);
      wash.addColorStop(0, light ? "#b2bc79e5" : "#759c74ee");
      wash.addColorStop(.53, light ? "#88a369dd" : "#4a8167dd");
      wash.addColorStop(.91, light ? "#749262e3" : "#386d61eb");
      wash.addColorStop(1, light ? "#527651ef" : "#28584deb");
      g.fillStyle = wash;
      g.fill(rim);
      g.clip(rim);
      for (let v = 0; v < 14; v++) {
        g.rotate(tau / 14);
        const bend = .074 * sin(v + phase);
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(.51, bend, 1.08, 0);
        g.strokeStyle = "#efe7ad52";
        g.lineWidth = .012;
        g.stroke();
        for (let j = 1; j <= 4; j++) {
          g.beginPath();
          g.moveTo(j * .18, bend * .44);
          g.quadraticCurveTo(j * .18 + .16, .05, j * .18 + .24, .24);
          g.strokeStyle = "#254f4438";
          g.lineWidth = .008;
          g.stroke();
        }
      }
      for (let i = 0; i < 180; i++) {
        const a = random() * tau, r = Math.sqrt(random());
        dot(cos(a) * r, sin(a) * r, .006 + random() ** 4 * .13, i % 2 ? "#173a3112" : "#f0e9a51c");
      }
      dot(0, 0, .055, "#e6d895aa");
      for (const [u, v, r] of [[-.44, .21, .069], [-.56, .1, .029], [.39, -.54, .038]]) {
        dot(u, v + .014, r, "#143d3d62");
        dot(u, v, r * .88, "#d7f2d998");
        dot(u - r * .36, v - r * .32, r * .32, "#ffffea");
      }
      g.restore();
    }
    function lotus(x, y, r, tilt) {
      g.save();
      g.translate(x, y);
      g.rotate(tilt);
      g.scale(r, r * .86);
      dot(.05, .12, .83, "#2b493b2b");
      for (let layer = 0; layer < 3; layer++) {
        const count = 11 - layer * 2;
        for (let i = 0; i < count; i++) {
          g.save();
          g.rotate(tau * (i / count + layer * .135));
          const span = (1.1 - layer * .24) * (.89 + random() * .2);
          g.scale(span, span);
          const pink = g.createLinearGradient(0, 0, 1, 0);
          pink.addColorStop(0, "#cc7367");
          pink.addColorStop(.42, "#f7c5b2");
          pink.addColorStop(.76, "#ffede0");
          pink.addColorStop(1, "#da7b83");
          g.beginPath();
          g.moveTo(0, 0);
          g.bezierCurveTo(.28, -.29, .64, -.31, 1, 0);
          g.bezierCurveTo(.61, .18, .48, .4, 0, 0);
          g.fillStyle = pink;
          g.fill();
          g.lineWidth = .016;
          g.strokeStyle = "#af4c5a66";
          g.stroke();
          g.beginPath();
          g.moveTo(.2, 0);
          g.quadraticCurveTo(.55, -.07, .97, 0);
          g.strokeStyle = "#e389794a";
          g.stroke();
          g.restore();
        }
      }
      dot(0, 0, .19, "#cf8936");
      for (let i = 0; i < 24; i++) {
        const a = tau * i / 24, d = .14 + random() * .13;
        dot(d * cos(a), d * sin(a), .038, "#ffdd78");
      }
      dot(-.018, -.02, .108, "#ffe4a2");
      g.restore();
    }
    const unit = min(1.25, margin / 155, h / 725);
    const y = heroTop + heroHeight * .35;
    const right = w - margin * .4;
    if (margin >= 68) {
      pad(-6, y + 51 * unit, 60 * unit, -.55, false);
      pad(margin * .60, y - 32 * unit, 27 * unit, 1.3, true);
      pad(margin * .26, y - 9 * unit, 55 * unit, .69, true);
      pad(margin * .49, y + 68 * unit, 18 * unit, -.83, false);
      pad(w - 11 * unit, y + 39 * unit, 57 * unit, -2.12, true);
      pad(right - 41 * unit, y - 22 * unit, 33 * unit, 1.96, true);
      pad(right + 24 * unit, y - 8 * unit, 56 * unit, -1.69, false);
      lotus(right - 7 * unit, y + 15 * unit, 38 * unit, .25);
      pad(w - 28 * unit, h - 32 * unit, 75 * unit, -2.75, false);
      pad(right - 27 * unit, h - 63 * unit, 33 * unit, 1.4, true);
      pad(12 * unit, h - 46 * unit, 54 * unit, -.71, true);
      pad(72 * unit, h - 7 * unit, 48 * unit, -1.35, false);
      lotus(45 * unit, h - 57 * unit, 27 * unit, -.07);
    } else if (w >= 690) {
      const cy = heroTop + 70;
      pad(w - 7, cy + 33, 51, -1.82, false);
      pad(w - 65, cy - 11, 31, 2.45, true);
      lotus(w - 50, cy + 22, 27, .43);
      pad(-9, heroTop + heroHeight, 28, -.55, true);
    } else {
      pad(w - 7, heroTop + 34, 30, 2.4, false);
      lotus(w - 22, heroTop + 28, 16, .5);
      pad(-9, heroTop + heroHeight, 27, -.5, true);
    }
    // Minute scattered flecks of warm pigment at the edges of the page.
    for (let i = 0; i < 130; i++) {
      const edge = margin * random();
      dot(i % 2 ? edge : w - edge, random() * h, .4 + random() ** 4 * 1.8, i % 3 ? "#ffedb990" : "#48695769");
    }
  }

  // Ivory Kohaku, ink Sanke, and a golden Yamabuki. Coordinates for the
  // markings are distances along and across the swimming spine.
  const red = "#c54728", black = "#213635";
  const kohaku = {
    base: "#fff2d9", fin: "#fff4db", edge: "#9e5940",
    marks: [[9, 0, 7, 7, red], [23, -4, 8, 7, "#de582f"], [33, 5, 11, 8, red],
            [45, -3, 7, 7, red], [61, 1, 6, 4, "#dc572e"]]
  };
  const sanke = {
    base: "#354a49", fin: "#607975", edge: "#253a35",
    marks: [[13, .4, 8, 7, "#e4ddca"], [11, 2, 5, 5, red], [23, -6, 8, 8, black],
            [33, 3, 9, 11, "#e9ddca"], [37, 4, 6, 6, "#ce5937"], [42, -5, 7, 6, black],
            [56, 2, 6, 4, "#d8d6bf"], [65, 0, 5, 5, black]]
  };
  const gold = {
    base: "#efb355", fin: "#efc37b", edge: "#95572a",
    marks: [[10, 1, 6, 5, "#ffdf8c"], [25, 5, 12, 5, "#c3722a"],
            [37, -5, 8, 7, "#ffe7a2"], [54, 1, 10, 6, "#cb7630"]]
  };

  function drawKoi(fish, x, y, heading, size, phase, bend) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading);
    ctx.scale(size, size);

    // Anchor the spine at the shoulders. The tail follows the turn with a
    // travelling wave of increasing amplitude, keeping each segment's length.
    const spine = [];
    for (let i = 0; i <= 29; i++) {
      const u = i * 4;
      const angle = bend * (u - 24) + .59 * (u / 112) ** 1.55 * sin(phase - u * .057);
      const prev = spine[i - 1];
      const c = cos(angle), s = sin(angle);
      spine.push({x: prev ? prev.x + c * 4 : -24, y: prev ? prev.y + s * 4 : 0, c, s});
    }
    function point(u, v) {
      const i = Math.floor(u / 4), a = spine[i], b = spine[i + 1], f = u / 4 - i;
      return [a.x + (b.x - a.x) * f - a.s * v, a.y + (b.y - a.y) * f + a.c * v];
    }
    function stroke(path, color, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
    function fill(path, color) {
      ctx.fillStyle = color;
      ctx.fill(path);
    }
    function dot(u, v, r, color) {
      const spot = new Path2D();
      spot.arc(...point(u, v), r, 0, tau);
      fill(spot, color);
    }

    const widths = [0, 5.7, 7.7, 8.6, 9.4, 10.5, 11, 10.9, 10.2, 9.6, 8.5, 7.6, 6.3, 5.3, 4.6, 3.7, 3.1, 2.7, 2.2, 2, 1.8];
    const body = new Path2D();
    body.moveTo(...point(0, 0));
    for (const side of [-1, 1]) {
      for (let i = 1; i < widths.length; i++) {
        const j = side < 0 ? i : widths.length - 1 - i;
        const a = point(j * 4, widths[j] * side);
        const b = point((j + side) * 4, widths[j + side] * side);
        body.quadraticCurveTo(...a, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      }
      body.lineTo(...point(side < 0 ? 80 : 0, side < 0 ? -1.8 : 0));
    }
    body.closePath();
    ctx.save();
    ctx.translate(5, 7);
    fill(body, "#203f3821");
    ctx.restore();

    // Paired fans and the two lobes of the veil tail, with tapered rays.
    for (const side of [-1, 1]) {
      const sweep = 1.8 * sin(phase - .8);
      for (const [u, v, length, span] of [[17, 7, 18, 13 + sweep], [45, 5, 12, 7], [74, 0, 38, 14]]) {
        const fin = new Path2D();
        const pt = (a, b) => point(u + a * length, side * (v + b * span));
        fin.moveTo(...pt(0, 0));
        fin.bezierCurveTo(...pt(.31, .52), ...pt(.46, 1.09), ...pt(1, 1));
        fin.bezierCurveTo(...pt(.74, .77), ...pt(.83, .28), ...pt(.35, -.04));
        fin.closePath();
        fill(fin, fish.fin + "91");
        stroke(fin, fish.edge + "67", .52);
        for (let j = 1; j < 6; j++) {
          const ray = new Path2D();
          ray.moveTo(...pt(.11, .06));
          ray.quadraticCurveTo(...pt(.48, .17 + .12 * j), ...pt(.65 + .051 * j, .16 + .145 * j));
          stroke(ray, "#fffbdd86", .54);
        }
      }
    }

    fill(body, fish.base);
    ctx.save();
    ctx.clip(body);
    for (const [u, v, rx, ry, pigment] of fish.marks) {
      const mark = new Path2D();
      for (let i = 0; i < 27; i++) {
        const a = i / 27 * tau, r = 1 + .19 * sin(4 * a + u) + .12 * cos(7 * a + v);
        mark.lineTo(...point(max(0, u + rx * r * cos(a)), v + ry * r * sin(a)));
      }
      mark.closePath();
      fill(mark, pigment);
      stroke(mark, pigment + "70", 1.7);
    }
    // Translucent scales and a soft highlight on the back.
    const scales = new Path2D();
    for (let i = 0; i < 12; i++) {
      for (let j = -2; j <= 2; j++) {
        const u = 20 + 4 * i + (j % 2) * 2, v = j * 3.8;
        scales.moveTo(...point(u, v - 1.8));
        scales.quadraticCurveTo(...point(u + 3.6, v), ...point(u, v + 1.8));
      }
    }
    stroke(scales, "#fff7dc48", .52);
    const ridge = new Path2D();
    for (let i = 5; i <= 15; i++) ridge.lineTo(spine[i].x, spine[i].y);
    stroke(ridge, "#f4e4bb68", 2.3);
    stroke(ridge, fish.edge + "96", .52);
    ctx.restore();
    stroke(body, fish.edge + "85", .65);
    for (const side of [1, -1]) {
      const gill = new Path2D();
      gill.moveTo(...point(17, 2 * side));
      gill.quadraticCurveTo(...point(17, 7 * side), ...point(13, 8 * side));
      stroke(gill, fish.edge + "a1", .63);
      dot(8.4, side * 6.2, 1.58, "#ebce99");
      dot(8.4, side * 6.2, 1.24, "#15251f");
      dot(8.05, side * 6 - .18, .42, "#fff");
      const whisker = new Path2D();
      whisker.moveTo(...point(1.6, 2 * side));
      whisker.quadraticCurveTo(-29, 6 * side, ...point(.9, 9 * side));
      stroke(whisker, fish.edge + "ae", .58);
    }
    ctx.restore();
  }

  function swim(t) {
    // Offset the pair by half a lap, curving their spines into the turn.
    [kohaku, sanke].forEach(function (fish, i) {
      const a = t * .225 + Math.PI * i - 1.94 + .19 * sin(t * .41 + i * 2.6);
      const dx = -pool.rx * sin(a), dy = pool.ry * cos(a);
      const size = pool.size * (i ? .81 : 1);
      const turn = pool.rx * pool.ry / Math.hypot(dx, dy) ** 3;
      drawKoi(fish, pool.x + pool.rx * cos(a), pool.y + pool.ry * sin(a),
        Math.atan2(-dy, -dx), size, t * 2.36 + i * 2.2, -min(.019, turn * size));
    });
    if (margin < 68) return;
    for (const side of [1, -1]) {
      const a = t * .132 + (side === 1 ? 0 : Math.PI + .34);
      const rx = margin * .17, ry = h * .36;
      const x = margin * .49 + rx * cos(a);
      const angle = Math.atan2(-ry * cos(a), -side * rx * sin(a));
      drawKoi(side === 1 ? gold : sanke, side === 1 ? w - x : x, h * .55 + ry * sin(a),
        angle, min(margin / 120, 1.35), t * 2.04 + side, .006 * cos(t * .81 + side));
    }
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
    ctx.clearRect(0, 0, w, h);
    swim(now / 1000);
    drawDropsAndRipples(dt, now);
  }

  function loop(now) {
    const delta = now - lastTime;
    if (delta >= 1000 / 30 - 1) {
      const step = min(delta, 60);
      elapsed += step;
      lastTime = now;
      drawFrame(elapsed, step / 1000);
    }
    rafId = requestAnimationFrame(loop);
  }

  function syncPlayback() {
    cancelAnimationFrame(rafId);
    reducedMotion = motion.matches;
    lastTime = performance.now();
    if (!reducedMotion && !document.hidden) rafId = requestAnimationFrame(loop);
  }

  // Fonts and line wrapping can change the pool even without a window resize.
  const layout = new ResizeObserver(resize);
  layout.observe(hero);
  layout.observe(stats);
  resize();
  window.addEventListener("resize", resize, {passive: true});
  document.addEventListener("visibilitychange", syncPlayback);
  motion.addEventListener("change", syncPlayback);
  syncPlayback();
})();
