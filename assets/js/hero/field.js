/* ==========================================================================
   FIELD — Subtle Monochrome Dot-Matrix Canvas
   Reacts gently to cursor on desktop; static & low-power on touch/reduced-motion.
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
  let rafId = null;

  const SPACING = 34;
  const RADIUS = 140;

  const getDotColor = () => {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    return isLight ? '9, 9, 11' : '250, 250, 250';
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
    ctx.clearRect(0, 0, w, h);
    const rgb = getDotColor();
    const cols = Math.ceil(w / SPACING);
    const rows = Math.ceil(h / SPACING);

    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        let x = c * SPACING + 16;
        let y = r * SPACING + 16;
        let alpha = 0.08;
        let size = 1;

        if (!prefersReduced && !isTouch && mouseX > -1000) {
          const dx = x - mouseX;
          const dy = y - mouseY;
          const dist = Math.hypot(dx, dy);
          if (dist < RADIUS) {
            const factor = 1 - dist / RADIUS;
            alpha = 0.08 + factor * 0.34;
            size = 1 + factor * 1.1;
            const push = factor * 6;
            x += (dx / (dist || 1)) * push;
            y += (dy / (dist || 1)) * push;
          }
        }

        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const loop = () => {
    draw();
    rafId = null;
  };

  if (!prefersReduced && !isTouch) {
    window.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
      if (!rafId) rafId = requestAnimationFrame(loop);
    }, { passive: true });

    window.addEventListener('pointerleave', () => {
      mouseX = -9999;
      mouseY = -9999;
      if (!rafId) rafId = requestAnimationFrame(loop);
    });
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('zk:theme-change', draw);
  resize();
})();
