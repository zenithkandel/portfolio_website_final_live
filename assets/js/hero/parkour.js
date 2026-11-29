/* ==========================================================================
   PARKOUR — Interactive Monochrome Articulated Stick-Figure Runner
   Jumps between real hero DOM elements, reacts to clicks/hovers/cursor,
   and supports optional arrow-key / WASD play.
   ========================================================================== */
(() => {
  'use strict';

  const hero = document.querySelector('.zk-hero');
  if (!hero) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'heroParkour';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;';
  hero.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0;
  let h = 0;
  let dpr = 1;
  let heroRect = hero.getBoundingClientRect();

  // Platforms derived from real DOM elements
  let platforms = [];
  const collectPlatforms = () => {
    heroRect = hero.getBoundingClientRect();
    const targets = hero.querySelectorAll('.zk-hero__title, .zk-hero__lead, .zk-link-line');
    const list = [];
    targets.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 10 && r.height > 10) {
        list.push({
          el,
          left: r.left - heroRect.left,
          right: r.right - heroRect.left,
          top: r.top - heroRect.top,
          bottom: r.bottom - heroRect.top
        });
      }
    });
    // Floor platform near bottom of hero
    list.push({
      el: null,
      left: 20,
      right: Math.max(200, w - 20),
      top: Math.max(120, h - 28),
      bottom: h
    });
    platforms = list;
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = hero.clientWidth;
    h = hero.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    collectPlatforms();
  };

  // Particle dust on jump/land
  const dust = [];
  const spawnDust = (x, y, count = 6) => {
    for (let i = 0; i < count; i++) {
      dust.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y - 2,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -Math.random() * 1.8 - 0.3,
        life: 1,
        r: Math.random() * 1.8 + 1
      });
    }
  };

  // Stick figure state
  const runner = {
    x: 120,
    y: 80,
    vx: 0,
    vy: 0,
    grounded: false,
    facing: 1,
    runCycle: 0,
    squash: 1,
    spin: 0,
    flipping: false,
    targetX: null,
    targetY: null,
    idleTimer: 0,
    nextHopAt: 90,
    mouseX: -999,
    mouseY: -999,
    active: false
  };

  const GRAVITY = 0.48;
  const JUMP_VY = -10.5;

  const jumpTo = (tx, ty) => {
    const dx = tx - runner.x;
    const dy = ty - runner.y;
    runner.facing = dx >= 0 ? 1 : -1;
    // Estimate flight time to land nicely on target
    const peakOffset = Math.min(-45, dy - 55);
    const vy = -Math.sqrt(Math.max(30, -2 * GRAVITY * peakOffset));
    const tUp = -vy / GRAVITY;
    const fallDist = Math.max(10, (runner.y + peakOffset) < ty ? (ty - (runner.y + peakOffset)) : 20);
    const tDown = Math.sqrt((2 * fallDist) / GRAVITY);
    const totalT = Math.max(18, tUp + tDown);

    runner.vx = dx / totalT;
    runner.vy = vy;
    runner.grounded = false;
    runner.squash = 1.24;
    runner.flipping = Math.abs(dx) > 160 || Math.random() < 0.35;
    runner.spin = 0;
    spawnDust(runner.x, runner.y, 7);
  };

  const pickRandomPlatformHop = () => {
    if (!platforms.length) return;
    const p = platforms[Math.floor(Math.random() * platforms.length)];
    const pad = Math.min(24, (p.right - p.left) * 0.2);
    const tx = p.left + pad + Math.random() * Math.max(10, (p.right - p.left) - pad * 2);
    const ty = p.top;
    jumpTo(tx, ty);
  };

  // Click anywhere in hero to make him leap there!
  hero.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    const r = hero.getBoundingClientRect();
    const tx = e.clientX - r.left;
    const ty = e.clientY - r.top;
    runner.nextHopAt = 160;
    jumpTo(tx, ty);
  });

  // Hovering a CTA link makes him jump right onto it!
  hero.querySelectorAll('.zk-link-line').forEach((link) => {
    link.addEventListener('mouseenter', () => {
      collectPlatforms();
      const r = link.getBoundingClientRect();
      const tx = r.left - heroRect.left + r.width * 0.35;
      const ty = r.top - heroRect.top;
      runner.nextHopAt = 180;
      jumpTo(tx, ty);
    });
  });

  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    runner.mouseX = e.clientX - r.left;
    runner.mouseY = e.clientY - r.top;
  }, { passive: true });

  // Optional keyboard play (Arrow keys / WASD)
  const keys = {};
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' '].includes(e.key) && document.activeElement === document.body) {
      keys[e.key] = true;
      runner.nextHopAt = 240;
      if ((e.key === 'ArrowUp' || e.key === ' ') && runner.grounded) {
        runner.vy = JUMP_VY;
        runner.grounded = false;
        runner.squash = 1.25;
        spawnDust(runner.x, runner.y, 6);
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
  });

  const getInk = () => (document.documentElement.getAttribute('data-theme') === 'light' ? '#09090b' : '#fafafa');
  const getMuted = () => (document.documentElement.getAttribute('data-theme') === 'light' ? 'rgba(9,9,11,0.35)' : 'rgba(250,250,250,0.35)');

  const drawStickFigure = (ink) => {
    ctx.save();
    ctx.translate(runner.x, runner.y);

    // Squash & stretch
    const sx = 1 / Math.sqrt(runner.squash);
    const sy = runner.squash;
    ctx.scale(runner.facing * sx, sy);

    if (runner.flipping && !runner.grounded) {
      ctx.translate(0, -22);
      ctx.rotate(runner.spin);
      ctx.translate(0, 22);
    }

    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const speed = Math.abs(runner.vx);
    const isRunning = runner.grounded && speed > 0.35;
    const t = runner.runCycle;

    // Slight forward lean when moving
    const lean = runner.grounded ? Math.min(0.22, speed * 0.04) : 0.14;
    const hipY = -20;
    const shoulderY = -36;
    const shoulderX = Math.sin(lean) * 14;
    const headX = shoulderX + 1.5;
    const headY = shoulderY - 7;

    // Head
    ctx.beginPath();
    ctx.arc(headX, headY, 4.8, 0, Math.PI * 2);
    ctx.stroke();

    // Torso
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();

    // Legs (2-segment knees)
    const legSwing = isRunning ? Math.sin(t) * 0.75 : (!runner.grounded ? 0.55 : 0.12);
    const kneeBendA = isRunning ? Math.max(0, Math.cos(t)) * 0.7 : (!runner.grounded ? 0.9 : 0.05);
    const kneeBendB = isRunning ? Math.max(0, -Math.cos(t)) * 0.7 : (!runner.grounded ? 0.45 : 0.05);

    const drawLimb = (ox, oy, a1, a2, l1, l2) => {
      const jx = ox + Math.sin(a1) * l1;
      const jy = oy + Math.cos(a1) * l1;
      const ex = jx + Math.sin(a1 - a2) * l2;
      const ey = jy + Math.cos(a1 - a2) * l2;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(jx, jy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    };

    // Back leg & front leg
    drawLimb(0, hipY, -legSwing, kneeBendB, 10.5, 10.5);
    drawLimb(0, hipY, legSwing, kneeBendA, 10.5, 10.5);

    // Arms (opposite to legs)
    const armSwing = isRunning ? Math.sin(t + Math.PI) * 0.7 : (!runner.grounded ? -0.9 : 0.15);
    drawLimb(shoulderX, shoulderY + 1, armSwing, -0.45, 8.5, 8.5);
    drawLimb(shoulderX, shoulderY + 1, -armSwing, -0.35, 8.5, 8.5);

    ctx.restore();
  };

  const update = () => {
    if (!runner.active) return;

    // Keyboard override
    if (keys['ArrowLeft']) { runner.vx = -3.4; runner.facing = -1; }
    else if (keys['ArrowRight']) { runner.vx = 3.4; runner.facing = 1; }

    // Autonomous parkour timer
    if (runner.grounded) {
      runner.idleTimer++;
      if (runner.mouseX > 0 && Math.abs(runner.vx) < 0.2) {
        runner.facing = runner.mouseX >= runner.x ? 1 : -1;
      }
      if (runner.idleTimer > runner.nextHopAt) {
        runner.idleTimer = 0;
        runner.nextHopAt = 95 + Math.random() * 120;
        pickRandomPlatformHop();
      }
    }

    const prevY = runner.y;
    runner.x += runner.vx;
    runner.y += runner.vy;
    if (!runner.grounded) {
      runner.vy += GRAVITY;
      if (runner.flipping) runner.spin += 0.26;
    }

    // Platform collision (landing on top edge while falling)
    let landed = false;
    if (runner.vy >= 0) {
      for (const p of platforms) {
        if (runner.x >= p.left - 6 && runner.x <= p.right + 6 && prevY <= p.top + 6 && runner.y >= p.top) {
          runner.y = p.top;
          if (!runner.grounded && runner.vy > 2.5) {
            runner.squash = 0.74;
            spawnDust(runner.x, runner.y, 6);
          }
          runner.vy = 0;
          runner.vx *= 0.82;
          runner.grounded = true;
          runner.flipping = false;
          landed = true;
          break;
        }
      }
    }

    if (!landed && runner.grounded) {
      // Check if walked off edge
      const stillOn = platforms.some((p) => runner.x >= p.left - 6 && runner.x <= p.right + 6 && Math.abs(runner.y - p.top) < 4);
      if (!stillOn) runner.grounded = false;
    }

    // Clamp to hero bounds
    if (runner.x < 16) { runner.x = 16; runner.vx = Math.abs(runner.vx) * 0.5; }
    if (runner.x > w - 16) { runner.x = w - 16; runner.vx = -Math.abs(runner.vx) * 0.5; }
    if (runner.y > h - 12) {
      runner.y = h - 12;
      runner.vy = 0;
      runner.vx *= 0.8;
      runner.grounded = true;
      runner.flipping = false;
    }

    // Smooth squash recovery & run cycle
    runner.squash += (1 - runner.squash) * 0.22;
    runner.runCycle += Math.abs(runner.vx) * 0.28;

    // Update dust
    for (let i = dust.length - 1; i >= 0; i--) {
      const d = dust[i];
      d.x += d.vx;
      d.y += d.vy;
      d.life -= 0.045;
      if (d.life <= 0) dust.splice(i, 1);
    }
  };

  const render = () => {
    ctx.clearRect(0, 0, w, h);
    if (runner.active) {
      const muted = getMuted();
      dust.forEach((d) => {
        ctx.fillStyle = muted;
        ctx.globalAlpha = Math.max(0, d.life);
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      drawStickFigure(getInk());
    }
    update();
    requestAnimationFrame(render);
  };

  const startRunner = () => {
    resize();
    if (platforms.length) {
      const titlePlat = platforms[0];
      runner.x = titlePlat.left + 40;
      runner.y = -30;
      runner.vy = 2;
      runner.vx = 1.4;
    }
    runner.active = true;
  };

  window.addEventListener('resize', resize, { passive: true });
  if (document.body.classList.contains('is-hero-ready')) {
    startRunner();
  } else {
    window.addEventListener('zk:loader-done', () => {
      setTimeout(startRunner, 350);
    }, { once: true });
  }

  requestAnimationFrame(render);
})();
