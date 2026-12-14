/* ==========================================================================
   FIELD — Living Monochrome Drafting Matrix Canvas
   Subtle breathing wave, cursor proximity lift, Zenith shockwave ripples,
   and automatic offscreen/hidden/reduced-motion pause.
   ========================================================================== */
(() => {
  'use strict';

  const canvas = document.getElementById('heroField');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(pointer: coarse)').matches;

  let w = 0;
  let h = 0;
  let dpr = 1;
  let mouseX = -9999;
  let mouseY = -9999;
  let zenithX = -9999;
  let zenithY = -9999;
  let heroVisible = true;
  let rafId = null;
  let phase = 0;

  const impulses = [];
  const SPACING = 34;
  const CURSOR_RADIUS = 160;
  const ZENITH_RADIUS = 130;

  const getRgb = () => {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    return isLight ? '9, 9, 11' : '250, 250, 250';
  };

  window.zkFieldImpulse = (x, y, strength = 1) => {
    if (prefersReduced || !heroVisible) return;
    const rect = canvas.getBoundingClientRect();
    const lx = x - rect.left;
    const ly = y - rect.top;
    if (ly < -120 || ly > h + 120) return;
    impulses.push({
      x: lx,
      y: ly,
      r: 8,
      maxR: 150 + strength * 75,
      strength: Math.min(1.8, Math.max(0.4, strength)),
      life: 1
    });
    if (impulses.length > 6) impulses.shift();
  };

  window.zkFieldZenith = (x, y) => {
    const rect = canvas.getBoundingClientRect();
    zenithX = x - rect.left;
    zenithY = y - rect.top;
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  };

  const draw = () => {
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    const rgb = getRgb();
    const cols = Math.ceil(w / SPACING);
    const rows = Math.ceil(h / SPACING);

    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        let x = c * SPACING + 16;
        let y = r * SPACING + 16;

        const wave = prefersReduced ? 0 : Math.sin(phase * 0.9 + c * 0.28 + r * 0.22);
        let alpha = 0.065 + (wave + 1) * 0.028;
        let size = 1 + (wave > 0.65 ? (wave - 0.65) * 0.7 : 0);

        if (!prefersReduced && !isTouch && mouseX > -1000) {
          const dx = x - mouseX;
          const dy = y - mouseY;
          const dist = Math.hypot(dx, dy);
          if (dist < CURSOR_RADIUS) {
            const factor = 1 - dist / CURSOR_RADIUS;
            alpha += factor * 0.24;
            size += factor * 0.95;
            const push = factor * 6.5;
            x += (dx / (dist || 1)) * push;
            y += (dy / (dist || 1)) * push;
          }
        }

        if (!prefersReduced && zenithX > -1000 && zenithY > -120 && zenithY < h + 120) {
          const zdx = x - zenithX;
          const zdy = y - (zenithY - 26);
          const zdist = Math.hypot(zdx, zdy);
          if (zdist < ZENITH_RADIUS) {
            const zf = 1 - zdist / ZENITH_RADIUS;
            alpha += zf * 0.16;
            size += zf * 0.65;
          }
        }

        for (let k = 0; k < impulses.length; k++) {
          const imp = impulses[k];
          const idx = x - imp.x;
          const idy = y - imp.y;
          const idist = Math.hypot(idx, idy);
          const ringDist = Math.abs(idist - imp.r);
          if (ringDist < 38) {
            const rf = (1 - ringDist / 38) * imp.life * imp.strength;
            alpha += rf * 0.28;
            size += rf * 1.15;
            if (idist > 1) {
              x += (idx / idist) * rf * 5;
              y += (idy / idist) * rf * 5;
            }
          }
        }

        ctx.fillStyle = `rgba(${rgb}, ${Math.min(0.46, alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const tick = () => {
    rafId = null;
    if (prefersReduced || document.hidden || !heroVisible) return;

    phase += 0.022;
    for (let i = impulses.length - 1; i >= 0; i--) {
      const imp = impulses[i];
      imp.r += 5.2;
      imp.life -= 0.028;
      if (imp.life <= 0 || imp.r >= imp.maxR) impulses.splice(i, 1);
    }

    draw();
    rafId = requestAnimationFrame(tick);
  };

  const ensureLoop = () => {
    if (!prefersReduced && !document.hidden && heroVisible && !rafId) {
      rafId = requestAnimationFrame(tick);
    }
  };

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      heroVisible = entries[0] ? entries[0].isIntersecting : true;
      if (heroVisible) ensureLoop();
    }, { threshold: 0.05 });
    const sec = canvas.closest('section') || canvas;
    obs.observe(sec);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && heroVisible) ensureLoop();
  });

  if (!prefersReduced && !isTouch) {
    window.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    }, { passive: true });

    window.addEventListener('pointerleave', () => {
      mouseX = -9999;
      mouseY = -9999;
    });
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('zk:theme-change', draw);
  resize();
  ensureLoop();
})();
