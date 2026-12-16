/*
 * Warm Obsidian & Amber Web Audio Engine
 * Zero external MP3s — synthesizes a mellow late-night electric-piano ambient pad
 * plus subtle tactile UI micro-sounds when sound is toggled on.
 */
(function () {
  var ctx = null;
  var master = null;
  var musicGain = null;
  var fxGain = null;
  var delayIn = null;
  var isPlaying = false;
  var stepTimer = 0;
  var stepIndex = 0;
  var lastHoverAt = 0;
  var listeners = [];

  // Warm late-night voicing in D Dorian / D minor 9 (frequencies in Hz)
  var CHORDS = [
    { bass: 73.42, notes: [220.0, 261.63, 329.63, 392.0], sparkle: [523.25, 659.25] },   // Dm9
    { bass: 87.31, notes: [220.0, 261.63, 329.63, 440.0], sparkle: [587.33, 659.25] },   // Fmaj7(13)
    { bass: 58.27, notes: [174.61, 220.0, 261.63, 329.63], sparkle: [440.0, 523.25] },   // Bbmaj9
    { bass: 55.0,  notes: [196.0, 246.94, 293.66, 329.63], sparkle: [493.88, 587.33] }   // Asus4(9)
  ];

  function notify() {
    listeners.forEach(function (fn) {
      try { fn(isPlaying); } catch (_) {}
    });
  }

  function ensureContext() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;

    ctx = new AC();

    master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(ctx.destination);

    // Warm global low-pass glue for music bus
    var musicFilter = ctx.createBiquadFilter();
    musicFilter.type = "lowpass";
    musicFilter.frequency.setValueAtTime(1150, ctx.currentTime);
    musicFilter.Q.setValueAtTime(0.6, ctx.currentTime);

    musicGain = ctx.createGain();
    musicGain.gain.setValueAtTime(0.55, ctx.currentTime);
    musicGain.connect(musicFilter);
    musicFilter.connect(master);

    // Subtle warm tape-style echo bus
    delayIn = ctx.createGain();
    delayIn.gain.setValueAtTime(0.28, ctx.currentTime);
    var delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.42, ctx.currentTime);
    var delayFilter = ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.setValueAtTime(820, ctx.currentTime);
    var feedback = ctx.createGain();
    feedback.gain.setValueAtTime(0.36, ctx.currentTime);

    delayIn.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(delay);
    delayFilter.connect(musicFilter);

    // UI micro-sounds bus
    fxGain = ctx.createGain();
    fxGain.gain.setValueAtTime(0.42, ctx.currentTime);
    fxGain.connect(master);

    return ctx;
  }

  // Felt electric-piano voice
  function triggerTone(freq, start, dur, amp, useEcho) {
    if (!ctx || !musicGain) return;
    var osc1 = ctx.createOscillator();
    var osc2 = ctx.createOscillator();
    var env = ctx.createGain();

    osc1.type = "sine";
    osc2.type = "triangle";
    osc1.frequency.setValueAtTime(freq, start);
    osc2.frequency.setValueAtTime(freq * 2, start);
    osc2.detune.setValueAtTime((Math.random() - 0.5) * 6, start);

    var overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.11, start);
    overtoneGain.gain.exponentialRampToValueAtTime(0.008, start + Math.min(dur * 0.5, 1.4));

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(amp, start + 0.08);
    env.gain.exponentialRampToValueAtTime(amp * 0.42, start + dur * 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc1.connect(env);
    osc2.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(musicGain);
    if (useEcho && delayIn) env.connect(delayIn);

    osc1.start(start);
    osc2.start(start);
    osc1.stop(start + dur + 0.05);
    osc2.stop(start + dur + 0.05);
  }

  function playBar() {
    if (!isPlaying || !ctx) return;
    var chord = CHORDS[stepIndex % CHORDS.length];
    var now = ctx.currentTime + 0.04;
    var barDur = 4.6;

    // Warm sub-bass root
    triggerTone(chord.bass, now, barDur + 0.6, 0.16, false);

    // Gently arpeggiated chord pad
    chord.notes.forEach(function (freq, i) {
      triggerTone(freq, now + i * 0.14, barDur + 0.3, 0.075, true);
    });

    // Delicate felt-piano answer note halfway through the bar
    var pick = chord.sparkle[stepIndex % chord.sparkle.length];
    triggerTone(pick, now + 2.15, 2.4, 0.042, true);
    if (stepIndex % 2 === 1) {
      triggerTone(chord.notes[2] * 2, now + 3.25, 1.8, 0.028, true);
    }

    stepIndex += 1;
    stepTimer = window.setTimeout(playBar, barDur * 1000);
  }

  function start() {
    var c = ensureContext();
    if (!c) return false;
    if (c.state === "suspended") {
      c.resume().catch(function () {});
    }
    if (isPlaying) return true;
    isPlaying = true;

    var now = c.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
    master.gain.linearRampToValueAtTime(0.85, now + 1.1);

    playBar();
    notify();
    return true;
  }

  function stop() {
    if (!isPlaying) return;
    isPlaying = false;
    window.clearTimeout(stepTimer);
    stepTimer = 0;

    if (ctx && master) {
      var now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    }
    notify();
  }

  function toggle() {
    if (isPlaying) {
      playClick(340, 0.04, 0.05);
      stop();
    } else {
      start();
      playClick(520, 0.055, 0.06);
    }
    return isPlaying;
  }

  // Tactile UI micro-sounds (active only while sound is enabled)
  function playClick(freq, dur, amp) {
    if (!ctx || !fxGain) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + dur);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(amp, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(env);
    env.connect(fxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playFilter() {
    if (!isPlaying) return;
    playClick(460, 0.045, 0.075);
  }

  function playOpen() {
    if (!isPlaying || !ctx || !fxGain) return;
    var now = ctx.currentTime;
    [392.0, 523.25].forEach(function (freq, i) {
      var osc = ctx.createOscillator();
      var env = ctx.createGain();
      var t = now + i * 0.055;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.065, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(env);
      env.connect(fxGain);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  function playClose() {
    if (!isPlaying) return;
    playClick(320, 0.065, 0.055);
  }

  function playHover() {
    if (!isPlaying) return;
    var nowMs = Date.now();
    if (nowMs - lastHoverAt < 90) return;
    lastHoverAt = nowMs;
    playClick(620, 0.018, 0.022);
  }

  // Gently duck music when switching away from the browser tab
  document.addEventListener("visibilitychange", function () {
    if (!isPlaying || !ctx || !master) return;
    var now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    if (document.hidden) {
      master.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    } else {
      if (ctx.state === "suspended") ctx.resume().catch(function () {});
      master.gain.linearRampToValueAtTime(0.85, now + 0.6);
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
