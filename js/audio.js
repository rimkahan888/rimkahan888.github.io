/*
 * Warm Obsidian & Amber Web Audio Engine (v2)
 * Zero external MP3s — synthesizes a warm, clearly audible late-night
 * electric-piano ambient loop with room reverb + tactile UI micro-sounds.
 */
(function () {
  var ctx = null;
  var comp = null;
  var musicMaster = null;
  var musicBus = null;
  var reverbSend = null;
  var fxBus = null;
  var isPlaying = false;
  var stepTimer = 0;
  var barIndex = 0;
  var lastHoverAt = 0;
  var listeners = [];

  // Warm late-night Rhodes-style progression (Dm9 -> Fmaj9 -> Bbmaj9 -> A7sus4)
  var CHORDS = [
    {
      bass: 146.83, // D3 (audible even on laptop/phone speakers)
      sub: 73.42,   // D2
      voicing: [220.0, 261.63, 329.63, 392.0], // A3, C4, E4, G4
      melody: [523.25, 587.33, 659.25, 523.25] // C5, D5, E5, C5
    },
    {
      bass: 174.61, // F3
      sub: 87.31,   // F2
      voicing: [220.0, 261.63, 329.63, 440.0], // A3, C4, E4, A4
      melody: [659.25, 587.33, 523.25, 440.0]  // E5, D5, C5, A4
    },
    {
      bass: 116.54, // Bb2
      sub: 58.27,   // Bb1
      voicing: [220.0, 261.63, 293.66, 349.23], // A3, C4, D4, F4
      melody: [587.33, 523.25, 440.0, 523.25]   // D5, C5, A4, C5
    },
    {
      bass: 110.0,  // A2
      sub: 55.0,    // A1
      voicing: [196.0, 246.94, 293.66, 329.63], // G3, B3, D4, E4
      melody: [493.88, 523.25, 587.33, 440.0]   // B4, C5, D5, A4
    }
  ];

  function notify() {
    listeners.forEach(function (fn) {
      try { fn(isPlaying); } catch (_) {}
    });
  }

  function buildReverb(audioCtx) {
    var conv = audioCtx.createConvolver();
    var len = Math.floor(audioCtx.sampleRate * 2.2);
    var ir = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var data = ir.getChannelData(ch);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.0);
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

    // Gentle output limiter/compressor keeps sound clear and prevents clipping
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 3;
    comp.attack.value = 0.01;
    comp.release.value = 0.2;
    comp.connect(ctx.destination);

    // Music bus with warm lowpass + room reverb
    musicMaster = ctx.createGain();
    musicMaster.gain.value = 0;
    musicMaster.connect(comp);

    var toneFilter = ctx.createBiquadFilter();
    toneFilter.type = "lowpass";
    toneFilter.frequency.value = 2400;
    toneFilter.Q.value = 0.7;
    toneFilter.connect(musicMaster);

    musicBus = ctx.createGain();
    musicBus.gain.value = 0.9;
    musicBus.connect(toneFilter);

    reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.36;
    var rev = buildReverb(ctx);
    reverbSend.connect(rev);
    rev.connect(toneFilter);

    // Dedicated UI micro-sounds bus (always ready, unaffected by music fade-in)
    fxBus = ctx.createGain();
    fxBus.gain.value = 0.65;
    fxBus.connect(comp);

    return ctx;
  }

  // Warm Rhodes / felt-piano tone generator
  function playNote(freq, when, dur, amp, sendReverb) {
    if (!ctx || !musicBus) return;
    var osc1 = ctx.createOscillator();
    var osc2 = ctx.createOscillator();
    var overtone = ctx.createGain();
    var env = ctx.createGain();

    osc1.type = "triangle";
    osc2.type = "sine";
    osc1.frequency.setValueAtTime(freq, when);
    osc2.frequency.setValueAtTime(freq * 2, when);
    osc2.detune.setValueAtTime((Math.random() - 0.5) * 5, when);

    // Soft bell-like Rhodes attack harmonic that decays quickly
    overtone.gain.setValueAtTime(0.22, when);
    overtone.gain.exponentialRampToValueAtTime(0.015, when + Math.min(0.65, dur * 0.4));

    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(amp, when + 0.035);
    env.gain.exponentialRampToValueAtTime(amp * 0.45, when + dur * 0.42);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc1.connect(env);
    osc2.connect(overtone);
    overtone.connect(env);
    env.connect(musicBus);
    if (sendReverb && reverbSend) env.connect(reverbSend);

    osc1.start(when);
    osc2.start(when);
    osc1.stop(when + dur + 0.06);
    osc2.stop(when + dur + 0.06);
  }

  function scheduleBar() {
    if (!isPlaying || !ctx) return;
    var chord = CHORDS[barIndex % CHORDS.length];
    var now = ctx.currentTime + 0.03;
    var barDur = 3.8;

    // Warm layered bass (audible fundamental + soft sub)
    playNote(chord.bass, now, barDur + 0.2, 0.24, false);
    playNote(chord.sub, now, barDur + 0.3, 0.16, false);

    // Rolled electric-piano chord on beat 1
    chord.voicing.forEach(function (freq, i) {
      playNote(freq, now + i * 0.09, barDur, 0.145, true);
    });

    // Gentle melodic Rhodes pulses across the bar
    chord.melody.forEach(function (freq, i) {
      var beatOffset = 0.65 + i * 0.78;
      playNote(freq, now + beatOffset, 1.35, i === 0 ? 0.12 : 0.095, true);
    });

    barIndex += 1;
    stepTimer = window.setTimeout(scheduleBar, barDur * 1000);
  }

  function start() {
    var c = ensureContext();
    if (!c) return false;
    if (isPlaying) return true;
    isPlaying = true;
    notify();

    var boot = function () {
      if (!isPlaying || !ctx) return;
      var now = ctx.currentTime;
      musicMaster.gain.cancelScheduledValues(now);
      musicMaster.gain.setValueAtTime(0.0001, now);
      musicMaster.gain.linearRampToValueAtTime(0.82, now + 0.55);

      // Immediate warm confirmation chime on click
      playFx(523.25, 0.09, 0.18);
      scheduleBar();
    };

    // Synchronously unlock WebKit/Safari audio inside the user click gesture
    try {
      var unlock = c.createBufferSource();
      unlock.buffer = c.createBuffer(1, 1, c.sampleRate);
      unlock.connect(c.destination);
      unlock.start(0);
    } catch (_) {}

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
    window.clearTimeout(stepTimer);
    stepTimer = 0;

    if (ctx && musicMaster) {
      var now = ctx.currentTime;
      musicMaster.gain.cancelScheduledValues(now);
      musicMaster.gain.setValueAtTime(Math.max(musicMaster.gain.value, 0.0001), now);
      musicMaster.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      playFx(349.23, 0.07, 0.14);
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

  // Tactile UI micro-sounds on dedicated fxBus
  function playFx(freq, dur, amp) {
    if (!ctx || !fxBus || ctx.state !== "running") return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var env = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + dur);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(amp, now + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(env);
    env.connect(fxBus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playFilter() {
    if (!isPlaying) return;
    playFx(480, 0.055, 0.18);
  }

  function playOpen() {
    if (!isPlaying || !ctx || !fxBus || ctx.state !== "running") return;
    var now = ctx.currentTime;
    [392.0, 523.25].forEach(function (freq, i) {
      var osc = ctx.createOscillator();
      var env = ctx.createGain();
      var t = now + i * 0.055;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.16, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(env);
      env.connect(fxBus);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  function playClose() {
    if (!isPlaying) return;
    playFx(330, 0.075, 0.15);
  }

  function playHover() {
    if (!isPlaying) return;
    var nowMs = Date.now();
    if (nowMs - lastHoverAt < 90) return;
    lastHoverAt = nowMs;
    playFx(660, 0.025, 0.065);
  }

  // Gently duck music when switching away from the browser tab
  document.addEventListener("visibilitychange", function () {
    if (!isPlaying || !ctx || !musicMaster) return;
    var now = ctx.currentTime;
    musicMaster.gain.cancelScheduledValues(now);
    if (document.hidden) {
      musicMaster.gain.linearRampToValueAtTime(0.0001, now + 0.3);
    } else {
      if (ctx.state === "suspended") ctx.resume().catch(function () {});
      musicMaster.gain.linearRampToValueAtTime(0.82, now + 0.5);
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
