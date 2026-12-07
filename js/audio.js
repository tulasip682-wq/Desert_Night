/**
 * audio.js — Lightweight Web Audio API Retro Arcade Sound Synthesizer
 * Works offline with zero external audio dependencies.
 */
(function (global) {
  "use strict";

  let ctx = null;
  let enabled = true;
  let lastStepAt = 0;
  let lastWarnAt = 0;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type, volume, endFreq, delay) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime + (delay || 0);
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(volume || 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const Sound = {
    init(initialEnabled) {
      enabled = Boolean(initialEnabled);
    },

    setEnabled(val) {
      enabled = Boolean(val);
      if (enabled) ensureContext();
    },

    isEnabled() {
      return enabled;
    },

    step() {
      const now = performance.now();
      if (now - lastStepAt < 230) return;
      lastStepAt = now;
      playTone(130, 0.045, "triangle", 0.03, 85);
    },

    star() {
      playTone(523.25, 0.14, "sine", 0.12, 659.25, 0);
      playTone(659.25, 0.16, "sine", 0.12, 783.99, 0.09);
      playTone(1046.5, 0.25, "triangle", 0.11, null, 0.18);
    },

    oasis() {
      playTone(392, 0.14, "sine", 0.11, 587.33, 0);
      playTone(587.33, 0.22, "sine", 0.11, 784, 0.1);
    },

    switchActivate() {
      playTone(220, 0.1, "square", 0.08, 330, 0);
      playTone(440, 0.18, "triangle", 0.1, 660, 0.08);
    },

    hazardWarn() {
      const now = performance.now();
      if (now - lastWarnAt < 1100) return;
      lastWarnAt = now;
      playTone(420, 0.09, "sawtooth", 0.055, 360, 0);
    },

    resourceWarn() {
      playTone(300, 0.11, "square", 0.06, 240, 0);
      playTone(300, 0.11, "square", 0.06, 240, 0.16);
    },

    hit() {
      playTone(170, 0.18, "sawtooth", 0.14, 55, 0);
      playTone(110, 0.2, "square", 0.09, 45, 0.04);
    },

    hint() {
      playTone(660, 0.12, "sine", 0.09, 880, 0);
    },

    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        playTone(n, 0.22, "triangle", 0.12, null, idx * 0.11);
      });
    },

    lose() {
      const notes = [392, 349.23, 293.66, 220];
      notes.forEach((n, idx) => {
        playTone(n, 0.24, "sawtooth", 0.09, n * 0.85, idx * 0.13);
      });
    }
  };

  global.DesertNight = global.DesertNight || {};
  global.DesertNight.Sound = Sound;
})(window);
