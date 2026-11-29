/* ==========================================================================
   SFX — Zero-Dependency Web Audio API Monochrome Synth Engine
   - Minimalist geometric synth tones: jump, land, orb, checkpoint, blip, hurt
   - Starts unmuted after first user gesture; syncs with #soundToggle button
   - Exposes window.zkSfx
   ========================================================================== */
(() => {
  'use strict';

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let unlocked = false;
  let muted = false;

  const ensureContext = () => {
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch (_) {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const unlock = () => {
    const c = ensureContext();
    if (!c) return;
    if (!unlocked) {
      unlocked = true;
      try {
        const buf = c.createBuffer(1, 1, 22050);
        const src = c.createBufferSource();
        src.buffer = buf;
        src.connect(c.destination);
        src.start(0);
      } catch (_) {}
    }
  };

  const gestureEvents = ['pointerdown', 'keydown', 'touchstart', 'click'];
  gestureEvents.forEach((evt) => {
    window.addEventListener(evt, unlock, { capture: true, passive: true });
  });

  const canPlay = () => !muted && unlocked && Boolean(AudioCtx);

  const tone = (opts) => {
    if (!canPlay()) return;
    const c = ensureContext();
    if (!c) return;

    const now = c.currentTime + (opts.delay || 0);
    const dur = opts.dur || 0.08;
    const osc = c.createOscillator();
    const gain = c.createGain();

    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(opts.freqStart || 440, now);
    if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), now + dur);
    }

    const peak = Math.max(0.001, opts.gain || 0.05);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.012, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  };

  const playJump = () => {
    tone({ type: 'triangle', freqStart: 310, freqEnd: 580, dur: 0.065, gain: 0.055 });
  };

  const playLand = (impact = 4) => {
    const clamped = Math.max(2, Math.min(18, Number(impact) || 4));
    const vol = 0.028 + (clamped / 18) * 0.052;
    tone({ type: 'sine', freqStart: 138, freqEnd: 46, dur: 0.075, gain: vol });
  };

  const playOrb = () => {
    tone({ type: 'sine', freqStart: 740, freqEnd: 740, dur: 0.14, gain: 0.055, delay: 0 });
    tone({ type: 'sine', freqStart: 1108.73, freqEnd: 1108.73, dur: 0.24, gain: 0.05, delay: 0.045 });
  };

  const playCheckpoint = () => {
    tone({ type: 'triangle', freqStart: 440, freqEnd: 440, dur: 0.14, gain: 0.045, delay: 0 });
    tone({ type: 'triangle', freqStart: 554.37, freqEnd: 554.37, dur: 0.16, gain: 0.045, delay: 0.055 });
    tone({ type: 'sine', freqStart: 659.25, freqEnd: 659.25, dur: 0.26, gain: 0.055, delay: 0.11 });
  };

  const playBlip = (step = 0) => {
    const base = 440 + (Math.abs(step) % 5) * 42;
    tone({ type: 'sine', freqStart: base, freqEnd: base * 1.24, dur: 0.05, gain: 0.042 });
  };

  const playHurt = () => {
    tone({ type: 'triangle', freqStart: 120, freqEnd: 58, dur: 0.12, gain: 0.06, delay: 0 });
    tone({ type: 'triangle', freqStart: 88, freqEnd: 48, dur: 0.11, gain: 0.045, delay: 0.06 });
  };

  const syncButton = () => {
    const btn = document.getElementById('soundToggle');
    if (!btn) return;
    btn.classList.toggle('is-muted', muted);
    btn.setAttribute('data-muted', muted ? 'true' : 'false');
    btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    btn.setAttribute('aria-label', muted ? 'Unmute sound effects' : 'Mute sound effects');
    const label = btn.querySelector('[data-sound-label]');
    if (label) label.textContent = muted ? 'SFX OFF' : 'SFX ON';
  };

  const setMuted = (nextMuted) => {
    muted = Boolean(nextMuted);
    syncButton();
    if (!muted) {
      unlock();
      playBlip(1);
    }
    window.dispatchEvent(new CustomEvent('zk:sfx-mute', { detail: { muted } }));
    return muted;
  };

  const toggleMute = () => setMuted(!muted);

  const bindButton = () => {
    const btn = document.getElementById('soundToggle');
    if (!btn || btn.dataset.zkSfxBound === '1') return;
    btn.dataset.zkSfxBound = '1';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      unlock();
      toggleMute();
    });
    syncButton();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindButton, { once: true });
  } else {
    bindButton();
  }

  window.zkSfx = {
    playJump,
    playLand,
    playOrb,
    playCheckpoint,
    playBlip,
    playHurt,
    toggleMute,
    setMuted,
    isMuted: () => muted
  };
})();
