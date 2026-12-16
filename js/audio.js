/*
 * Portfolio Audio Engine (v6)
 * Plays "Acoustic Meditation 2" by Jason Shaw (audionautix.com, CC BY 4.0)
 * with smooth fade-in/fade-out, seamless loop, polite tab-switch ducking,
 * plus crisp Web Audio tactile UI micro-sounds.
 */
(function () {
  var TRACK_URL = "assets/audio/acoustic-meditation-2.mp3";
  var TARGET_VOL = 0.48;

  var track = null;
  var fadeTimer = 0;
  var fxCtx = null;
  var fxGain = null;
  var isPlaying = false;
  var lastHoverAt = 0;
  var listeners = [];

  function notify() {
    listeners.forEach(function (fn) {
      try { fn(isPlaying); } catch (_) {}
    });
  }

  function ensureTrack() {
    if (track) return track;
    track = new Audio(TRACK_URL);
    track.loop = true;
    track.preload = "none";
    track.volume = 0;
    return track;
  }

  function ensureFx() {
    if (fxCtx) return fxCtx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    fxCtx = new AC();
    fxGain = fxCtx.createGain();
    fxGain.gain.value = 0.25;
    fxGain.connect(fxCtx.destination);
    return fxCtx;
  }

  function fadeVolume(el, to, ms, onDone) {
    window.clearInterval(fadeTimer);
    var from = el.volume;
    var steps = Math.max(1, Math.round(ms / 25));
    var step = 0;
    fadeTimer = window.setInterval(function () {
      step += 1;
      var t = Math.min(1, step / steps);
      var eased = t * (2 - t); // ease-out
      el.volume = Math.max(0, Math.min(1, from + (to - from) * eased));
      if (t >= 1) {
        window.clearInterval(fadeTimer);
        fadeTimer = 0;
        if (onDone) onDone();
      }
    }, 25);
  }

  function start() {
    if (isPlaying) return true;
    var el = ensureTrack();
    var c = ensureFx();
    if (c && c.state === "suspended") c.resume().catch(function () {});

    isPlaying = true;
    notify();

    el.volume = 0;
    var p = el.play();
    if (p && typeof p.then === "function") {
      p.then(function () {
        if (isPlaying) fadeVolume(el, TARGET_VOL, 650);
      }).catch(function () {
        isPlaying = false;
        notify();
      });
    } else {
      fadeVolume(el, TARGET_VOL, 650);
    }
    return true;
  }

  function stop() {
    if (!isPlaying) return;
    isPlaying = false;
    notify();

    if (track) {
      fadeVolume(track, 0, 360, function () {
        if (!isPlaying && track) track.pause();
      });
    }
  }

  function toggle() {
    if (isPlaying) {
      playFx(392.0, 0.055, 0.14);
      stop();
    } else {
      start();
      playFx(523.25, 0.06, 0.15);
    }
    return isPlaying;
  }

  // Subtle acoustic-style tactile UI clicks (only while sound is active)
  function playFx(freq, dur, amp) {
    if (!fxCtx || !fxGain || fxCtx.state !== "running") return;
    var now = fxCtx.currentTime;
    var osc = fxCtx.createOscillator();
    var env = fxCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.78, now + dur);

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
    playFx(587.33, 0.045, 0.14);
  }

  function playOpen() {
    if (!isPlaying || !fxCtx || !fxGain || fxCtx.state !== "running") return;
    var now = fxCtx.currentTime;
    [523.25, 659.25].forEach(function (freq, i) {
      var osc = fxCtx.createOscillator();
      var env = fxCtx.createGain();
      var t = now + i * 0.05;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.13, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      osc.connect(env);
      env.connect(fxGain);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  function playClose() {
    if (!isPlaying) return;
    playFx(392.0, 0.055, 0.12);
  }

  function playHover() {
    if (!isPlaying) return;
    var nowMs = Date.now();
    if (nowMs - lastHoverAt < 95) return;
    lastHoverAt = nowMs;
    playFx(740.0, 0.02, 0.045);
  }

  // Gently fade down when switching tabs and fade back in on return
  document.addEventListener("visibilitychange", function () {
    if (!isPlaying || !track) return;
    if (document.hidden) {
      fadeVolume(track, 0, 300, function () {
        if (document.hidden && track) track.pause();
      });
    } else {
      var p = track.play();
      if (p && typeof p.then === "function") {
        p.then(function () {
          if (isPlaying && !document.hidden) fadeVolume(track, TARGET_VOL, 500);
        }).catch(function () {});
      }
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
