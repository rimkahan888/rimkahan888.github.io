/*
 * "Acoustic Meditation 2" by Jason Shaw (audionautix.com, CC BY 4.0).
 * Start independently of page rendering. Browsers that require activation
 * get another play request inside the first eligible gesture.
 */
(function () {
  var TARGET_VOL = 0.48;
  var track = new Audio("assets/audio/acoustic-meditation-2.mp3");
  track.loop = true;
  track.preload = "auto";

  var fadeTimer = 0;
  var fxCtx = null;
  var fxGain = null;
  var isPlaying = false;
  var userMuted = false;
  var lastHoverAt = 0;

  function updateButton() {
    var button = document.getElementById("sound-toggle");
    var label = document.getElementById("sound-label");
    if (!button || !label) return;
    button.setAttribute("aria-pressed", String(isPlaying));
    button.title = isPlaying ? "Mute music (M)" : "Play music (M)";
    label.textContent = isPlaying ? "Music on" : "Play music";
  }

  function setPlaying(value) {
    if (isPlaying === value) return;
    isPlaying = value;
    updateButton();
  }

  // UI effects are optional and must never hold up the soundtrack.
  function unlockFx() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!fxCtx) {
        fxCtx = new AC();
        fxGain = fxCtx.createGain();
        fxGain.gain.value = 0.25;
        fxGain.connect(fxCtx.destination);
      }
      if (fxCtx.state === "suspended") fxCtx.resume().catch(function () {});
    } catch (_) {
      // The music element can still play without Web Audio.
    }
  }

  function fadeVolume(el, to, ms, onDone) {
    window.clearInterval(fadeTimer);
    var from = el.volume;
    var steps = Math.max(1, Math.round(ms / 25));
    var step = 0;
    fadeTimer = window.setInterval(function () {
      step += 1;
      var t = Math.min(1, step / steps);
      var eased = t * (2 - t);
      el.volume = Math.max(0, Math.min(1, from + (to - from) * eased));
      if (t >= 1) {
        window.clearInterval(fadeTimer);
        fadeTimer = 0;
        if (onDone) onDone();
      }
    }, 25);
  }

  function start() {
    if (userMuted || document.hidden) return;
    window.clearInterval(fadeTimer);
    track.volume = TARGET_VOL;
    if (track.error) track.load();
    var request = track.play();
    if (request) {
      request.then(function () {
        if (!userMuted && !document.hidden && !track.paused) setPlaying(true);
      }).catch(function () {
        // Autoplay may be blocked. Leave the first-gesture fallback active.
        if (track.paused) setPlaying(false);
      });
    }
  }

  function fadeOut() {
    fadeVolume(track, 0, 300, function () {
      if (userMuted || document.hidden) track.pause();
    });
  }

  function toggle() {
    if (isPlaying) {
      playFx(392.0, 0.055, 0.14);
      userMuted = true;
      setPlaying(false);
      fadeOut();
    } else {
      userMuted = false;
      start();
      unlockFx();
      playFx(523.25, 0.06, 0.15);
    }
    return isPlaying;
  }

  function handleGesture(e) {
    if (e.type === "pointerdown" && e.pointerType !== "mouse") return;
    if (e.type === "pointerup" && e.pointerType === "mouse") return;
    if (e.type === "keydown") {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.key === "Escape") return;
      if ((e.key === "m" || e.key === "M") &&
          !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !e.target.isContentEditable) {
        toggle();
        return;
      }
    }

    // Let the button's native click cover a tap, mouse, Enter or Space exactly once.
    if (e.target.closest && e.target.closest("#sound-toggle") &&
        (e.type !== "keydown" || e.key === "Enter" || e.key === " ")) {
      if (e.type === "click") toggle();
      return;
    }
    if (userMuted) return;
    if (track.paused) start();
    if (!fxCtx || fxCtx.state === "suspended") unlockFx();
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

  track.addEventListener("playing", function () {
    if (!userMuted && !document.hidden) setPlaying(true);
  });
  track.addEventListener("pause", function () { setPlaying(false); });
  track.addEventListener("error", function () { setPlaying(false); });

  // Touch activation is granted at release, whereas a mouse can start on press.
  ["pointerdown", "pointerup", "touchend", "click", "keydown"].forEach(function (type) {
    window.addEventListener(type, handleGesture, { capture: true, passive: true });
  });
  document.addEventListener("visibilitychange", function () {
    if (userMuted) return;
    if (!document.hidden) start();
    else if (!track.paused) fadeOut();
  });
  if (document.readyState === "loading") {
    document.addEventListener("readystatechange", updateButton, { once: true });
  } else {
    updateButton();
  }

  globalThis.PORTFOLIO_AUDIO = {
    toggle: toggle,
    isPlaying: function () { return isPlaying; },
    playFilter: playFilter,
    playOpen: playOpen,
    playClose: playClose,
    playHover: playHover
  };

  start();
})();
