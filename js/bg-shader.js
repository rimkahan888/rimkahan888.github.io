/*
 * Topographic Gold Contours — Layer 0 WebGL Background Shader
 * Lightweight (~3 KB) pure WebGL1 fragment shader with:
 * - Flowing architectural elevation contour lines in copper & warm amber
 * - Smooth cursor illumination & subtle terrain ripple
 * - Gentle scroll-linked terrain drift + optional soft pulse when audio plays
 * - IGN anti-banding dithering, tab-visibility pause, and reduced-motion support
 */
(function () {
  var canvas = document.getElementById("bg-shader");
  if (!canvas) return;

  var gl = canvas.getContext("webgl", {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power"
  });
  if (!gl) return;

  var VS = [
    "attribute vec2 a_pos;",
    "varying vec2 v_uv;",
    "void main() {",
    "  v_uv = a_pos * 0.5 + 0.5;",
    "  gl_Position = vec4(a_pos, 0.0, 1.0);",
    "}"
  ].join("\n");

  var FS = [
    "precision highp float;",
    "varying vec2 v_uv;",
    "uniform vec2 u_res;",
    "uniform float u_time;",
    "uniform vec2 u_mouse;",
    "uniform float u_scroll;",
    "uniform float u_pulse;",
    "",
    "float hash(vec2 p) {",
    "  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);",
    "}",
    "",
    "float noise(vec2 p) {",
    "  vec2 i = floor(p);",
    "  vec2 f = fract(p);",
    "  vec2 u = f * f * (3.0 - 2.0 * f);",
    "  return mix(",
    "    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),",
    "    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),",
    "    u.y",
    "  );",
    "}",
    "",
    "float fbm(vec2 p) {",
    "  float v = 0.0;",
    "  float a = 0.5;",
    "  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);",
    "  for (int i = 0; i < 4; i++) {",
    "    v += a * noise(p);",
    "    p = rot * p * 2.04 + vec2(17.1, 31.7);",
    "    a *= 0.5;",
    "  }",
    "  return v;",
    "}",
    "",
    "float ign(vec2 p) {",
    "  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));",
    "}",
    "",
    "float terrain(vec2 p, vec2 m, float t, float scroll) {",
    "  float dMouse = length(p - m);",
    "  vec2 sp = p * 1.85 + vec2(t * 0.012, -t * 0.008 - scroll * 0.20);",
    "  vec2 warp = vec2(",
    "    fbm(sp * 0.78 + vec2(t * 0.010, 0.0)),",
    "    fbm(sp * 0.78 + vec2(4.1, -t * 0.009))",
    "  );",
    "  float h = fbm(sp + 0.52 * warp);",
    "  h += exp(-dMouse * 2.8) * 0.06;",
    "  return h;",
    "}",
    "",
    "void main() {",
    "  vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);",
    "  vec2 p = (v_uv - 0.5) * aspect;",
    "  vec2 m = (u_mouse - 0.5) * aspect;",
    "  float dMouse = length(p - m);",
    "  float t = u_time;",
    "",
    "  vec3 base   = vec3(0.047, 0.051, 0.062);",
    "  vec3 relief = vec3(0.082, 0.094, 0.118);",
    "  vec3 copper = vec3(0.66, 0.37, 0.16);",
    "  vec3 amber  = vec3(0.92, 0.72, 0.43);",
    "",
    "  // Finite-difference gradient keeps every contour line crisp & uniform (zero blobs on peaks)",
    "  vec2 px = aspect / max(u_res, vec2(1.0));",
    "  float h  = terrain(p, m, t, u_scroll);",
    "  float hx = terrain(p + vec2(px.x, 0.0), m, t, u_scroll);",
    "  float hy = terrain(p + vec2(0.0, px.y), m, t, u_scroll);",
    "  float grad = max(length(vec2(hx - h, hy - h)), 1e-4);",
    "",
    "  float minorFreq = 16.0;",
    "  float majorFreq = 4.0;",
    "  float minorDistPx = abs(fract(h * minorFreq + 0.5) - 0.5) / (grad * minorFreq);",
    "  float majorDistPx = abs(fract(h * majorFreq + 0.5) - 0.5) / (grad * majorFreq);",
    "",
    "  // Uniform ~1.0px minor hairlines & ~1.6px major gold contours",
    "  float minorLine = 1.0 - smoothstep(0.35, 1.35, minorDistPx);",
    "  float majorLine = 1.0 - smoothstep(0.55, 1.85, majorDistPx);",
    "",
    "  // Deep obsidian-to-slate elevation shading",
    "  vec3 col = mix(base, relief, smoothstep(0.22, 0.82, h));",
    "",
    "  // Even full-screen contour visibility + gentle cursor & upper-right warmth",
    "  float cornerGlow = exp(-length(p - vec2(0.45 * aspect.x, 0.34)) * 1.2);",
    "  float lightField = 0.52 + 0.48 * exp(-dMouse * 1.65) + 0.22 * cornerGlow;",
    "  float audioLift = 1.0 + u_pulse * 0.08;",
    "",
    "  col += copper * minorLine * 0.26 * lightField * audioLift;",
    "  col += amber  * majorLine * 0.48 * lightField * audioLift;",
    "  col += amber  * exp(-dMouse * 2.5) * 0.065;",
    "  col += amber  * cornerGlow * 0.055;",
    "",
    "  // Gentle edge vignette so cards & headline remain effortless to read",
    "  float vig = smoothstep(1.55, 0.35, length(p * vec2(0.75, 0.98)));",
    "  col *= mix(0.78, 1.04, vig);",
    "",
    "  // IGN dithering to eliminate 8-bit dark gradient banding",
    "  col += (ign(gl_FragCoord.xy) - 0.5) / 255.0;",
    "  gl_FragColor = vec4(col, 1.0);",
    "}"
  ].join("\n");

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  var vs = compile(gl.VERTEX_SHADER, VS);
  var fs = compile(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;

  var prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );
  var posLoc = gl.getAttribLocation(prog, "a_pos");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  var uRes = gl.getUniformLocation(prog, "u_res");
  var uTime = gl.getUniformLocation(prog, "u_time");
  var uMouse = gl.getUniformLocation(prog, "u_mouse");
  var uScroll = gl.getUniformLocation(prog, "u_scroll");
  var uPulse = gl.getUniformLocation(prog, "u_pulse");

  var mx = 0.72, my = 0.78;
  var tx = 0.72, ty = 0.78;
  var scrollNorm = 0;
  var smoothScroll = 0;
  var pulse = 0;
  var rafId = 0;
  var startAt = performance.now();
  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = Math.max(1, Math.floor(window.innerWidth * dpr));
    var h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  function updateScroll() {
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollNorm = window.scrollY / maxScroll;
  }

  window.addEventListener("pointermove", function (e) {
    tx = Math.max(0, Math.min(1, e.clientX / Math.max(1, window.innerWidth)));
    ty = Math.max(0, Math.min(1, 1 - e.clientY / Math.max(1, window.innerHeight)));
  }, { passive: true });

  window.addEventListener("scroll", updateScroll, { passive: true });
  window.addEventListener("resize", function () {
    resize();
    if (reducedMotion) render(performance.now());
  }, { passive: true });

  function render(now) {
    resize();
    var elapsed = (now - startAt) * 0.001;
    mx += (tx - mx) * 0.045;
    my += (ty - my) * 0.045;
    smoothScroll += (scrollNorm - smoothScroll) * 0.06;

    // Gentle 126-BPM glow breathe when soundtrack is active
    var audioOn = globalThis.PORTFOLIO_AUDIO && globalThis.PORTFOLIO_AUDIO.isPlaying();
    var targetPulse = audioOn ? (0.5 + 0.5 * Math.sin(elapsed * Math.PI * (126 / 60))) : 0;
    pulse += (targetPulse - pulse) * 0.08;

    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, reducedMotion ? 1.8 : elapsed);
    gl.uniform2f(uMouse, mx, my);
    gl.uniform1f(uScroll, smoothScroll);
    gl.uniform1f(uPulse, pulse);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    if (!reducedMotion && !document.hidden) {
      rafId = window.requestAnimationFrame(render);
    }
  }

  document.addEventListener("visibilitychange", function () {
    if (reducedMotion) return;
    if (document.hidden) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!rafId) {
      rafId = window.requestAnimationFrame(render);
    }
  });

  updateScroll();
  render(startAt);
})();
