/*
 * Uptempo Twin Acoustic Guitar Web Audio Engine (v3)
 * Original, copyright-safe upbeat acoustic guitar duo soundtrack inspired by
 * bright Japanese fingerstyle pop (Depapepe vibe) + tactile acoustic UI clicks.
 * Stereo-panned rhythm & lead steel-string guitars, palm-muted body chucks,
 * lookahead scheduler, DynamicsCompressor, and natural room reverb.
 */
(function () {
  var ctx = null;
  var comp = null;
  var musicMaster = null;
  var reverbSend = null;
  var fxBus = null;
  var noiseBuf = null;

  var isPlaying = false;
  var schedTimer = 0;
  var nextStepTime = 0;
  var currentStep = 0;
  var lastHoverAt = 0;
  var listeners = [];

  // 126 BPM, 16th-note grid (8 steps per 2 beats, 16 steps per bar, 8-bar loop = 128 steps)
  var BPM = 126;
  var STEP_SEC = 60 / BPM / 4; // ~0.119s per 16th note
  var TOTAL_STEPS = 128;       // 8 bars

  function midiToHz(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  // 8-bar sunny G-major progression (each entry = 1 bar = 16 sixteenth-notes)
  // Voicings arranged low -> high like a real 6-string steel acoustic guitar
  var BARS = [
    // Bar 0: G major
    { chord: [43, 47, 50, 55, 59, 67], bass: 43 },
    // Bar 1: D/F#
    { chord: [42, 50, 54, 57, 62, 66], bass: 42 },
    // Bar 2: Em7
    { chord: [40, 47, 50, 55, 59, 64], bass: 40 },
    // Bar 3: Bm7
    { chord: [47, 50, 54, 57, 62, 66], bass: 47 },
    // Bar 4: Cmaj7
    { chord: [48, 52, 55, 59, 64, 67], bass: 48 },
    // Bar 5: G/B
    { chord: [47, 50, 55, 59, 62, 67], bass: 47 },
    // Bar 6: Am7
    { chord: [45, 52, 55, 60, 64, 67], bass: 45 },
    // Bar 7: D7sus4 -> D7 turnaround
    { chord: [50, 57, 60, 62, 66, 69], bass: 50 }
  ];

  // Driving uptempo acoustic strum pattern per 16-step bar:
  // "D" = downstroke, "U" = upstroke, "X" = palm-mute chuck, "B" = bass pick
  var STRUM_PATTERN = [
    "B", null, "D", null,
    "X", null, "U", null,
    null, "U", "D", null,
    "X", "U", "D", "U"
  ];

  // Bright, cheerful original lead guitar melody across the 8 bars (128 16th-steps)
  // Format: [stepIndex, midiNote, durationInSteps, velocity]
  var LEAD_NOTES = [
    // Bar 0 (G)
    [0,  71, 2, 0.85], [2,  74, 2, 0.90], [4,  76, 3, 0.95], [7,  74, 1, 0.72],
    [8,  79, 3, 1.00], [11, 78, 1, 0.80], [12, 74, 2, 0.85], [14, 71, 2, 0.78],
    // Bar 1 (D/F#)
    [16, 74, 2, 0.88], [18, 78, 2, 0.92], [20, 81, 3, 0.98], [23, 79, 1, 0.75],
    [24, 78, 3, 0.92], [27, 74, 1, 0.78], [28, 76, 2, 0.82], [30, 74, 2, 0.78],
    // Bar 2 (Em7)
    [32, 76, 2, 0.90], [34, 79, 2, 0.95], [36, 83, 3, 1.00], [39, 81, 1, 0.78],
    [40, 79, 2, 0.92], [42, 76, 2, 0.85], [44, 74, 2, 0.82], [46, 76, 2, 0.86],
    // Bar 3 (Bm7)
    [48, 78, 3, 0.90], [51, 74, 1, 0.72], [52, 71, 2, 0.84], [54, 74, 2, 0.88],
    [56, 78, 4, 0.92], [60, 76, 2, 0.80], [62, 74, 2, 0.82],
    // Bar 4 (Cmaj7)
    [64, 76, 2, 0.92], [66, 79, 2, 0.96], [68, 84, 3, 1.00], [71, 83, 1, 0.80],
    [72, 79, 2, 0.90], [74, 76, 2, 0.84], [76, 79, 2, 0.88], [78, 83, 2, 0.92],
    // Bar 5 (G/B)
    [80, 83, 3, 0.96], [83, 81, 1, 0.80], [84, 79, 2, 0.92], [86, 74, 2, 0.85],
    [88, 76, 2, 0.88], [90, 79, 2, 0.92], [92, 74, 4, 0.86],
    // Bar 6 (Am7)
    [96, 72, 2, 0.86], [98, 76, 2, 0.90], [100, 79, 2, 0.95], [102, 81, 2, 0.96],
    [104, 79, 2, 0.90], [106, 76, 2, 0.84], [108, 74, 2, 0.86], [110, 72, 2, 0.82],
    // Bar 7 (D7 turnaround run back into G)
    [112, 74, 2, 0.90], [114, 78, 2, 0.94], [116, 81, 2, 0.98], [118, 79, 2, 0.88],
    [120, 78, 2, 0.92], [122, 76, 2, 0.86], [124, 74, 2, 0.90], [126, 76, 2, 0.94]
  ];

  // Index lead notes by step for O(1) lookup during scheduling
  var LEAD_MAP = {};
  LEAD_NOTES.forEach(function (n) {
    if (!LEAD_MAP[n[0]]) LEAD_MAP[n[0]] = [];
    LEAD_MAP[n[0]].push(n);
  });

  function notify() {
    listeners.forEach(function (fn) {
      try { fn(isPlaying); } catch (_) {}
    });
  }

  function createNoiseBuffer(audioCtx) {
    var len = Math.floor(audioCtx.sampleRate * 0.25);
    var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function createReverb(audioCtx) {
    var conv = audioCtx.createConvolver();
    var len = Math.floor(audioCtx.sampleRate * 1.45);
    var ir = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var data = ir.getChannelData(ch);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4);
      }
    }
    conv.buffer = ir;
    return conv;
  }

  function ensureContext() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;

    ctx = new AC();
    noiseBuf = createNoiseBuffer(ctx);

    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 16;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.006;
    comp.release.value = 0.16;
    comp.connect(ctx.destination);

    musicMaster = ctx.createGain();
    musicMaster.gain.value = 0;
    musicMaster.connect(comp);

    reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.24;
    var rev = createReverb(ctx);
    reverbSend.connect(rev);
    rev.connect(musicMaster);

    fxBus = ctx.createGain();
    fxBus.gain.value = 0.65;
    fxBus.connect(comp);

    return ctx;
  }

  function makePanner(pan) {
    if (typeof ctx.createStereoPanner === "function") {
      var p = ctx.createStereoPanner();
      p.pan.value = pan;
      return p;
    }
    var g = ctx.createGain();
    return g;
  }

  // Steel-string acoustic guitar pluck (bright sawtooth/triangle + pick noise transient + pluck filter)
  function playGuitarNote(freq, when, dur, amp, pan, brightness) {
    if (!ctx || !musicMaster) return;

    var osc = ctx.createOscillator();
    var body = ctx.createOscillator();
    osc.type = "sawtooth";
    body.type = "triangle";
    osc.frequency.setValueAtTime(freq, when);
    body.frequency.setValueAtTime(freq, when);
    body.detune.setValueAtTime(3.5, when);

    var bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.55;

    // Bright steel-string lowpass pluck envelope
    var filt = ctx.createBiquadFilter();
    filt.type = "lowpass";
    filt.Q.value = 1.1;
    var peakCut = Math.min(6800, freq * (brightness || 7.5));
    var restCut = Math.max(700, freq * 2.1);
    filt.frequency.setValueAtTime(peakCut, when);
    filt.frequency.exponentialRampToValueAtTime(restCut, when + Math.min(0.42, dur * 0.65));

    // Crisp plectrum / fingernail transient
    var pickSrc = ctx.createBufferSource();
    pickSrc.buffer = noiseBuf;
    var pickFilt = ctx.createBiquadFilter();
    pickFilt.type = "bandpass";
    pickFilt.frequency.value = 3400;
    pickFilt.Q.value = 1.4;
    var pickEnv = ctx.createGain();
    pickEnv.gain.setValueAtTime(amp * 0.42, when);
    pickEnv.gain.exponentialRampToValueAtTime(0.0001, when + 0.016);

    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(amp, when + 0.005);
    env.gain.exponentialRampToValueAtTime(amp * 0.36, when + Math.min(0.32, dur * 0.45));
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    var panner = makePanner(pan || 0);

    osc.connect(filt);
    body.connect(bodyGain);
    bodyGain.connect(filt);
    filt.connect(env);

    pickSrc.connect(pickFilt);
    pickFilt.connect(pickEnv);
    pickEnv.connect(panner);

    env.connect(panner);
    panner.connect(musicMaster);
    if (reverbSend) panner.connect(reverbSend);

    osc.start(when);
    body.start(when);
    pickSrc.start(when);
    osc.stop(when + dur + 0.04);
    body.stop(when + dur + 0.04);
    pickSrc.stop(when + 0.025);
  }

  // Acoustic palm-muted string "chuck" + warm body knock on beats 2 & 4
  function playChuck(when, amp) {
    if (!ctx || !musicMaster || !noiseBuf) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;

    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1850;
    bp.Q.value = 1.2;

    var env = ctx.createGain();
    env.gain.setValueAtTime(amp, when);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 0.048);

    var panner = makePanner(-0.22);
    src.connect(bp);
    bp.connect(env);
    env.connect(panner);
    panner.connect(musicMaster);

    src.start(when);
    src.stop(when + 0.06);

    // Subtle wooden acoustic body thump
    var thump = ctx.createOscillator();
    var thumpEnv = ctx.createGain();
    thump.type = "sine";
    thump.frequency.setValueAtTime(145, when);
    thump.frequency.exponentialRampToValueAtTime(62, when + 0.045);
    thumpEnv.gain.setValueAtTime(amp * 0.75, when);
    thumpEnv.gain.exponentialRampToValueAtTime(0.0001, when + 0.055);
    thump.connect(thumpEnv);
    thumpEnv.connect(musicMaster);
    thump.start(when);
    thump.stop(when + 0.065);
  }

  // Soft 16th-note acoustic shaker
  function playShaker(when, amp) {
    if (!ctx || !musicMaster || !noiseBuf) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 6200;
    var env = ctx.createGain();
    env.gain.setValueAtTime(amp, when);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 0.028);
    src.connect(hp);
    hp.connect(env);
    env.connect(musicMaster);
    src.start(when);
    src.stop(when + 0.035);
  }

  function scheduleStep(step, when) {
    var barIdx = Math.floor(step / 16) % BARS.length;
    var sub = step % 16;
    var bar = BARS[barIdx];

    // Guitar 1 (Rhythm — panned slightly left)
    var stroke = STRUM_PATTERN[sub];
    if (stroke === "B") {
      playGuitarNote(midiToHz(bar.bass), when, STEP_SEC * 4.5, 0.24, -0.3, 5.5);
    } else if (stroke === "D") {
      bar.chord.forEach(function (m, idx) {
        playGuitarNote(midiToHz(m), when + idx * 0.011, STEP_SEC * 3.8, 0.078, -0.34, 6.8);
      });
    } else if (stroke === "U") {
      var upper = bar.chord.slice(2).reverse();
      upper.forEach(function (m, idx) {
        playGuitarNote(midiToHz(m), when + idx * 0.009, STEP_SEC * 2.6, 0.068, -0.34, 7.6);
      });
    } else if (stroke === "X") {
      playChuck(when, 0.14);
    }

    // Light sunny shaker groove on off-beats
    if (sub % 2 === 0) {
      playShaker(when, sub % 4 === 2 ? 0.034 : 0.018);
    }

    // Guitar 2 (Lead acoustic melody — panned slightly right)
    var leads = LEAD_MAP[step];
    if (leads) {
      leads.forEach(function (n) {
        var freq = midiToHz(n[1]);
        var dur = Math.max(0.22, n[2] * STEP_SEC * 1.45);
        var amp = 0.18 * n[3];
        playGuitarNote(freq, when, dur, amp, 0.34, 8.8);
      });
    }
  }

  function scheduler() {
    if (!isPlaying || !ctx) return;
    while (nextStepTime < ctx.currentTime + 0.16) {
      scheduleStep(currentStep, nextStepTime);
      nextStepTime += STEP_SEC;
      currentStep = (currentStep + 1) % TOTAL_STEPS;
    }
  }

  function start() {
    var c = ensureContext();
    if (!c) return false;
    if (isPlaying) return true;
    isPlaying = true;
    notify();

    // Synchronously unlock WebKit/Safari audio inside the user click gesture
    try {
      var unlock = c.createBufferSource();
      unlock.buffer = c.createBuffer(1, 1, c.sampleRate);
      unlock.connect(c.destination);
      unlock.start(0);
    } catch (_) {}

    var boot = function () {
      if (!isPlaying || !ctx) return;
      var now = ctx.currentTime;
      musicMaster.gain.cancelScheduledValues(now);
      musicMaster.gain.setValueAtTime(0.0001, now);
      musicMaster.gain.linearRampToValueAtTime(0.86, now + 0.35);

      currentStep = 0;
      nextStepTime = now + 0.04;
      scheduler();
      schedTimer = window.setInterval(scheduler, 50);
    };

    if (c.state === "suspended") {
      c.resume().then(boot).catch(function () {
        isPlaying = false;
        notify();
      });
    } else {
      boot();
    }
    return true;
  }

  function stop() {
    if (!isPlaying) return;
    isPlaying = false;
    window.clearInterval(schedTimer);
    schedTimer = 0;

    if (ctx && musicMaster) {
      var now = ctx.currentTime;
      musicMaster.gain.cancelScheduledValues(now);
      musicMaster.gain.setValueAtTime(Math.max(musicMaster.gain.value, 0.0001), now);
      musicMaster.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      playFx(392.0, 0.06, 0.14);
    }
    notify();
  }

  function toggle() {
    if (isPlaying) {
      stop();
    } else {
      start();
    }
    return isPlaying;
  }

  // Tactile acoustic UI micro-sounds on dedicated fxBus
  function playFx(freq, dur, amp) {
    if (!ctx || !fxBus || ctx.state !== "running") return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var env = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.78, now + dur);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(amp, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(env);
    env.connect(fxBus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playFilter() {
    if (!isPlaying) return;
    playFx(587.33, 0.055, 0.16);
  }

  function playOpen() {
    if (!isPlaying || !ctx || !fxBus || ctx.state !== "running") return;
    var now = ctx.currentTime;
    [587.33, 783.99].forEach(function (freq, i) {
      var osc = ctx.createOscillator();
      var env = ctx.createGain();
      var t = now + i * 0.05;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.15, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(env);
      env.connect(fxBus);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  function playClose() {
    if (!isPlaying) return;
    playFx(392.0, 0.065, 0.14);
  }

  function playHover() {
    if (!isPlaying) return;
    var nowMs = Date.now();
    if (nowMs - lastHoverAt < 90) return;
    lastHoverAt = nowMs;
    playFx(783.99, 0.022, 0.055);
  }

  // Gently duck music when switching browser tabs
  document.addEventListener("visibilitychange", function () {
    if (!isPlaying || !ctx || !musicMaster) return;
    var now = ctx.currentTime;
    musicMaster.gain.cancelScheduledValues(now);
    if (document.hidden) {
      musicMaster.gain.linearRampToValueAtTime(0.0001, now + 0.25);
    } else {
      if (ctx.state === "suspended") ctx.resume().catch(function () {});
      nextStepTime = ctx.currentTime + 0.05;
      musicMaster.gain.linearRampToValueAtTime(0.86, now + 0.45);
    }
  });

  globalThis.PORTFOLIO_AUDIO = {
    toggle: toggle,
    isPlaying: function () { return isPlaying; },
    onChange: function (fn) { listeners.push(fn); },
    playFilter: playFilter,
    playOpen: playOpen,
    playClose: playClose,
    playHover: playHover
  };
})();
