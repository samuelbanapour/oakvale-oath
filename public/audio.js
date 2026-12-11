// Retro Web Audio Chiptune SFX Synthesizer
window.SFX = (() => {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type = "square", gain = 0.08, delay = 0, slideTo = null) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    isMuted: () => muted,
    setMuted: (m) => { muted = !!m; },
    toggleMute: () => { muted = !muted; return muted; },

    step() {
      tone(110, 0.04, "triangle", 0.03, 0, 70);
    },
    slash() {
      tone(340, 0.09, "sawtooth", 0.06, 0, 120);
    },
    hit() {
      tone(140, 0.11, "square", 0.09, 0, 55);
    },
    spellGood() {
      tone(523.25, 0.14, "sine", 0.07, 0, 783.99);
      tone(659.25, 0.16, "triangle", 0.06, 0.06, 1046.5);
    },
    spellEvil() {
      tone(196, 0.18, "sawtooth", 0.08, 0, 98);
      tone(146.83, 0.22, "square", 0.06, 0.05, 73.42);
    },
    coin() {
      tone(987.77, 0.07, "square", 0.06, 0);
      tone(1318.51, 0.14, "square", 0.06, 0.06);
    },
    blip() {
      tone(440, 0.035, "square", 0.035, 0, 490);
    },
    moralityGood() {
      // Bright angelic arpeggio
      tone(523.25, 0.14, "triangle", 0.08, 0);
      tone(659.25, 0.14, "triangle", 0.08, 0.08);
      tone(783.99, 0.16, "triangle", 0.08, 0.16);
      tone(1046.5, 0.30, "sine", 0.09, 0.24);
    },
    moralityEvil() {
      // Ominous descending tritone sting
      tone(220, 0.18, "sawtooth", 0.08, 0);
      tone(155.56, 0.20, "sawtooth", 0.08, 0.12);
      tone(110, 0.35, "square", 0.08, 0.24, 82.4);
    },
    decision() {
      // Neutral fateful chime
      tone(392, 0.10, "triangle", 0.07, 0);
      tone(587.33, 0.18, "triangle", 0.07, 0.09);
    },
    hurt() {
      tone(180, 0.14, "sawtooth", 0.09, 0, 80);
    }
  };
})();
