/* ==========================================================================
   PARKOUR — Interactive Monochrome Articulated Stick-Figure Runner
   - True 2-segment walking/running gait with knee lift & torso bob
   - "play with me" monochrome thought bubble
   - 35-second autonomous pause after any user interaction
   - Hard-landing / high-drop "ow!" hurt reaction
   - Supports Arrow keys / WASD / Space, click-to-leap, and link-hover perch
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
    list.push({
      el: null,
      left: 16,
      right: Math.max(200, w - 16),
      top: Math.max(120, h - 22),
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

  const dust = [];
  const spawnDust = (x, y, count = 6, spread = 2.4) => {
    for (let i = 0; i < count; i++) {
      dust.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y - 2,
        vx: (Math.random() - 0.5) * spread,
        vy: -Math.random() * 2.1 - 0.4,
        life: 1,
        r: Math.random() * 1.9 + 1
      });
    }
  };

  const INTERACTION_COOLDOWN_MS = 35000;
  const INITIAL_WAIT_MS = 5000;
  const GRAVITY = 0.46;
  const JUMP_VY = -10.8;
  const HURT_VY_THRESHOLD = 11.2;
  const HURT_LINES = ['ow, that hurt!', 'ouch! my knees', 'too high! ow', 'oof, hard landing'];

  const runner = {
    x: 120,
    y: 80,
    vx: 0,
    vy: 0,
    grounded: true,
    coyoteFrames: 0,
    facing: 1,
    runCycle: 0,
    squash: 1,
    spin: 0,
    flipping: false,
    idleFrames: 0,
    nextHopAt: 110,
    mouseX: -999,
    mouseY: -999,
    active: false,
    autoWalkTarget: null,
    autoGravity: false,
    startedAt: 0,
    lastInteractionAt: -INTERACTION_COOLDOWN_MS,
    hasInteractedOnce: false,
    bubbleText: 'play with me · ← ↑ →',
    bubbleUntil: 0,
    hurtUntil: 0
  };

  const markInteracted = () => {
    runner.lastInteractionAt = performance.now();
    runner.hasInteractedOnce = true;
    runner.idleFrames = 0;
    if (performance.now() > runner.hurtUntil) {
      runner.bubbleUntil = 0;
    }
  };

  const isManualMode = () => (performance.now() - runner.lastInteractionAt) < INTERACTION_COOLDOWN_MS;

  const say = (text, durationMs = 2400) => {
    runner.bubbleText = text;
    runner.bubbleUntil = performance.now() + durationMs;
  };

  const jumpTo = (tx, ty, isAuto = false) => {
    const dx = tx - runner.x;
    const dy = ty - runner.y;
    runner.facing = dx >= 0 ? 1 : -1;
    runner.autoWalkTarget = null;
    runner.autoGravity = isAuto;
    const g = isAuto ? 0.22 : GRAVITY;
    const peakOffset = Math.min(isAuto ? -32 : -45, dy - (isAuto ? 42 : 60));
    const vy = -Math.sqrt(Math.max(24, -2 * g * peakOffset));
    const tUp = -vy / g;
    const fallDist = Math.max(10, (runner.y + peakOffset) < ty ? (ty - (runner.y + peakOffset)) : 20);
    const tDown = Math.sqrt((2 * fallDist) / g);
    const totalT = Math.max(24, tUp + tDown);

    runner.vx = dx / totalT;
    runner.vy = vy;
    runner.grounded = false;
    runner.squash = isAuto ? 1.12 : 1.24;
    runner.flipping = !isAuto && (Math.abs(dx) > 170 || Math.random() < 0.3);
    runner.spin = 0;
    spawnDust(runner.x, runner.y, isAuto ? 3 : 7);
  };

  const pickRandomPlatformHop = () => {
    if (!platforms.length) return;
    const currentPlat = platforms.find((p) => runner.x >= p.left - 6 && runner.x <= p.right + 6 && Math.abs(runner.y - p.top) < 4);
    if (currentPlat && (currentPlat.right - currentPlat.left) > 90 && Math.random() < 0.5) {
      // Gentle stroll along current platform
      const pad = 24;
      runner.autoWalkTarget = currentPlat.left + pad + Math.random() * ((currentPlat.right - currentPlat.left) - pad * 2);
      return;
    }
    const p = platforms[Math.floor(Math.random() * platforms.length)];
    const pad = Math.min(24, (p.right - p.left) * 0.2);
    const tx = p.left + pad + Math.random() * Math.max(10, (p.right - p.left) - pad * 2);
    jumpTo(tx, p.top, true);
  };

  // Click anywhere in hero to leap there
  hero.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    markInteracted();
    const r = hero.getBoundingClientRect();
    jumpTo(e.clientX - r.left, e.clientY - r.top);
  });

  // Hovering a CTA link makes him jump onto it
  hero.querySelectorAll('.zk-link-line').forEach((link) => {
    link.addEventListener('mouseenter', () => {
      markInteracted();
      collectPlatforms();
      const r = link.getBoundingClientRect();
      jumpTo(r.left - heroRect.left + r.width * 0.35, r.top - heroRect.top);
    });
  });

  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    runner.mouseX = e.clientX - r.left;
    runner.mouseY = e.clientY - r.top;
  }, { passive: true });

  // Responsive Keyboard Controls (Arrows + WASD + Space)
  const keys = { left: false, right: false };

  const triggerJump = () => {
    if (runner.grounded || runner.coyoteFrames > 0) {
      runner.vy = JUMP_VY;
      runner.grounded = false;
      runner.coyoteFrames = 0;
      runner.squash = 1.26;
      runner.flipping = false;
      spawnDust(runner.x, runner.y, 7);
    }
  };

  window.addEventListener('keydown', (e) => {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
      e.preventDefault();
      keys.left = true;
      markInteracted();
    } else if (k === 'ArrowRight' || k === 'd' || k === 'D') {
      e.preventDefault();
      keys.right = true;
      markInteracted();
    } else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') {
      if (window.scrollY < hero.offsetHeight * 0.7) e.preventDefault();
      markInteracted();
      triggerJump();
    }
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
  });

  const isLight = () => document.documentElement.getAttribute('data-theme') === 'light';
  const getInk = () => (isLight() ? '#09090b' : '#fafafa');
  const getBg = () => (isLight() ? '#fafafa' : '#09090b');
  const getMuted = () => (isLight() ? 'rgba(9,9,11,0.35)' : 'rgba(250,250,250,0.35)');
  const getRule = () => (isLight() ? 'rgba(9,9,11,0.28)' : 'rgba(250,250,250,0.28)');

  const drawThoughtBubble = (ink, bg, rule) => {
    const now = performance.now();
    const inInitial5s = (now - runner.startedAt) < INITIAL_WAIT_MS;
    const activeHurt = isManualMode() && now < runner.bubbleUntil;

    let text = null;
    if (activeHurt) text = runner.bubbleText;
    else if (!runner.hasInteractedOnce && inInitial5s) text = 'play with me · ← ↑ →';

    if (!text) return;

    ctx.save();
    ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
    const padX = 10;
    const bw = ctx.measureText(text).width + padX * 2;
    const bh = 24;
    const bx = Math.max(10, Math.min(w - bw - 10, runner.x - bw / 2));
    const by = Math.max(74, runner.y - 78);

    // Thought dots
    ctx.fillStyle = bg;
    ctx.strokeStyle = rule;
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 6);
    ctx.fill();
    ctx.stroke();

    // Two tiny thought circles leading to head
    ctx.beginPath();
    ctx.arc(runner.x, by + bh + 5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(runner.x, by + bh + 11, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + bw / 2, by + bh / 2 + 0.5);
    ctx.restore();
  };

  const drawStickFigure = (ink) => {
    ctx.save();
    ctx.translate(runner.x, runner.y);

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
    const isMoving = runner.grounded && speed > 0.25;
    const t = runner.runCycle;
    const isHurt = performance.now() < runner.hurtUntil;

    // Natural vertical bob while walking/running
    const bob = isMoving ? Math.abs(Math.sin(t)) * 2.4 : (isHurt ? 3.5 : 0);
    const lean = runner.grounded ? Math.min(0.24, speed * 0.045) : 0.14;
    const hipY = -20 + bob;
    const shoulderY = -36 + bob;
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

    // Articulated 2-segment limb solver (hips/shoulders -> knee/elbow -> foot/hand)
    const drawLeg = (phase) => {
      if (!runner.grounded) {
        const thigh = phase > 0 ? 0.65 : -0.4;
        const knee = phase > 0 ? 1.1 : 0.55;
        const kx = Math.sin(thigh) * 10.5;
        const ky = hipY + Math.cos(thigh) * 10.5;
        const fx = kx + Math.sin(thigh - knee) * 10.5;
        const fy = ky + Math.cos(thigh - knee) * 10.5;
        ctx.beginPath();
        ctx.moveTo(0, hipY);
        ctx.lineTo(kx, ky);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        return;
      }

      if (!isMoving) {
        const stance = phase > 0 ? 0.14 : -0.14;
        const kx = Math.sin(stance) * 10;
        const ky = hipY + 10;
        ctx.beginPath();
        ctx.moveTo(0, hipY);
        ctx.lineTo(kx, ky);
        ctx.lineTo(kx * 1.1, 0);
        ctx.stroke();
        return;
      }

      // Smooth stride with real knee lift on forward swing
      const swing = Math.sin(t + phase);
      const lift = Math.max(0, Math.cos(t + phase));
      const thighAngle = swing * 0.72;
      const kneeBend = lift * 0.95 + 0.12;
      const kx = Math.sin(thighAngle) * 10.5;
      const ky = hipY + Math.cos(thighAngle) * 10.5;
      const fx = kx + Math.sin(thighAngle - kneeBend) * 10.5;
      const fy = Math.min(0, ky + Math.cos(thighAngle - kneeBend) * 10.5);

      ctx.beginPath();
      ctx.moveTo(0, hipY);
      ctx.lineTo(kx, ky);
      ctx.lineTo(fx, fy);
      ctx.stroke();
    };

    const drawArm = (phase) => {
      const swing = isMoving ? Math.sin(t + phase) * 0.65 : (!runner.grounded ? -0.95 : 0.14 * (phase > 0 ? 1 : -1));
      const elbowBend = isMoving ? -0.45 : -0.25;
      const ex = shoulderX + Math.sin(swing) * 8.5;
      const ey = shoulderY + 1 + Math.cos(swing) * 8.5;
      const hx = ex + Math.sin(swing - elbowBend) * 8.5;
      const hy = ey + Math.cos(swing - elbowBend) * 8.5;
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY + 1);
      ctx.lineTo(ex, ey);
      ctx.lineTo(hx, hy);
      ctx.stroke();
    };

    drawLeg(Math.PI);
    drawLeg(0);
    drawArm(0);
    drawArm(Math.PI);

    ctx.restore();
  };

  const update = () => {
    if (!runner.active) return;

    const now = performance.now();
    const manual = isManualMode();
    const inInitial5s = (now - runner.startedAt) < INITIAL_WAIT_MS;

    // Smooth horizontal acceleration for keyboard walking
    if (keys.left && !keys.right) {
      runner.autoWalkTarget = null;
      runner.autoGravity = false;
      runner.vx += (-3.6 - runner.vx) * 0.22;
      runner.facing = -1;
    } else if (keys.right && !keys.left) {
      runner.autoWalkTarget = null;
      runner.autoGravity = false;
      runner.vx += (3.6 - runner.vx) * 0.22;
      runner.facing = 1;
    } else if (!manual && runner.grounded && runner.autoWalkTarget !== null) {
      const dist = runner.autoWalkTarget - runner.x;
      if (Math.abs(dist) < 4) {
        runner.autoWalkTarget = null;
        runner.vx = 0;
      } else {
        runner.facing = dist > 0 ? 1 : -1;
        runner.vx += (runner.facing * 1.15 - runner.vx) * 0.12;
      }
    } else if (runner.grounded) {
      runner.vx *= 0.78;
      if (Math.abs(runner.vx) < 0.08) runner.vx = 0;
    }

    // Autonomous parkour ONLY after initial 5s and 35s cooldown after interaction
    if (runner.grounded) {
      runner.coyoteFrames = 6;
      runner.idleFrames++;
      if (!keys.left && !keys.right && runner.autoWalkTarget === null && runner.mouseX > 0 && Math.abs(runner.vx) < 0.2) {
        runner.facing = runner.mouseX >= runner.x ? 1 : -1;
      }
      if (!inInitial5s && !manual && runner.autoWalkTarget === null && runner.idleFrames > runner.nextHopAt) {
        runner.idleFrames = 0;
        runner.nextHopAt = 220 + Math.random() * 160;
        pickRandomPlatformHop();
      }
    } else if (runner.coyoteFrames > 0) {
      runner.coyoteFrames--;
    }

    const prevY = runner.y;
    runner.x += runner.vx;
    runner.y += runner.vy;
    if (!runner.grounded) {
      runner.vy += runner.autoGravity ? 0.22 : GRAVITY;
      if (runner.flipping) runner.spin += 0.26;
    }

    // Platform collision
    let landed = false;
    if (runner.vy >= 0) {
      for (const p of platforms) {
        if (runner.x >= p.left - 6 && runner.x <= p.right + 6 && prevY <= p.top + 8 && runner.y >= p.top) {
          const impactVy = runner.vy;
          runner.y = p.top;
          if (!runner.grounded && impactVy > 2.5) {
            if (manual && impactVy >= HURT_VY_THRESHOLD) {
              runner.squash = 0.56;
              runner.hurtUntil = performance.now() + 2200;
              spawnDust(runner.x, runner.y, 14, 4.5);
              say(HURT_LINES[Math.floor(Math.random() * HURT_LINES.length)], 2200);
            } else {
              runner.squash = 0.76;
              spawnDust(runner.x, runner.y, 6);
            }
          }
          runner.vy = 0;
          if (!keys.left && !keys.right) runner.vx *= 0.8;
          runner.grounded = true;
          runner.flipping = false;
          landed = true;
          break;
        }
      }
    }

    if (!landed && runner.grounded) {
      const stillOn = platforms.some((p) => runner.x >= p.left - 6 && runner.x <= p.right + 6 && Math.abs(runner.y - p.top) < 4);
      if (!stillOn) runner.grounded = false;
    }

    // Bounds
    if (runner.x < 16) { runner.x = 16; runner.vx = Math.max(0, runner.vx); }
    if (runner.x > w - 16) { runner.x = w - 16; runner.vx = Math.min(0, runner.vx); }
    if (runner.y > h - 12) {
      const impactVy = runner.vy;
      runner.y = h - 12;
      if (!runner.grounded && manual && impactVy >= HURT_VY_THRESHOLD) {
        runner.squash = 0.56;
        runner.hurtUntil = performance.now() + 2200;
        spawnDust(runner.x, runner.y, 14, 4.5);
        say(HURT_LINES[Math.floor(Math.random() * HURT_LINES.length)], 2200);
      }
      runner.vy = 0;
      runner.grounded = true;
      runner.flipping = false;
    }

    runner.squash += (1 - runner.squash) * 0.22;
    runner.runCycle += Math.abs(runner.vx) * 0.085;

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
      drawThoughtBubble(getInk(), getBg(), getRule());
    }
    update();
    requestAnimationFrame(render);
  };

  const startRunner = () => {
    resize();
    if (platforms.length) {
      const titlePlat = platforms[0];
      runner.x = titlePlat.left + 44;
      runner.y = -30;
      runner.vy = 2;
      runner.vx = 0.8;
      runner.grounded = false;
    }
    runner.startedAt = performance.now();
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
