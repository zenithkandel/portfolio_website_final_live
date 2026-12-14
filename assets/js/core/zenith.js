/* ==========================================================================
   ZENITH — Site-Wide Interactive Monochrome 2D Physics & Game Engine
   - Scaled protagonist (1.78x in Hero, 1.30x in sections) with expressive gaze,
     blinking, Verlet scarf ribbon, dash afterimages, and double-jump flips.
   - Click/drag & fling Zenith with pointer or touch across Hero rails,
     elastic catenary trampoline, navbar hooks, About stairs, and Work pedestals.
   - Collects canvas monochrome geometric sparks (no DOM clutter) and triggers
     reactive dot-matrix shockwaves via window.zkFieldImpulse.
   - Drives live Kathmandu clock readout (#heroClock) and #heroSparks datum.
   ========================================================================== */
(() => {
  'use strict';

  const hero = document.querySelector('.zk-hero');
  if (!hero) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    // Still keep clock readable even when motion is disabled
    const clockEl = document.getElementById('heroClock');
    if (clockEl && window.Intl) {
      try {
        const fmt = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Kathmandu',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        });
        clockEl.textContent = `KTM ${fmt.format(new Date())} NPT`;
      } catch (_) {}
    }
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.id = 'zenithCanvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:101;';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0;
  let h = 0;
  let dpr = 1;
  let platforms = [];
  let navHooks = [];
  let trampZone = null;
  let trampSag = 0;
  let trampVel = 0;
  let navBarBottom = 68;
  let lastScrollY = window.scrollY;
  let currentLandedEl = null;

  const sfx = (method, arg) => {
    const api = window.zkSfx;
    if (api && typeof api[method] === 'function') {
      api[method](arg);
    }
  };

  const pulseField = (x, y, strength) => {
    if (typeof window.zkFieldImpulse === 'function') {
      window.zkFieldImpulse(x, y, strength);
    }
  };

  // Live Kathmandu datum clock
  const updateClock = () => {
    const el = document.getElementById('heroClock');
    if (!el) return;
    try {
      const fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kathmandu',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
      el.textContent = `KTM ${fmt.format(new Date())}`;
    } catch (_) {
      el.textContent = 'KTM NPT';
    }
  };
  updateClock();
  setInterval(() => {
    if (!document.hidden) updateClock();
  }, 1000);

  // Subtle geometric collectible sparks anchored to Hero / page elements (drawn cleanly on canvas)
  let sparks = [];
  let collectedSparksCount = 0;

  const syncDatumSparks = () => {
    const el = document.getElementById('heroSparks');
    if (!el) return;
    const total = sparks.length;
    el.textContent = `sparks ${collectedSparksCount}/${total}`;
  };

  const rebuildSparks = () => {
    const next = [];
    const upper = document.querySelector('.zk-hero__rail--upper');
    const mid = document.querySelector('.zk-hero__rail--mid');
    const tr = document.getElementById('heroTrampoline');
    const title = document.querySelector('.zk-hero__title');

    if (title) {
      next.push({ id: 'hero-title', el: title, offsetX: 0.78, offsetY: -36, collected: false, phase: 0.2 });
    }
    if (upper) {
      next.push({ id: 'hero-upper', el: upper, offsetX: 0.45, offsetY: -44, collected: false, phase: 1.1 });
    }
    if (mid) {
      next.push({ id: 'hero-mid', el: mid, offsetX: 0.28, offsetY: -48, collected: false, phase: 2.3 });
    }
    if (tr) {
      next.push({ id: 'hero-tramp-low', el: tr, offsetX: 0.5, offsetY: -56, collected: false, phase: 3.1 });
      next.push({ id: 'hero-tramp-high', el: tr, offsetX: 0.5, offsetY: -124, collected: false, phase: 4.4 });
    }

    const oldMap = new Map(sparks.map((s) => [s.id, s.collected]));
    next.forEach((s) => {
      if (oldMap.get(s.id)) s.collected = true;
    });
    sparks = next;
    collectedSparksCount = sparks.filter((s) => s.collected).length;
    syncDatumSparks();
  };

  const collectGeometry = () => {
    if (!w || !h) {
      w = window.innerWidth;
      h = window.innerHeight;
    }

    const navEl = document.querySelector('.zk-nav');
    if (navEl) navBarBottom = navEl.getBoundingClientRect().bottom + 2;

    const targets = document.querySelectorAll(
      '.zk-hero__title, .zk-hero__lead, .zk-link-line, .zk-hero__rail, .zk-step, .zk-pedestal, .zk-cnode'
    );
    const list = [];
    targets.forEach((el) => {
      let r = el.getBoundingClientRect();
      if (el.classList.contains('zk-hero__title') || el.classList.contains('zk-hero__lead')) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const textRect = range.getBoundingClientRect();
        if (textRect.width > 10 && textRect.height > 10) r = textRect;
      }
      if (r.width > 10 && r.height > 10 && r.top >= navBarBottom + 18 && r.top <= h - 18) {
        const surfaceY = el.classList.contains('zk-hero__rail') ? r.bottom - 1 : r.top;
        list.push({
          el,
          left: r.left,
          right: r.right,
          top: surfaceY,
          bottom: r.bottom
        });
      }
    });

    // Bottom viewport floor
    list.push({
      el: null,
      left: 16,
      right: Math.max(200, w - 16),
      top: Math.max(140, h - 22),
      bottom: h
    });
    platforms = list;

    const tr = document.getElementById('heroTrampoline');
    if (tr) {
      const trRect = tr.getBoundingClientRect();
      if (trRect.width > 40 && trRect.bottom > navBarBottom + 20 && trRect.top < h - 10) {
        trampZone = {
          el: tr,
          left: trRect.left + 8,
          right: trRect.right - 8,
          y: trRect.top + trRect.height * 0.56
        };
      } else {
        trampZone = null;
      }
    } else {
      trampZone = null;
    }

    const hooks = [];
    document.querySelectorAll('.zk-nav__brand, .zk-nav__link, #soundToggle, .zk-theme-btn, .zk-menu-btn').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        hooks.push({
          el,
          left: r.left,
          right: r.right,
          grabY: navBarBottom,
          centerX: r.left + r.width / 2
        });
      }
    });
    navHooks = hooks;
  };

  window.zkRefreshPlatforms = collectGeometry;

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    collectGeometry();
    rebuildSparks();
  };

  const dust = [];
  const burstRings = [];
  const afterimages = [];

  const spawnDust = (x, y, count = 6, spread = 2.6) => {
    for (let i = 0; i < count; i++) {
      dust.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y - 2,
        vx: (Math.random() - 0.5) * spread,
        vy: -Math.random() * 2.2 - 0.5,
        life: 1,
        r: Math.random() * 2 + 1
      });
    }
  };

  const spawnBurst = (x, y, count = 12, maxR = 32) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 1.8 + Math.random() * 2.4;
      dust.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        r: Math.random() * 1.8 + 1.1
      });
    }
    burstRings.push({ x, y, r: 6, maxR, life: 1 });
  };

  const INTERACTION_COOLDOWN_MS = 32000;
  const INITIAL_WAIT_MS = 4200;
  const GRAVITY = 0.45;
  const JUMP_VY = -11.2;
  const TRAMP_VY = -15.6;
  const HURT_VY_THRESHOLD = 16.5;
  const HURT_LINES = ['ow, my knees', 'ouch! hard landing', 'too fast! ow', 'oof, felt that'];

  const scarf = Array.from({ length: 5 }, () => ({ x: 120, y: 80, ox: 120, oy: 80 }));

  const zenith = {
    x: 120,
    y: 80,
    vx: 0,
    vy: 0,
    scale: 1.75,
    grounded: false,
    hanging: false,
    hungHook: null,
    swing: null,
    themeSwap: null,
    hangSway: 0,
    pullUp: 0,
    pullUpVel: 0,
    pushUp: false,
    pushUpPhase: 0,
    pushUpReps: 0,
    sitting: false,
    waving: false,
    doubleJumpReady: true,
    dashCooldown: 0,
    dashTimer: 0,
    dragging: false,
    dragOffsetY: 28,
    dragVx: 0,
    dragVy: 0,
    dragStartX: 0,
    dragStartY: 0,
    dropCooldown: 0,
    dropThroughY: -1,
    targetEl: null,
    lastDownTap: 0,
    lastLeftTap: 0,
    lastRightTap: 0,
    coyoteFrames: 0,
    facing: 1,
    runCycle: 0,
    squash: 1,
    spin: 0,
    flipping: false,
    idleFrames: 0,
    nextHopAt: 135,
    blinkFrames: 0,
    nextBlinkAt: 180,
    mouseX: -999,
    mouseY: -999,
    active: false,
    autoWalkTarget: null,
    autoGravity: false,
    startedAt: 0,
    lastInteractionAt: -INTERACTION_COOLDOWN_MS,
    hasInteractedOnce: false,
    bubbleText: 'drag me or use arrow keys',
    bubbleUntil: 0,
    hurtUntil: 0,
    happyUntil: 0
  };

  const getDesiredScale = () => {
    const inHero = window.scrollY < h * 0.48;
    const isNarrow = w <= 820;
    if (inHero) return isNarrow ? 1.46 : 1.78;
    return isNarrow ? 1.15 : 1.32;
  };

  const markInteracted = () => {
    zenith.lastInteractionAt = performance.now();
    zenith.hasInteractedOnce = true;
    zenith.idleFrames = 0;
    zenith.sitting = false;
    const hintEl = document.querySelector('.zk-hero__hint');
    if (hintEl) hintEl.classList.add('is-faded');
    if (performance.now() > zenith.hurtUntil && performance.now() > zenith.happyUntil) {
      zenith.bubbleUntil = 0;
    }
  };

  const isManualMode = () => (performance.now() - zenith.lastInteractionAt) < INTERACTION_COOLDOWN_MS;

  const say = (text, durationMs = 2200) => {
    zenith.bubbleText = text;
    zenith.bubbleUntil = performance.now() + durationMs;
  };

  const notifyLanded = (el) => {
    if (currentLandedEl && currentLandedEl !== el) {
      currentLandedEl.classList.remove('is-zenith-here');
    }
    currentLandedEl = el || null;
    if (el) {
      el.classList.add('is-zenith-here');
      window.dispatchEvent(new CustomEvent('zk:zenith-land', { detail: { el } }));
    }
  };

  const pushAfterimage = () => {
    afterimages.push({
      x: zenith.x,
      y: zenith.y,
      facing: zenith.facing,
      scale: zenith.scale,
      flip: zenith.flipping ? zenith.spin : 0,
      life: 0.42
    });
    if (afterimages.length > 6) afterimages.shift();
  };

  const triggerDash = (dir) => {
    if (zenith.dashCooldown > 0 || zenith.dragging || zenith.hanging || zenith.swing) return;
    markInteracted();
    zenith.facing = dir;
    zenith.vx = dir * 13.5;
    if (!zenith.grounded) zenith.vy *= 0.25;
    zenith.dashTimer = 11;
    zenith.dashCooldown = 36;
    zenith.squash = 1.28;
    spawnDust(zenith.x, zenith.y - 16, 10, 3.8);
    pulseField(zenith.x, zenith.y - 20, 0.9);
    sfx('playBlip', 2);
  };

  const jumpTo = (tx, ty, isAuto = false, targetEl = null) => {
    const leavingNav = zenith.hanging || zenith.y <= navBarBottom + 36;
    zenith.hanging = false;
    zenith.hungHook = null;
    zenith.swing = null;
    zenith.pushUp = false;
    zenith.sitting = false;
    zenith.dragging = false;
    zenith.targetEl = targetEl;
    zenith.dropThroughY = targetEl ? ty - 6 : -1;
    if (leavingNav || targetEl) {
      zenith.dropCooldown = Math.max(zenith.dropCooldown, 14);
    }
    const dx = tx - zenith.x;
    const dy = ty - zenith.y;
    zenith.facing = dx >= 0 ? 1 : -1;
    zenith.autoWalkTarget = null;
    zenith.autoGravity = isAuto;
    const g = isAuto ? 0.32 : GRAVITY;
    const peakOffset = Math.min(isAuto ? -38 : -52, dy - (isAuto ? 50 : 66));
    const vy = -Math.sqrt(Math.max(28, -2 * g * peakOffset));
    const tUp = -vy / g;
    const fallDist = Math.max(10, (zenith.y + peakOffset) < ty ? (ty - (zenith.y + peakOffset)) : 20);
    const tDown = Math.sqrt((2 * fallDist) / g);
    const totalT = Math.max(20, tUp + tDown);

    zenith.vx = dx / totalT;
    zenith.vy = vy;
    zenith.grounded = false;
    zenith.doubleJumpReady = true;
    zenith.squash = isAuto ? 1.12 : 1.26;
    zenith.flipping = !isAuto && (Math.abs(dx) > 165 || Math.random() < 0.32);
    zenith.spin = 0;
    spawnDust(zenith.x, zenith.y, isAuto ? 3 : 8);
    if (!isAuto) sfx('playJump');
  };

  const jumpToNavHook = (hook, isAuto = false) => {
    if (!hook) return;
    if (currentLandedEl) notifyLanded(null);
    const tx = hook.centerX;
    const ty = hook.grabY;
    const dx = tx - zenith.x;
    const fromNav = zenith.hanging || zenith.y <= navBarBottom + 16;
    zenith.facing = dx >= 0 ? 1 : -1;
    zenith.hanging = false;
    zenith.hungHook = null;
    zenith.grounded = false;
    zenith.sitting = false;
    zenith.pushUp = false;
    zenith.dragging = false;
    zenith.autoWalkTarget = null;
    zenith.dropCooldown = 0;
    zenith.vx = 0;
    zenith.vy = 0;

    const dist = Math.hypot(dx, ty - zenith.y);
    const dur = fromNav
      ? Math.max(220, Math.min(720, 140 + Math.abs(dx) * 0.75))
      : Math.max(260, Math.min(500, 200 + dist * 0.35));

    zenith.swing = {
      fromNav,
      startX: zenith.x,
      startY: zenith.y,
      hook,
      startTime: performance.now(),
      dur,
      arcHeight: fromNav ? 0 : Math.min(92, 34 + Math.abs(dx) * 0.1)
    };
    if (!fromNav) {
      spawnDust(zenith.x, zenith.y, isAuto ? 3 : 7);
      if (!isAuto) sfx('playJump');
    } else if (!isAuto) {
      sfx('playBlip', 0);
    }
  };

  window.zkZenithThemeSwap = (nextTheme, btnEl, onSwap) => {
    if (!zenith.active) { onSwap(); return; }
    if (zenith.themeSwap) {
      btnEl.style.opacity = '';
      zenith.themeSwap.onSwap();
      zenith.themeSwap = null;
      return;
    }
    markInteracted();
    collectGeometry();
    const hook = navHooks.find((hk) => hk.el === btnEl);
    if (!hook) { onSwap(); return; }

    const btnRect = btnEl.getBoundingClientRect();
    zenith.themeSwap = {
      nextTheme,
      oldTheme: nextTheme === 'light' ? 'dark' : 'light',
      btnEl,
      btnX: btnRect.left + btnRect.width / 2,
      btnY: btnRect.top + btnRect.height / 2,
      hook,
      onSwap,
      swapped: false,
      startSwapAt: 0
    };
    jumpToNavHook(hook, false);
  };

  window.zkZenithEnterSection = () => {
    if (currentLandedEl) notifyLanded(null);
    collectGeometry();
    if (zenith.hanging) {
      zenith.hanging = false;
      zenith.hungHook = null;
      zenith.dropCooldown = 30;
    }
    const realPlats = platforms.filter((p) => p.el !== null);
    if (realPlats.length) {
      const target = realPlats[0];
      jumpTo(target.left + (target.right - target.left) * 0.5, target.top, true, target.el);
    }
  };

  const pickRandomAutoMove = () => {
    if (!platforms.length || zenith.dragging) return;
    const inHero = window.scrollY < h * 0.45;
    if (inHero && trampZone && !zenith.hanging && Math.random() < 0.28) {
      const tx = trampZone.left + (trampZone.right - trampZone.left) * (0.3 + Math.random() * 0.4);
      jumpTo(tx, trampZone.y - 6, true);
      return;
    }
    if (navHooks.length && !zenith.hanging && Math.random() < 0.16) {
      const hook = navHooks[Math.floor(Math.random() * navHooks.length)];
      jumpToNavHook(hook, true);
      return;
    }
    if (zenith.hanging) {
      zenith.hanging = false;
      zenith.hungHook = null;
      zenith.dropCooldown = 25;
      zenith.vy = 1;
      return;
    }
    const currentPlat = platforms.find((p) => zenith.x >= p.left - 6 && zenith.x <= p.right + 6 && Math.abs(zenith.y - p.top) < 4);
    if (currentPlat && (currentPlat.right - currentPlat.left) > 95 && Math.random() < 0.42) {
      const pad = 26;
      zenith.autoWalkTarget = currentPlat.left + pad + Math.random() * ((currentPlat.right - currentPlat.left) - pad * 2);
      return;
    }
    const p = platforms[Math.floor(Math.random() * platforms.length)];
    const pad = Math.min(24, (p.right - p.left) * 0.2);
    const tx = p.left + pad + Math.random() * Math.max(10, (p.right - p.left) - pad * 2);
    jumpTo(tx, p.top, true);
  };

  // Hit-test pointer against Zenith's scaled bounding box for Grab & Fling
  const isNearZenith = (px, py) => {
    const s = zenith.scale;
    const cx = zenith.x;
    const cy = zenith.hanging ? zenith.y + 24 * s : zenith.y - 24 * s;
    return Math.abs(px - cx) <= 28 * s && Math.abs(py - cy) <= 34 * s;
  };

  let pointerSamples = [];
  window.addEventListener('pointerdown', (e) => {
    if (!zenith.active || e.button === 2) return;
    if (isNearZenith(e.clientX, e.clientY)) {
      e.preventDefault();
      markInteracted();
      if (currentLandedEl) notifyLanded(null);
      zenith.dragging = true;
      zenith.hanging = false;
      zenith.hungHook = null;
      zenith.swing = null;
      zenith.grounded = false;
      zenith.pushUp = false;
      zenith.sitting = false;
      zenith.flipping = false;
      zenith.spin = 0;
      zenith.vx = 0;
      zenith.vy = 0;
      zenith.dragStartX = e.clientX;
      zenith.dragStartY = e.clientY;
      zenith.dragOffsetY = zenith.y - e.clientY;
      pointerSamples = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
      document.body.style.cursor = 'grabbing';
      sfx('playBlip', 0);
    }
  });

  window.addEventListener('pointermove', (e) => {
    zenith.mouseX = e.clientX;
    zenith.mouseY = e.clientY;
    if (zenith.dragging) {
      zenith.x = e.clientX;
      zenith.y = e.clientY + 26 * zenith.scale * 0.55;
      pointerSamples.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      if (pointerSamples.length > 6) pointerSamples.shift();
      return;
    }
    if (zenith.active) {
      const over = isNearZenith(e.clientX, e.clientY);
      zenith.waving = over && zenith.grounded && !zenith.pushUp;
      document.body.style.cursor = over ? 'grab' : '';
    }
  }, { passive: true });

  const releaseDrag = (e) => {
    if (!zenith.dragging) return;
    zenith.dragging = false;
    document.body.style.cursor = '';

    const moved = Math.hypot(e.clientX - zenith.dragStartX, e.clientY - zenith.dragStartY);
    if (moved < 10) {
      // Friendly click/poke on Zenith
      zenith.vy = -8.5;
      zenith.vx = (Math.random() > 0.5 ? 1 : -1) * 2.2;
      zenith.happyUntil = performance.now() + 1400;
      say(['ready!', 'toss me!', 'hi there'][Math.floor(Math.random() * 3)], 1300);
      spawnBurst(zenith.x, zenith.y - 20 * zenith.scale, 8, 22);
      sfx('playJump');
      return;
    }

    let vx = 0;
    let vy = 0;
    if (pointerSamples.length >= 2) {
      const a = pointerSamples[0];
      const b = pointerSamples[pointerSamples.length - 1];
      const dt = Math.max(16, b.t - a.t);
      vx = ((b.x - a.x) / dt) * 16;
      vy = ((b.y - a.y) / dt) * 16;
    }
    zenith.vx = Math.max(-18, Math.min(18, vx));
    zenith.vy = Math.max(-18, Math.min(16, vy));
    zenith.facing = zenith.vx >= 0 ? 1 : -1;
    zenith.doubleJumpReady = true;
    zenith.flipping = Math.hypot(zenith.vx, zenith.vy) > 9.5;
    zenith.spin = 0;
    if (Math.hypot(zenith.vx, zenith.vy) > 10) {
      say('wheee!', 1100);
      sfx('playJump');
    }
  };
  window.addEventListener('pointerup', releaseDrag);
  window.addEventListener('pointercancel', releaseDrag);

  // Click anywhere in open space to make Zenith leap there (unless dragging Zenith himself)
  document.addEventListener('click', (e) => {
    if (e.target.closest('a, button, .zk-modal, .zk-drawer, .zk-step, .zk-pedestal, .zk-hero__rail, #touchControls')) return;
    if (!zenith.active || isNearZenith(e.clientX, e.clientY)) return;
    markInteracted();
    jumpTo(e.clientX, e.clientY, false);
  });

  // Clicking staircase steps, hero rails, or work pedestals makes Zenith leap directly onto them
  document.addEventListener('click', (e) => {
    const platTarget = e.target.closest('.zk-step, .zk-pedestal, .zk-hero__rail');
    if (!platTarget || !zenith.active) return;
    markInteracted();
    collectGeometry();
    const r = platTarget.getBoundingClientRect();
    const ty = platTarget.classList.contains('zk-hero__rail') ? r.bottom - 1 : r.top;
    jumpTo(r.left + r.width * 0.5, ty, false, platTarget);
  });

  document.querySelectorAll('.zk-link-line, .zk-cnode').forEach((el) => {
    el.addEventListener('mouseenter', () => {
      if (!zenith.active || zenith.dragging) return;
      markInteracted();
      collectGeometry();
      const r = el.getBoundingClientRect();
      jumpTo(r.left + r.width * 0.5, r.top, false, el);
    });
  });

  document.querySelectorAll('.zk-nav__brand, .zk-nav__link, #soundToggle, .zk-theme-btn').forEach((el) => {
    el.addEventListener('mouseenter', () => {
      if (!zenith.active || zenith.dragging) return;
      markInteracted();
      collectGeometry();
      const hook = navHooks.find((hk) => hk.el === el);
      if (hook) jumpToNavHook(hook, false);
    });
  });

  window.addEventListener('scroll', () => {
    const dy = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;

    if (zenith.active && !zenith.hanging && !zenith.swing && !zenith.dragging && zenith.grounded) {
      zenith.y -= dy;
      if (zenith.y < navBarBottom + 12 || zenith.y > h - 10) {
        zenith.grounded = false;
        zenith.vy = dy > 0 ? 1.5 : -6.5;
        zenith.y = Math.max(navBarBottom + 16, Math.min(h - 40, zenith.y));
        notifyLanded(null);
      }
    }

    collectGeometry();
  }, { passive: true });

  // Input helpers (Keyboard + Touch D-pad)
  const keys = { left: false, right: false, down: false };

  const triggerLeftPress = () => {
    markInteracted();
    if (zenith.hanging && zenith.hungHook) {
      const curIdx = navHooks.indexOf(zenith.hungHook);
      if (curIdx > 0) jumpToNavHook(navHooks[curIdx - 1], false);
    } else if (!zenith.swing && !zenith.dragging) {
      const now = performance.now();
      if (!keys.left && now - zenith.lastLeftTap < 240) {
        triggerDash(-1);
        zenith.lastLeftTap = 0;
      } else if (!keys.left) {
        zenith.lastLeftTap = now;
      }
      keys.left = true;
    }
  };

  const triggerRightPress = () => {
    markInteracted();
    if (zenith.hanging && zenith.hungHook) {
      const curIdx = navHooks.indexOf(zenith.hungHook);
      if (curIdx >= 0 && curIdx < navHooks.length - 1) jumpToNavHook(navHooks[curIdx + 1], false);
    } else if (!zenith.swing && !zenith.dragging) {
      const now = performance.now();
      if (!keys.right && now - zenith.lastRightTap < 240) {
        triggerDash(1);
        zenith.lastRightTap = 0;
      } else if (!keys.right) {
        zenith.lastRightTap = now;
      }
      keys.right = true;
    }
  };

  const triggerJump = () => {
    if (zenith.dragging) return;
    if (zenith.hanging) {
      if (zenith.pullUp <= 1) {
        zenith.pullUpVel = 2.6;
        sfx('playBlip', 2);
      }
      return;
    }
    if (zenith.grounded || zenith.coyoteFrames > 0) {
      zenith.vy = JUMP_VY;
      zenith.grounded = false;
      zenith.coyoteFrames = 0;
      zenith.doubleJumpReady = true;
      zenith.squash = 1.28;
      zenith.flipping = false;
      spawnDust(zenith.x, zenith.y, 8);
      pulseField(zenith.x, zenith.y, 0.55);
      sfx('playJump');
    } else if (zenith.doubleJumpReady) {
      // Mid-air Double Jump + Somersault
      zenith.doubleJumpReady = false;
      zenith.vy = JUMP_VY * 0.94;
      zenith.squash = 1.3;
      zenith.flipping = true;
      zenith.spin = 0;
      burstRings.push({ x: zenith.x, y: zenith.y - 6, r: 4, maxR: 28 * zenith.scale * 0.65, life: 1 });
      spawnDust(zenith.x, zenith.y, 6);
      pulseField(zenith.x, zenith.y, 0.75);
      sfx('playOrb');
    }
  };

  const triggerDownPress = () => {
    if (zenith.hanging) {
      markInteracted();
      zenith.hanging = false;
      zenith.hungHook = null;
      zenith.dropCooldown = 24;
      zenith.vy = 1.5;
      return true;
    }
    if (zenith.grounded) {
      markInteracted();
      const nowTap = performance.now();
      if (!keys.down) {
        if (nowTap - zenith.lastDownTap < 320) {
          zenith.pushUp = false;
          zenith.sitting = false;
          zenith.grounded = false;
          zenith.dropThroughY = zenith.y + 18;
          zenith.targetEl = null;
          zenith.y += 4;
          zenith.vy = 2;
          zenith.lastDownTap = 0;
        } else {
          zenith.lastDownTap = nowTap;
          keys.down = true;
          zenith.pushUp = true;
          zenith.sitting = false;
          zenith.pushUpPhase = 0;
          zenith.vx = 0;
        }
      }
      return true;
    }
    return false;
  };

  const triggerDownRelease = () => {
    keys.down = false;
    zenith.pushUp = false;
    zenith.pushUpReps = 0;
  };

  window.addEventListener('keydown', (e) => {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
      e.preventDefault();
      triggerLeftPress();
    } else if (k === 'ArrowRight' || k === 'd' || k === 'D') {
      e.preventDefault();
      triggerRightPress();
    } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
      if (triggerDownPress()) e.preventDefault();
    } else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') {
      if (!document.querySelector('.zk-modal.is-open')) e.preventDefault();
      markInteracted();
      triggerJump();
    } else if (k === 'Shift') {
      triggerDash(zenith.facing || 1);
    } else if (k === 'Enter' && zenith.hanging && zenith.hungHook && zenith.hungHook.el) {
      e.preventDefault();
      zenith.hungHook.el.click();
    }
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
    else if (k === 'ArrowDown' || k === 's' || k === 'S') triggerDownRelease();
  });

  window.addEventListener('blur', () => {
    keys.left = false;
    keys.right = false;
    zenith.dragging = false;
    document.body.style.cursor = '';
    triggerDownRelease();
  });

  const bindTouchControls = () => {
    const bindHoldBtn = (id, onPress, onRelease) => {
      const btn = document.getElementById(id);
      if (!btn || btn.dataset.zkBound === '1') return;
      btn.dataset.zkBound = '1';

      const down = (e) => {
        e.preventDefault();
        btn.classList.add('is-active');
        if (btn.setPointerCapture && e.pointerId !== undefined) {
          try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        }
        onPress();
      };
      const up = () => {
        btn.classList.remove('is-active');
        if (onRelease) onRelease();
      };

      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
    };

    bindHoldBtn('tcLeft', triggerLeftPress, () => { keys.left = false; });
    bindHoldBtn('tcRight', triggerRightPress, () => { keys.right = false; });
    bindHoldBtn('tcDown', triggerDownPress, triggerDownRelease);
    bindHoldBtn('tcJump', () => {
      markInteracted();
      triggerJump();
    }, null);
  };

  bindTouchControls();

  const isLight = () => document.documentElement.getAttribute('data-theme') === 'light';
  const getInk = () => (isLight() ? '#09090b' : '#fafafa');
  const getBg = () => (isLight() ? '#fafafa' : '#09090b');
  const getMuted = () => (isLight() ? 'rgba(9,9,11,0.35)' : 'rgba(250,250,250,0.35)');
  const getRule = () => (isLight() ? 'rgba(9,9,11,0.28)' : 'rgba(250,250,250,0.28)');

  const drawTrampoline = (ink, rule) => {
    if (!trampZone) return;
    const { left, right, y } = trampZone;
    const midX = (left + right) * 0.5;
    const ctrlY = y + trampSag;

    ctx.save();
    // End anchor ticks
    ctx.strokeStyle = rule;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(left, y - 5);
    ctx.lineTo(left, y + 5);
    ctx.moveTo(right, y - 5);
    ctx.lineTo(right, y + 5);
    ctx.stroke();

    // Elastic catenary cable
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.quadraticCurveTo(midX, ctrlY, right, y);
    ctx.stroke();
    ctx.restore();
  };

  const getSparkPos = (s, now) => {
    const r = s.el.getBoundingClientRect();
    if (r.width <= 0 || r.bottom < 0 || r.top > h) return null;
    const bob = Math.sin(now * 0.003 + s.phase) * 5;
    return {
      x: r.left + r.width * s.offsetX,
      y: r.top + s.offsetY + bob
    };
  };

  const drawSparks = (ink, now) => {
    sparks.forEach((s) => {
      if (s.collected) return;
      const pos = getSparkPos(s, now);
      if (!pos) return;
      const rot = now * 0.0014 + s.phase;

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(rot);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      const R = 7.5;
      const r = 2.4;
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? R : r;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    });
  };

  const drawThoughtBubble = (ink, bg, rule) => {
    const now = performance.now();
    const inInitial = (now - zenith.startedAt) < INITIAL_WAIT_MS;
    const activeBubble = now < zenith.bubbleUntil && (isManualMode() || now < zenith.hurtUntil || now < zenith.happyUntil || zenith.bubbleText);

    let text = null;
    if (zenith.dragging) {
      text = 'fling me anywhere';
    } else if (activeBubble) {
      text = zenith.bubbleText;
    } else if (zenith.hanging && zenith.hungHook) {
      const label = (zenith.hungHook.el.id === 'themeToggle'
        ? 'theme'
        : zenith.hungHook.el.id === 'soundToggle'
          ? 'sound'
          : (zenith.hungHook.el.textContent || 'Zenith')).trim();
      text = `enter: ${label.toLowerCase()} · down to drop`;
    } else if (!zenith.hasInteractedOnce && inInitial) {
      text = w <= 820 ? 'tap anywhere or use D-pad' : 'drag me or use arrow keys';
    }

    if (!text) return;

    ctx.save();
    ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
    const padX = 10;
    const bw = ctx.measureText(text).width + padX * 2;
    const bh = 24;
    const showBelow = zenith.hanging || zenith.y < 145;
    const headTopOffset = showBelow ? 22 : -52 * zenith.scale - 26;
    const bx = Math.max(10, Math.min(w - bw - 10, zenith.x - bw / 2));
    const by = zenith.hanging
      ? zenith.y + 54 * zenith.scale
      : showBelow
        ? zenith.y + 18
        : Math.max(76, zenith.y + headTopOffset);

    ctx.fillStyle = bg;
    ctx.strokeStyle = rule;
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 6);
    ctx.fill();
    ctx.stroke();

    if (!showBelow) {
      ctx.beginPath();
      ctx.arc(zenith.x, by + bh + 5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(zenith.x, by + bh + 11, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + bw / 2, by + bh / 2 + 0.5);
    ctx.restore();
  };

  // Eyes rendered cleanly in the figure's local unscaled coordinate frame
  const drawFace = (headX, headY, facingDir, isHang) => {
    const now = performance.now();
    const isHurt = now < zenith.hurtUntil;
    const isHappy = now < zenith.happyUntil;
    const isExcited = zenith.dragging || zenith.flipping || Math.abs(zenith.vy) > 9 || zenith.dashTimer > 0;
    const blinking = zenith.blinkFrames > 0;

    let gx = 0;
    let gy = 0;
    if (zenith.mouseX > 0) {
      const dx = (zenith.mouseX - zenith.x) * facingDir;
      const dy = zenith.mouseY - (zenith.y + (isHang ? 14 : -40) * zenith.scale);
      const d = Math.hypot(dx, dy) || 1;
      gx = Math.max(-1.2, Math.min(1.2, (dx / d) * 1.15));
      gy = Math.max(-1.0, Math.min(1.0, (dy / d) * 0.9));
    }

    ctx.save();
    ctx.lineWidth = 1.35;
    if (isHurt) {
      // > < squinted wince
      ctx.beginPath();
      ctx.moveTo(headX - 2.6, headY - 1.2);
      ctx.lineTo(headX - 1.1, headY);
      ctx.lineTo(headX - 2.6, headY + 1.2);
      ctx.moveTo(headX + 2.6, headY - 1.2);
      ctx.lineTo(headX + 1.1, headY);
      ctx.lineTo(headX + 2.6, headY + 1.2);
      ctx.stroke();
    } else if (isHappy) {
      // ^ ^ joyful eyes
      ctx.beginPath();
      ctx.moveTo(headX - 2.7, headY + 0.6);
      ctx.lineTo(headX - 1.5, headY - 0.9);
      ctx.lineTo(headX - 0.3, headY + 0.6);
      ctx.moveTo(headX + 0.6, headY + 0.6);
      ctx.lineTo(headX + 1.8, headY - 0.9);
      ctx.lineTo(headX + 3.0, headY + 0.6);
      ctx.stroke();
    } else if (blinking) {
      ctx.beginPath();
      ctx.moveTo(headX - 2.6, headY);
      ctx.lineTo(headX - 0.8, headY);
      ctx.moveTo(headX + 0.8, headY);
      ctx.lineTo(headX + 2.6, headY);
      ctx.stroke();
    } else {
      const r = isExcited ? 1.2 : 0.95;
      ctx.beginPath();
      ctx.arc(headX - 1.6 + gx, headY + gy, r, 0, Math.PI * 2);
      ctx.arc(headX + 1.7 + gx, headY + gy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const updateScarf = (anchorX, anchorY) => {
    const s = zenith.scale;
    const segLen = 5.2 * s;
    scarf[0].x = anchorX;
    scarf[0].y = anchorY;

    for (let i = 1; i < scarf.length; i++) {
      const pt = scarf[i];
      const vx = (pt.x - pt.ox) * 0.86;
      const vy = (pt.y - pt.oy) * 0.86;
      pt.ox = pt.x;
      pt.oy = pt.y;
      const breeze = Math.sin(performance.now() * 0.004 + i * 0.9) * 0.16 - zenith.facing * 0.25;
      pt.x += vx + breeze;
      pt.y += vy + 0.22;
    }

    for (let iter = 0; iter < 3; iter++) {
      scarf[0].x = anchorX;
      scarf[0].y = anchorY;
      for (let i = 1; i < scarf.length; i++) {
        const a = scarf[i - 1];
        const b = scarf[i];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const diff = (d - segLen) / d;
        b.x -= dx * diff;
        b.y -= dy * diff;
      }
    }
  };

  const drawScarf = (ink) => {
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1.8, 2.0 * zenith.scale * 0.72);
    ctx.beginPath();
    ctx.moveTo(scarf[0].x, scarf[0].y);
    for (let i = 1; i < scarf.length; i++) {
      ctx.lineTo(scarf[i].x, scarf[i].y);
    }
    ctx.stroke();
    ctx.restore();
  };

  const drawHangingPose = (ink) => {
    const s = zenith.scale;
    ctx.save();
    ctx.translate(zenith.x, zenith.y);
    ctx.scale(s, s);
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const speed = Math.abs(zenith.vx);
    const isMoving = speed > 0.12;
    const pull = zenith.pullUp;
    const sway = isMoving ? -zenith.vx * 2.2 : Math.sin(zenith.hangSway) * 2.2;

    const reachL = isMoving ? Math.max(0, Math.sin(zenith.runCycle)) * 5 : 0;
    const reachR = isMoving ? Math.max(0, -Math.sin(zenith.runCycle)) * 5 : 0;

    const shoulderY = 17 - pull;
    const headY = 11.5 - pull;
    const headX = sway * 0.25;
    const hipX = sway * 0.65;
    const hipY = 33 - pull;

    ctx.beginPath();
    ctx.moveTo(-5, reachL * 0.4);
    ctx.lineTo(-4 + sway * 0.2, (shoulderY + reachL) * 0.55);
    ctx.lineTo(sway * 0.3, shoulderY);
    ctx.moveTo(5, reachR * 0.4);
    ctx.lineTo(4 + sway * 0.2, (shoulderY + reachR) * 0.55);
    ctx.lineTo(sway * 0.3, shoulderY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(headX, headY, 5.2, 0, Math.PI * 2);
    ctx.stroke();
    drawFace(headX, headY, 1, true);

    ctx.beginPath();
    ctx.moveTo(sway * 0.3, shoulderY + 1);
    ctx.lineTo(hipX, hipY);
    ctx.stroke();

    const legTrail = sway * 1.1;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(hipX - 2 + legTrail * 0.45, 42 - pull * 0.8);
    ctx.lineTo(hipX - 3 + legTrail * 0.85, 51 - pull * 0.6);
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(hipX + 2 + legTrail * 0.5, 42 - pull * 0.8);
    ctx.lineTo(hipX + 3 + legTrail * 0.95, 52 - pull * 0.6);
    ctx.stroke();
    ctx.restore();

    updateScarf(zenith.x + headX * s, zenith.y + (shoulderY + 1) * s);
    drawScarf(ink);
  };

  const drawPushUpPose = (ink) => {
    const s = zenith.scale;
    ctx.save();
    ctx.translate(zenith.x, zenith.y);
    ctx.scale(zenith.facing * s, s);
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const dip = (1 - Math.cos(zenith.pushUpPhase)) * 0.5;
    const footX = -17;
    const footY = 0;
    const handX = 12;
    const handY = 0;

    const shoulderY = -12 + dip * 6.5;
    const shoulderX = 10 + dip * 1.5;
    const hipX = -3;
    const hipY = -7 + dip * 3.5;

    ctx.beginPath();
    ctx.moveTo(footX, footY);
    ctx.lineTo(hipX, hipY);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(shoulderX + 6.2, shoulderY - 2.2, 5.0, 0, Math.PI * 2);
    ctx.stroke();
    drawFace(shoulderX + 6.2, shoulderY - 2.2, zenith.facing, false);

    const elbowX = shoulderX - 3 - dip * 4;
    const elbowY = (shoulderY + handY) * 0.5 - 1;
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(handX, handY);
    ctx.stroke();
    ctx.restore();

    updateScarf(zenith.x + zenith.facing * shoulderX * s, zenith.y + shoulderY * s);
    drawScarf(ink);
  };

  const drawStickFigureAt = (ink, x, y, facing, scale, flipAngle, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);

    const sx = scale / Math.sqrt(zenith.squash);
    const sy = scale * zenith.squash;
    ctx.scale(facing * sx, sy);

    if (flipAngle !== 0) {
      ctx.translate(0, -22);
      ctx.rotate(flipAngle);
      ctx.translate(0, 22);
    }

    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const speed = Math.abs(zenith.vx);
    const isMoving = zenith.grounded && speed > 0.25;
    const t = zenith.runCycle;
    const isHurt = performance.now() < zenith.hurtUntil;
    const breath = !isMoving && zenith.grounded ? Math.sin(performance.now() * 0.0035) * 0.8 : 0;

    if (zenith.sitting && zenith.grounded) {
      // Relaxed seated pose dangling feet
      const hipY = -10;
      const shoulderY = -26 + breath;
      const headY = -33.5 + breath;
      ctx.beginPath();
      ctx.arc(1, headY, 5.2, 0, Math.PI * 2);
      ctx.stroke();
      if (alpha > 0.9) drawFace(1, headY, facing, false);

      ctx.beginPath();
      ctx.moveTo(-2, hipY);
      ctx.lineTo(0, shoulderY);
      ctx.stroke();

      const kick = Math.sin(performance.now() * 0.005);
      ctx.beginPath();
      ctx.moveTo(-2, hipY);
      ctx.lineTo(8, hipY + 1);
      ctx.lineTo(9 + kick * 2.5, 0);
      ctx.moveTo(-2, hipY);
      ctx.lineTo(6, hipY + 2);
      ctx.lineTo(6 - kick * 2.5, 0);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, shoulderY + 2);
      ctx.lineTo(-5, -15);
      ctx.lineTo(-4, 0);
      ctx.moveTo(0, shoulderY + 2);
      ctx.lineTo(5, -16);
      ctx.lineTo(7, -6);
      ctx.stroke();
      ctx.restore();
      return { collarX: x, collarY: y + shoulderY * scale };
    }

    const bob = isMoving ? Math.abs(Math.sin(t)) * 2.4 : (isHurt ? 3.5 : breath);
    const lean = zenith.dragging
      ? Math.max(-0.28, Math.min(0.28, -zenith.vx * 0.03))
      : (zenith.grounded ? Math.min(0.24, speed * 0.045) : 0.14);
    const hipY = -20 + bob;
    const shoulderY = -36 + bob;
    const shoulderX = Math.sin(lean) * 14;
    const headX = shoulderX + 1.4;
    const headY = shoulderY - 7.5;

    ctx.beginPath();
    ctx.arc(headX, headY, 5.3, 0, Math.PI * 2);
    ctx.stroke();
    if (alpha > 0.9) drawFace(headX, headY, facing, false);

    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();

    const drawLeg = (phase) => {
      if (zenith.dragging) {
        const dangle = Math.sin(performance.now() * 0.012 + phase) * 0.45 - zenith.vx * 0.04;
        const kx = Math.sin(dangle) * 10.5;
        const ky = hipY + Math.cos(dangle) * 10.5;
        const fx = kx + Math.sin(dangle * 1.3) * 10.5;
        const fy = ky + Math.cos(dangle * 1.3) * 10.5;
        ctx.beginPath();
        ctx.moveTo(0, hipY);
        ctx.lineTo(kx, ky);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        return;
      }
      if (!zenith.grounded) {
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
        const stance = phase > 0 ? 0.15 : -0.15;
        const kx = Math.sin(stance) * 10;
        const ky = hipY + 10;
        ctx.beginPath();
        ctx.moveTo(0, hipY);
        ctx.lineTo(kx, ky);
        ctx.lineTo(kx * 1.1, 0);
        ctx.stroke();
        return;
      }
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
      if (zenith.waving && phase === 0 && !isMoving && zenith.grounded) {
        const wave = Math.sin(performance.now() * 0.015) * 0.45 - 2.35;
        const ex = shoulderX + Math.sin(wave) * 8.5;
        const ey = shoulderY + 1 + Math.cos(wave) * 8.5;
        const hx = ex + Math.sin(wave - 0.35) * 8.5;
        const hy = ey + Math.cos(wave - 0.35) * 8.5;
        ctx.beginPath();
        ctx.moveTo(shoulderX, shoulderY + 1);
        ctx.lineTo(ex, ey);
        ctx.lineTo(hx, hy);
        ctx.stroke();
        return;
      }
      const swing = isMoving
        ? Math.sin(t + phase) * 0.65
        : (!zenith.grounded ? -0.95 : 0.16 * (phase > 0 ? 1 : -1));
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
    return {
      collarX: x + facing * shoulderX * sx,
      collarY: y + (shoulderY + 1) * sy
    };
  };

  const drawStickFigure = (ink) => {
    if (zenith.hanging || (zenith.swing && zenith.swing.fromNav)) {
      drawHangingPose(ink);
      return;
    }
    if (zenith.pushUp && zenith.grounded) {
      drawPushUpPose(ink);
      return;
    }
    const anchor = drawStickFigureAt(
      ink,
      zenith.x,
      zenith.y,
      zenith.facing,
      zenith.scale,
      zenith.flipping && !zenith.grounded ? zenith.spin : 0,
      1
    );
    updateScarf(anchor.collarX, anchor.collarY);
    drawScarf(ink);
  };

  const updateDustAndTrails = () => {
    for (let i = dust.length - 1; i >= 0; i--) {
      const d = dust[i];
      d.x += d.vx;
      d.y += d.vy;
      d.life -= 0.048;
      if (d.life <= 0) dust.splice(i, 1);
    }
    for (let i = burstRings.length - 1; i >= 0; i--) {
      const r = burstRings[i];
      r.r += (r.maxR - r.r) * 0.18;
      r.life -= 0.055;
      if (r.life <= 0) burstRings.splice(i, 1);
    }
    for (let i = afterimages.length - 1; i >= 0; i--) {
      afterimages[i].life -= 0.042;
      if (afterimages[i].life <= 0) afterimages.splice(i, 1);
    }
  };

  const drawCelestialIcon = (mode, x, y, scale, alpha, ink) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (mode === 'dark') {
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 5.6, Math.sin(a) * 5.6);
        ctx.lineTo(Math.cos(a) * 7.4, Math.sin(a) * 7.4);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0.45 * Math.PI, 1.85 * Math.PI);
      ctx.arc(3.0, -2.5, 4.8, 1.45 * Math.PI, 0.75 * Math.PI, true);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  };

  const checkSparkCollection = (now) => {
    if (!zenith.active || !sparks.length) return;
    const hitR = 26 * zenith.scale * 0.65;
    const cx = zenith.x;
    const cy = zenith.hanging ? zenith.y + 22 * zenith.scale : zenith.y - 24 * zenith.scale;

    let touched = false;
    sparks.forEach((s) => {
      if (s.collected) return;
      const pos = getSparkPos(s, now);
      if (!pos) return;
      if (Math.hypot(pos.x - cx, pos.y - cy) <= hitR) {
        s.collected = true;
        collectedSparksCount++;
        touched = true;
        spawnBurst(pos.x, pos.y, 12, 34);
        pulseField(pos.x, pos.y, 1.05);
        sfx('playOrb');
        zenith.happyUntil = now + 1100;
        if (collectedSparksCount === sparks.length) {
          say('all sparks cleared!', 2000);
          sfx('playCheckpoint');
          setTimeout(() => {
            sparks.forEach((sp) => { sp.collected = false; });
            collectedSparksCount = 0;
            syncDatumSparks();
          }, 2600);
        } else {
          say(`spark ${collectedSparksCount}/${sparks.length}`, 1000);
        }
      }
    });
    if (touched) syncDatumSparks();
  };

  const update = () => {
    if (!zenith.active) return;
    updateDustAndTrails();

    const now = performance.now();

    // Smoothly interpolate dynamic scale (Hero 1.78x vs lower sections 1.32x)
    const desiredScale = getDesiredScale();
    zenith.scale += (desiredScale - zenith.scale) * 0.12;

    // Natural eye blink clock
    if (zenith.blinkFrames > 0) {
      zenith.blinkFrames--;
    } else if (zenith.nextBlinkAt <= 0) {
      zenith.blinkFrames = 7;
      zenith.nextBlinkAt = 160 + Math.random() * 160;
    } else {
      zenith.nextBlinkAt--;
    }

    // Damped spring trampoline recovery
    trampVel += -trampSag * 0.28;
    trampVel *= 0.78;
    trampSag += trampVel;

    if (zenith.dashCooldown > 0) zenith.dashCooldown--;
    if (zenith.dashTimer > 0) {
      zenith.dashTimer--;
      if (zenith.dashTimer % 2 === 0) pushAfterimage();
    }

    if (zenith.themeSwap && zenith.themeSwap.startSwapAt > 0) {
      const ts = zenith.themeSwap;
      const elapsed = now - ts.startSwapAt;
      if (elapsed >= 480 && !ts.swapped) {
        ts.swapped = true;
        ts.btnEl.style.opacity = '';
        ts.onSwap();
        zenith.happyUntil = now + 1400;
        say(ts.nextTheme === 'light' ? 'lights on!' : 'lights off!', 1300);
        sfx('playCheckpoint');
      }
      if (elapsed >= 580) {
        ts.btnEl.style.opacity = '';
        zenith.themeSwap = null;
      }
    }

    if (zenith.dragging) {
      checkSparkCollection(now);
      if (typeof window.zkFieldZenith === 'function') window.zkFieldZenith(zenith.x, zenith.y);
      return;
    }

    const manual = isManualMode();
    const inInitial = (now - zenith.startedAt) < INITIAL_WAIT_MS;
    if (zenith.dropCooldown > 0) zenith.dropCooldown--;

    if (zenith.swing) {
      const s = zenith.swing;
      const t = Math.min(1, (now - s.startTime) / s.dur);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const prevX = zenith.x;
      zenith.x = s.startX + (s.hook.centerX - s.startX) * ease;
      zenith.vx = zenith.x - prevX;
      zenith.runCycle += Math.abs(zenith.vx) * 0.18;

      if (s.fromNav) {
        zenith.y = s.hook.grabY;
      } else {
        const linearY = s.startY + (s.hook.grabY - s.startY) * ease;
        zenith.y = linearY - Math.sin(t * Math.PI) * s.arcHeight;
      }
      zenith.flipping = false;
      zenith.spin = 0;

      if (t >= 1) {
        zenith.x = s.hook.centerX;
        zenith.y = s.hook.grabY;
        zenith.hanging = true;
        zenith.hungHook = s.hook;
        zenith.swing = null;
        zenith.vx = 0;
        zenith.idleFrames = 0;
        zenith.hangSway = 0;
        zenith.doubleJumpReady = true;
        if (zenith.themeSwap && zenith.themeSwap.hook === s.hook && zenith.themeSwap.startSwapAt === 0) {
          zenith.themeSwap.startSwapAt = now;
          zenith.themeSwap.btnEl.style.opacity = '0';
          zenith.pullUpVel = 2.4;
          sfx('playBlip', 2);
        }
      }
      checkSparkCollection(now);
      if (typeof window.zkFieldZenith === 'function') window.zkFieldZenith(zenith.x, zenith.y);
      return;
    }

    if (zenith.hanging && zenith.hungHook) {
      zenith.hangSway += 0.04;
      zenith.x += (zenith.hungHook.centerX - zenith.x) * 0.2;
      zenith.y = zenith.hungHook.grabY;
      zenith.vx = 0;

      if (zenith.pullUpVel !== 0 || zenith.pullUp > 0) {
        zenith.pullUp += zenith.pullUpVel;
        zenith.pullUpVel -= 0.28;
        if (zenith.pullUp >= 10) { zenith.pullUp = 10; zenith.pullUpVel = -0.5; }
        if (zenith.pullUp <= 0) { zenith.pullUp = 0; zenith.pullUpVel = 0; }
      }

      zenith.idleFrames++;
      if (!inInitial && !manual && zenith.idleFrames > zenith.nextHopAt) {
        zenith.idleFrames = 0;
        zenith.nextHopAt = 120 + Math.random() * 90;
        pickRandomAutoMove();
      }
      checkSparkCollection(now);
      return;
    }

    if (zenith.pushUp && zenith.grounded && !keys.left && !keys.right) {
      zenith.vx = 0;
      const prevPhase = zenith.pushUpPhase;
      zenith.pushUpPhase += 0.12;
      if (Math.floor(prevPhase / (Math.PI * 2)) < Math.floor(zenith.pushUpPhase / (Math.PI * 2))) {
        zenith.pushUpReps++;
        zenith.happyUntil = now + 700;
        say(`push-up x${zenith.pushUpReps}`, 900);
        sfx('playBlip', zenith.pushUpReps);
      }
      return;
    }

    if (zenith.dashTimer === 0) {
      if (keys.left && !keys.right) {
        zenith.autoWalkTarget = null;
        zenith.autoGravity = false;
        zenith.sitting = false;
        zenith.vx += (-4.1 - zenith.vx) * 0.24;
        zenith.facing = -1;
      } else if (keys.right && !keys.left) {
        zenith.autoWalkTarget = null;
        zenith.autoGravity = false;
        zenith.sitting = false;
        zenith.vx += (4.1 - zenith.vx) * 0.24;
        zenith.facing = 1;
      } else if (!manual && zenith.grounded && zenith.autoWalkTarget !== null) {
        const dist = zenith.autoWalkTarget - zenith.x;
        if (Math.abs(dist) < 4) {
          zenith.autoWalkTarget = null;
          zenith.vx = 0;
        } else {
          zenith.sitting = false;
          zenith.facing = dist > 0 ? 1 : -1;
          zenith.vx += (zenith.facing * 2.1 - zenith.vx) * 0.16;
        }
      } else if (zenith.grounded) {
        zenith.vx *= 0.78;
        if (Math.abs(zenith.vx) < 0.08) zenith.vx = 0;
      }
    }

    if (zenith.grounded) {
      zenith.coyoteFrames = 6;
      zenith.doubleJumpReady = true;
      zenith.idleFrames++;
      if (!keys.left && !keys.right && zenith.autoWalkTarget === null && zenith.mouseX > 0 && Math.abs(zenith.vx) < 0.2) {
        zenith.facing = zenith.mouseX >= zenith.x ? 1 : -1;
      }
      if (!zenith.sitting && !zenith.waving && Math.abs(zenith.vx) < 0.15 && zenith.idleFrames > 140) {
        zenith.sitting = true;
      }
      if (!inInitial && !manual && zenith.autoWalkTarget === null && zenith.idleFrames > zenith.nextHopAt) {
        zenith.idleFrames = 0;
        zenith.nextHopAt = 135 + Math.random() * 95;
        zenith.sitting = false;
        pickRandomAutoMove();
      }
    } else if (zenith.coyoteFrames > 0) {
      zenith.coyoteFrames--;
    }

    const prevY = zenith.y;
    zenith.x += zenith.vx;
    zenith.y += zenith.vy;
    if (!zenith.grounded) {
      if (zenith.dashTimer === 0) zenith.vy += zenith.autoGravity ? 0.32 : GRAVITY;
      if (zenith.flipping) zenith.spin += 0.26;
      if (Math.hypot(zenith.vx, zenith.vy) > 12.5 && Math.random() < 0.45) pushAfterimage();
    }

    // Check interactive Hero Trampoline catenary hit
    if (trampZone && zenith.vy > 0 && zenith.x >= trampZone.left && zenith.x <= trampZone.right && prevY <= trampZone.y + 8 && zenith.y >= trampZone.y) {
      zenith.y = trampZone.y;
      zenith.vy = TRAMP_VY;
      zenith.grounded = false;
      zenith.doubleJumpReady = true;
      zenith.flipping = true;
      zenith.spin = 0;
      zenith.squash = 1.38;
      trampSag = 24;
      trampVel = 4;
      zenith.happyUntil = now + 1100;
      spawnBurst(zenith.x, trampZone.y, 10, 30);
      pulseField(zenith.x, trampZone.y, 1.5);
      sfx('playJump');
      sfx('playOrb');
    }

    // Grab navbar hooks from below on upward jump/fling
    if (!zenith.grounded && zenith.vy < 0 && zenith.dropCooldown === 0 && !zenith.targetEl) {
      const headY = zenith.y - 44 * zenith.scale;
      for (const hk of navHooks) {
        if (zenith.x >= hk.left - 10 && zenith.x <= hk.right + 10 && headY <= hk.grabY + 6 && zenith.y >= hk.grabY) {
          if (currentLandedEl) notifyLanded(null);
          zenith.hanging = true;
          zenith.hungHook = hk;
          zenith.x = hk.centerX;
          zenith.y = hk.grabY;
          zenith.vy = 0;
          zenith.vx = 0;
          zenith.flipping = false;
          zenith.idleFrames = 0;
          zenith.doubleJumpReady = true;
          sfx('playBlip', 1);
          break;
        }
      }
    }

    let landed = false;
    if (!zenith.hanging && zenith.vy >= 0) {
      for (const p of platforms) {
        if (zenith.targetEl && p.el !== zenith.targetEl && p.el !== null) continue;
        if (!zenith.targetEl && zenith.dropThroughY > 0 && p.top < zenith.dropThroughY) continue;
        if (zenith.x >= p.left - 8 && zenith.x <= p.right + 8 && prevY <= p.top + 10 && zenith.y >= p.top) {
          const wasTargeted = zenith.targetEl === p.el && p.el !== null;
          zenith.targetEl = null;
          zenith.dropThroughY = -1;
          const impactVy = zenith.vy;
          zenith.y = p.top;
          if (!zenith.grounded && impactVy > 2.5) {
            if (manual && !wasTargeted && impactVy >= HURT_VY_THRESHOLD) {
              zenith.squash = 0.56;
              zenith.hurtUntil = now + 2000;
              spawnDust(zenith.x, zenith.y, 14, 4.5);
              pulseField(zenith.x, zenith.y, 1.4);
              say(HURT_LINES[Math.floor(Math.random() * HURT_LINES.length)], 2000);
              sfx('playHurt');
            } else {
              zenith.squash = 0.76;
              spawnDust(zenith.x, zenith.y, 7);
              pulseField(zenith.x, zenith.y, Math.min(1.1, impactVy / 12));
              if (!zenith.autoGravity) sfx('playLand', impactVy);
            }
          }
          zenith.vy = 0;
          if (wasTargeted) {
            zenith.vx = 0;
          } else if (!keys.left && !keys.right) {
            zenith.vx *= 0.25;
          }
          zenith.grounded = true;
          zenith.flipping = false;
          zenith.doubleJumpReady = true;
          landed = true;
          notifyLanded(p.el);
          break;
        }
      }
    }

    if (!zenith.hanging && !landed && zenith.grounded) {
      const activePlat = platforms.find((p) => zenith.x >= p.left - 8 && zenith.x <= p.right + 8 && Math.abs(zenith.y - p.top) < 4);
      if (!activePlat) {
        zenith.grounded = false;
        notifyLanded(null);
      } else if (activePlat.el !== currentLandedEl) {
        notifyLanded(activePlat.el);
      }
    }

    if (zenith.x < 18) { zenith.x = 18; zenith.vx = Math.abs(zenith.vx) * 0.4; }
    if (zenith.x > w - 18) { zenith.x = w - 18; zenith.vx = -Math.abs(zenith.vx) * 0.4; }
    if (zenith.y > h - 12) {
      zenith.targetEl = null;
      zenith.dropThroughY = -1;
      const impactVy = zenith.vy;
      zenith.y = h - 12;
      if (!zenith.grounded && manual && impactVy >= HURT_VY_THRESHOLD) {
        zenith.squash = 0.56;
        zenith.hurtUntil = now + 2000;
        spawnDust(zenith.x, zenith.y, 14, 4.5);
        pulseField(zenith.x, zenith.y, 1.3);
        say(HURT_LINES[Math.floor(Math.random() * HURT_LINES.length)], 2000);
        sfx('playHurt');
      } else if (!zenith.grounded && impactVy > 2.5 && !zenith.autoGravity) {
        pulseField(zenith.x, zenith.y, Math.min(1.0, impactVy / 14));
        sfx('playLand', impactVy);
      }
      zenith.vy = 0;
      zenith.grounded = true;
      zenith.flipping = false;
      zenith.doubleJumpReady = true;
      if (currentLandedEl) notifyLanded(null);
    }

    zenith.squash += (1 - zenith.squash) * 0.22;
    zenith.runCycle += Math.abs(zenith.vx) * 0.13;

    checkSparkCollection(now);
    if (typeof window.zkFieldZenith === 'function') {
      window.zkFieldZenith(zenith.x, zenith.y);
    }
  };

  const render = () => {
    ctx.clearRect(0, 0, w, h);
    if (zenith.active) {
      const now = performance.now();
      const muted = getMuted();
      const ink = getInk();
      const rule = getRule();

      drawTrampoline(ink, rule);
      drawSparks(ink, now);

      afterimages.forEach((img) => {
        drawStickFigureAt(ink, img.x, img.y, img.facing, img.scale, img.flip, Math.max(0, img.life * 0.45));
      });

      dust.forEach((d) => {
        ctx.fillStyle = muted;
        ctx.globalAlpha = Math.max(0, d.life);
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      });

      burstRings.forEach((r) => {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = Math.max(0, r.life * 0.75);
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      if (zenith.themeSwap && zenith.themeSwap.startSwapAt > 0 && !zenith.themeSwap.swapped) {
        const ts = zenith.themeSwap;
        const t = Math.min(1, (now - ts.startSwapAt) / 480);

        const tossT = Math.min(1, t / 0.65);
        const oldX = ts.btnX - tossT * 26;
        const oldY = ts.btnY + tossT * tossT * 42;
        drawCelestialIcon(ts.oldTheme, oldX, oldY, 1 - tossT * 0.35, 1 - tossT, ink);

        if (t > 0.25) {
          const putT = Math.min(1, (t - 0.25) / 0.75);
          const ease = 1 - Math.pow(1 - putT, 3);
          const newX = zenith.x + 12 + (ts.btnX - (zenith.x + 12)) * ease;
          const newY = (zenith.y + 14) + (ts.btnY - (zenith.y + 14)) * ease;
          drawCelestialIcon(ts.nextTheme, newX, newY, 0.7 + ease * 0.3, ease, ink);
        }
      }

      drawStickFigure(ink);
      drawThoughtBubble(ink, getBg(), rule);
    }
    update();
    requestAnimationFrame(render);
  };

  const startZenith = () => {
    resize();
    // Spawn prominently in the Hero architectural stage right above the upper rail!
    const upperRail = document.querySelector('.zk-hero__rail--upper');
    if (upperRail) {
      const r = upperRail.getBoundingClientRect();
      zenith.x = r.left + r.width * 0.55;
      zenith.y = -32;
      zenith.vy = 2;
      zenith.vx = -0.6;
      zenith.facing = -1;
      zenith.grounded = false;
      zenith.targetEl = upperRail;
    } else if (platforms.length) {
      const titlePlat = platforms[0];
      zenith.x = titlePlat.left + titlePlat.right * 0.15;
      zenith.y = -30;
      zenith.vy = 2;
      zenith.vx = 0.8;
      zenith.grounded = false;
    }
    zenith.scale = getDesiredScale();
    scarf.forEach((pt) => { pt.x = zenith.x; pt.y = zenith.y; pt.ox = zenith.x; pt.oy = zenith.y; });
    zenith.startedAt = performance.now();
    zenith.active = true;
  };

  window.addEventListener('resize', resize, { passive: true });
  if (document.body.classList.contains('is-hero-ready')) {
    startZenith();
  } else {
    window.addEventListener('zk:loader-done', () => {
      setTimeout(startZenith, 260);
    }, { once: true });
  }

  requestAnimationFrame(render);
})();
