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
    "void main() {",
    "  vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);",
    "  vec2 p = (v_uv - 0.5) * aspect;",
    "  vec2 m = (u_mouse - 0.5) * aspect;",
    "  float dMouse = length(p - m);",
    "  float t = u_time;",
    "",
    "  vec3 base   = vec3(0.047, 0.051, 0.062);",
    "  vec3 relief = vec3(0.064, 0.072, 0.090);",
    "  vec3 copper = vec3(0.56, 0.31, 0.14);",
    "  vec3 amber  = vec3(0.86, 0.66, 0.39);",
    "",
    "  vec2 sp = p * 1.95 + vec2(t * 0.010, -t * 0.007 - u_scroll * 0.18);",
    "  vec2 warp = vec2(",
    "    fbm(sp * 0.78 + vec2(t * 0.009, 0.0)),",
    "    fbm(sp * 0.78 + vec2(4.1, -t * 0.008))",
    "  );",
    "  float h = fbm(sp + 0.52 * warp);",
    "  // Whisper-soft elevation lift under pointer",
    "  h += exp(-dMouse * 3.4) * 0.05;",
    "",
    "  float freq = 13.5;",
    "  float minorBand = abs(fract(h * freq) - 0.5) * 2.0;",
    "  float majorBand = abs(fract(h * (freq * 0.25)) - 0.5) * 2.0;",
    "  float minorLine = 1.0 - smoothstep(0.0, 0.075, minorBand);",
    "  float majorLine = 1.0 - smoothstep(0.0, 0.095, majorBand);",
    "",
    "  // Deep obsidian-to-slate elevation tint",
    "  vec3 col = mix(base, relief, smoothstep(0.24, 0.84, h));",
    "",
    "  // Quiet backlit warmth concentrated around cursor + upper-right hero corner",
    "  float cornerGlow = exp(-length(p - vec2(0.55 * aspect.x, 0.38)) * 1.65);",
    "  float lightField = 0.16 + 0.40 * exp(-dMouse * 2.3) + 0.18 * cornerGlow;",
    "  float audioLift = 1.0 + u_pulse * 0.07;",
    "",
    "  col += copper * minorLine * 0.14 * lightField * audioLift;",
    "  col += amber  * majorLine * 0.26 * lightField * audioLift;",
    "  col += amber  * exp(-dMouse * 3.2) * 0.04;",
    "  col += amber  * cornerGlow * 0.035;",
    "",
    "  // Gentle edge vignette so cards stay high-contrast",
    "  float vig = smoothstep(1.38, 0.26, length(p * vec2(0.82, 1.04)));",
    "  col *= mix(0.66, 1.04, vig);",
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
