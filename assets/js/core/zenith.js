/* ==========================================================================
   ZENITH — Site-Wide Interactive Monochrome 2D Game Engine
   - Lives across ALL sections (Hero, About Staircase, Work Pedestals, Contact)
   - Reacts physically to scrolling & section transitions
   - Hangs from navbar items, performs pull-ups, push-ups, and Sun/Moon swaps
   - Collects .zk-orb items, unlocks .zk-checkpoint nodes, updates HUD (#gameHud)
   - Supports keyboard, pointer/click, and #touchControls D-pad
   - Emits zk:zenith-land & zk:orb-collect events
   ========================================================================== */
(() => {
  'use strict';

  const hero = document.querySelector('.zk-hero');
  if (!hero) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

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
  let navBarBottom = 68;
  let lastScrollY = window.scrollY;
  let currentLandedEl = null;
  let lastLevelKey = '';

  const sfx = (method, arg) => {
    const api = window.zkSfx;
    if (api && typeof api[method] === 'function') {
      api[method](arg);
    }
  };

  const LEVEL_LABELS = {
    top: 'LVL 01 · HERO',
    about: 'LVL 02 · ORIGIN',
    work: 'LVL 03 · VAULT',
    contact: 'LVL 04 · SIGNAL'
  };

  const getActiveSectionId = () => {
    if (currentLandedEl && !zenith.hanging && !zenith.swing) {
      const cr = currentLandedEl.getBoundingClientRect();
      if (cr.bottom > navBarBottom && cr.top < h) {
        const sec = currentLandedEl.closest('section[id]');
        if (sec && LEVEL_LABELS[sec.id]) return sec.id;
      }
    }
    const probeY = (!zenith.active || zenith.hanging || zenith.swing || !zenith.grounded)
      ? h * 0.45
      : Math.max(navBarBottom + 20, Math.min(h - 20, zenith.y - 10));
    const sections = document.querySelectorAll('section#top, section#about, section#work, section#contact');
    for (const sec of sections) {
      const r = sec.getBoundingClientRect();
      if (probeY >= r.top && probeY <= r.bottom) {
        return sec.id;
      }
    }
    const midY = h * 0.45;
    for (const sec of sections) {
      const r = sec.getBoundingClientRect();
      if (midY >= r.top && midY <= r.bottom) {
        return sec.id;
      }
    }
    return 'top';
  };

  const syncHud = () => {
    const orbs = document.querySelectorAll('.zk-orb');
    const total = orbs.length;
    let collected = 0;
    orbs.forEach((orb) => {
      if (orb.classList.contains('is-collected')) collected++;
    });

    const hudOrbs = document.getElementById('hudOrbs');
    if (hudOrbs) {
      hudOrbs.textContent = `ORBS ${collected}/${total}`;
    }

    const hudLevel = document.getElementById('hudLevel');
    if (hudLevel) {
      const secId = getActiveSectionId();
      if (secId !== lastLevelKey || !hudLevel.textContent) {
        lastLevelKey = secId;
        hudLevel.textContent = LEVEL_LABELS[secId] || 'LVL 01 · HERO';
      }
    }
  };

  const collectGeometry = () => {
    if (!w || !h) {
      w = window.innerWidth;
      h = window.innerHeight;
    }
    const targets = document.querySelectorAll('.zk-hero__title, .zk-hero__lead, .zk-link-line, .zk-step, .zk-pedestal, .zk-cnode');
    const list = [];
    targets.forEach((el) => {
      let r = el.getBoundingClientRect();
      if (el.classList.contains('zk-hero__title') || el.classList.contains('zk-hero__lead')) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const textRect = range.getBoundingClientRect();
        if (textRect.width > 10 && textRect.height > 10) r = textRect;
      }
      // Only include platforms cleanly inside the visible viewport below the navbar
      if (r.width > 10 && r.height > 10 && r.top >= navBarBottom + 18 && r.top <= h - 20) {
        list.push({
          el,
          left: r.left,
          right: r.right,
          top: r.top,
          bottom: r.bottom
        });
      }
    });
    list.push({
      el: null,
      left: 16,
      right: Math.max(200, w - 16),
      top: Math.max(140, h - 22),
      bottom: h
    });
    platforms = list;

    const navEl = document.querySelector('.zk-nav');
    if (navEl) navBarBottom = navEl.getBoundingClientRect().bottom + 2;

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
    syncHud();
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
  };

  const dust = [];
  const burstRings = [];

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

  const spawnBurst = (x, y, count = 12, maxR = 26) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 1.6 + Math.random() * 2.1;
      dust.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        r: Math.random() * 1.6 + 1.1
      });
    }
    burstRings.push({ x, y, r: 4, maxR, life: 1 });
  };

  const INTERACTION_COOLDOWN_MS = 35000;
  const INITIAL_WAIT_MS = 5000;
  const GRAVITY = 0.46;
  const JUMP_VY = -10.8;
  const HURT_VY_THRESHOLD = 14.8;
  const HURT_LINES = ['ow, that hurt!', 'ouch! my knees', 'too high! ow', 'oof, hard landing'];

  const zenith = {
    x: 120,
    y: 80,
    vx: 0,
    vy: 0,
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
    dropCooldown: 0,
    dropThroughY: -1,
    targetEl: null,
    lastDownTap: 0,
    coyoteFrames: 0,
    facing: 1,
    runCycle: 0,
    squash: 1,
    spin: 0,
    flipping: false,
    idleFrames: 0,
    nextHopAt: 130,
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
    zenith.lastInteractionAt = performance.now();
    zenith.hasInteractedOnce = true;
    zenith.idleFrames = 0;
    if (performance.now() > zenith.hurtUntil) {
      zenith.bubbleUntil = 0;
    }
  };

  const isManualMode = () => (performance.now() - zenith.lastInteractionAt) < INTERACTION_COOLDOWN_MS;

  const say = (text, durationMs = 2400) => {
    zenith.bubbleText = text;
    zenith.bubbleUntil = performance.now() + durationMs;
  };

  const activateCheckpoint = (cpEl) => {
    if (!cpEl || cpEl.classList.contains('is-activated')) return;
    cpEl.classList.add('is-activated');
    const r = cpEl.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      spawnBurst(r.left + r.width / 2, r.top + 10, 10, 22);
    }
    sfx('playCheckpoint');
    window.dispatchEvent(new CustomEvent('zk:checkpoint-unlock', { detail: { el: cpEl } }));
  };

  const collectOrb = (orbEl) => {
    if (!orbEl || orbEl.classList.contains('is-collected')) return;
    orbEl.classList.add('is-collected');
    orbEl.setAttribute('data-collected', 'true');

    const r = orbEl.getBoundingClientRect();
    const ox = r.left + r.width / 2;
    const oy = r.top + r.height / 2;
    if (r.width > 0 && r.height > 0) {
      spawnBurst(ox, oy, 14, 28);
    }

    sfx('playOrb');
    syncHud();

    const orbs = document.querySelectorAll('.zk-orb');
    const total = orbs.length;
    let collected = 0;
    orbs.forEach((o) => {
      if (o.classList.contains('is-collected')) collected++;
    });

    if (collected === total && total > 0) {
      say('all orbs collected!', 2200);
    } else if (performance.now() > zenith.hurtUntil && !zenith.hanging) {
      say(`orb ${collected}/${total}`, 1100);
    }

    window.dispatchEvent(new CustomEvent('zk:orb-collect', {
      detail: { el: orbEl, collected, total }
    }));
  };

  const checkWorldInteractions = () => {
    if (!zenith.active) return;

    const zx1 = zenith.x - 18;
    const zx2 = zenith.x + 18;
    const zy1 = zenith.y - 48;
    const zy2 = zenith.y + 4;

    document.querySelectorAll('.zk-orb:not(.is-collected)').forEach((orb) => {
      const r = orb.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || r.bottom < 0 || r.top > h) return;
      if (zx2 >= r.left - 10 && zx1 <= r.right + 10 && zy2 >= r.top - 10 && zy1 <= r.bottom + 10) {
        collectOrb(orb);
      }
    });

    document.querySelectorAll('.zk-checkpoint:not(.is-activated)').forEach((cp) => {
      const r = cp.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || r.bottom < 0 || r.top > h) return;
      if (zx2 >= r.left - 6 && zx1 <= r.right + 6 && zy2 >= r.top - 6 && zy1 <= r.bottom + 6) {
        activateCheckpoint(cp);
      }
    });
  };

  const notifyLanded = (el) => {
    if (currentLandedEl && currentLandedEl !== el) {
      currentLandedEl.classList.remove('is-zenith-here');
    }
    currentLandedEl = el || null;
    if (el) {
      el.classList.add('is-zenith-here');
      if (el.classList.contains('zk-checkpoint')) {
        activateCheckpoint(el);
      }
      el.querySelectorAll('.zk-checkpoint').forEach(activateCheckpoint);
      window.dispatchEvent(new CustomEvent('zk:zenith-land', { detail: { el } }));
    }
    syncHud();
  };

  const jumpTo = (tx, ty, isAuto = false, targetEl = null) => {
    const leavingNav = zenith.hanging || zenith.y <= navBarBottom + 36;
    zenith.hanging = false;
    zenith.hungHook = null;
    zenith.swing = null;
    zenith.pushUp = false;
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
    const peakOffset = Math.min(isAuto ? -36 : -45, dy - (isAuto ? 48 : 60));
    const vy = -Math.sqrt(Math.max(28, -2 * g * peakOffset));
    const tUp = -vy / g;
    const fallDist = Math.max(10, (zenith.y + peakOffset) < ty ? (ty - (zenith.y + peakOffset)) : 20);
    const tDown = Math.sqrt((2 * fallDist) / g);
    const totalT = Math.max(20, tUp + tDown);

    zenith.vx = dx / totalT;
    zenith.vy = vy;
    zenith.grounded = false;
    zenith.squash = isAuto ? 1.12 : 1.24;
    zenith.flipping = !isAuto && (Math.abs(dx) > 170 || Math.random() < 0.3);
    zenith.spin = 0;
    spawnDust(zenith.x, zenith.y, isAuto ? 3 : 7);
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
    zenith.pushUp = false;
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
      arcHeight: fromNav ? 0 : Math.min(85, 32 + Math.abs(dx) * 0.1)
    };
    if (!fromNav) {
      spawnDust(zenith.x, zenith.y, isAuto ? 3 : 6);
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
    const hook = navHooks.find((h) => h.el === btnEl);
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

  // Called by transitions.js after jumping to a section via navbar
  window.zkZenithEnterSection = () => {
    if (currentLandedEl) notifyLanded(null);
    collectGeometry();
    if (zenith.hanging) {
      // Gently drop onto the first real platform of the newly visited section
      zenith.hanging = false;
      zenith.hungHook = null;
      zenith.dropCooldown = 30;
    }
    const realPlats = platforms.filter((p) => p.el !== null);
    if (realPlats.length) {
      const target = realPlats[0];
      jumpTo(target.left + (target.right - target.left) * 0.5, target.top, true, target.el);
    }
    syncHud();
  };

  const pickRandomAutoMove = () => {
    if (!platforms.length) return;
    if (navHooks.length && !zenith.hanging && Math.random() < 0.2) {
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
    if (currentPlat && (currentPlat.right - currentPlat.left) > 90 && Math.random() < 0.48) {
      const pad = 24;
      zenith.autoWalkTarget = currentPlat.left + pad + Math.random() * ((currentPlat.right - currentPlat.left) - pad * 2);
      return;
    }
    const p = platforms[Math.floor(Math.random() * platforms.length)];
    const pad = Math.min(20, (p.right - p.left) * 0.2);
    const tx = p.left + pad + Math.random() * Math.max(10, (p.right - p.left) - pad * 2);
    jumpTo(tx, p.top, true);
  };

  // Click anywhere in non-interactive page space to make Zenith leap there
  document.addEventListener('click', (e) => {
    if (e.target.closest('a, button, .zk-modal, .zk-drawer, .zk-step, .zk-pedestal, .zk-checkpoint, #touchControls, #gameHud')) return;
    if (!zenith.active) return;
    markInteracted();
    jumpTo(e.clientX, e.clientY, false);
  });

  // Clicking a staircase milestone or work pedestal makes Zenith jump right onto it!
  document.addEventListener('click', (e) => {
    const platTarget = e.target.closest('.zk-step, .zk-pedestal');
    if (!platTarget || !zenith.active) return;
    markInteracted();
    collectGeometry();
    const r = platTarget.getBoundingClientRect();
    jumpTo(r.left + r.width * 0.5, r.top, false, platTarget);
  });

  // Hovering hero CTAs or contact nodes invites Zenith over
  document.querySelectorAll('.zk-link-line, .zk-cnode').forEach((el) => {
    el.addEventListener('mouseenter', () => {
      if (!zenith.active) return;
      markInteracted();
      collectGeometry();
      const r = el.getBoundingClientRect();
      jumpTo(r.left + r.width * 0.5, r.top, false, el);
    });
  });

  // Hovering a nav item makes Zenith shimmy/leap to hang from its bottom
  document.querySelectorAll('.zk-nav__brand, .zk-nav__link, #soundToggle, .zk-theme-btn').forEach((el) => {
    el.addEventListener('mouseenter', () => {
      if (!zenith.active) return;
      markInteracted();
      collectGeometry();
      const hook = navHooks.find((h) => h.el === el);
      if (hook) jumpToNavHook(hook, false);
    });
  });

  window.addEventListener('pointermove', (e) => {
    zenith.mouseX = e.clientX;
    zenith.mouseY = e.clientY;
  }, { passive: true });

  // Scroll-reactive physics: keep Zenith anchored to scrolling platforms,
  // or drop/leap cleanly into the newly scrolled viewport!
  window.addEventListener('scroll', () => {
    const dy = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;

    if (zenith.active && !zenith.hanging && !zenith.swing && zenith.grounded) {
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

  // Shared Input Helpers (Keyboard + Touch D-pad)
  const keys = { left: false, right: false, down: false };

  const triggerLeftPress = () => {
    markInteracted();
    if (zenith.hanging && zenith.hungHook) {
      const curIdx = navHooks.indexOf(zenith.hungHook);
      if (curIdx > 0) jumpToNavHook(navHooks[curIdx - 1], false);
    } else if (!zenith.swing) {
      keys.left = true;
    }
  };

  const triggerRightPress = () => {
    markInteracted();
    if (zenith.hanging && zenith.hungHook) {
      const curIdx = navHooks.indexOf(zenith.hungHook);
      if (curIdx >= 0 && curIdx < navHooks.length - 1) jumpToNavHook(navHooks[curIdx + 1], false);
    } else if (!zenith.swing) {
      keys.right = true;
    }
  };

  const triggerJump = () => {
    if (zenith.hanging) {
      if (zenith.pullUp <= 1) {
        zenith.pullUpVel = 2.6;
        say('pull-up!', 900);
        sfx('playBlip', 2);
      }
      return;
    }
    if (zenith.grounded || zenith.coyoteFrames > 0) {
      zenith.vy = JUMP_VY;
      zenith.grounded = false;
      zenith.coyoteFrames = 0;
      zenith.squash = 1.26;
      zenith.flipping = false;
      spawnDust(zenith.x, zenith.y, 7);
      sfx('playJump');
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
          // Double-tap Down/S drops cleanly through current row to the row below
          zenith.pushUp = false;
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
    triggerDownRelease();
  });

  // Touch D-Pad Controls (#touchControls: #tcLeft, #tcRight, #tcJump, #tcDown)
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

  const drawThoughtBubble = (ink, bg, rule) => {
    const now = performance.now();
    const inInitial5s = (now - zenith.startedAt) < INITIAL_WAIT_MS;
    const activeBubble = now < zenith.bubbleUntil && (isManualMode() || now < zenith.hurtUntil || zenith.bubbleText);

    let text = null;
    if (activeBubble) text = zenith.bubbleText;
    else if (zenith.hanging && zenith.hungHook) {
      const label = (zenith.hungHook.el.id === 'themeToggle'
        ? 'theme'
        : zenith.hungHook.el.id === 'soundToggle'
          ? 'sound'
          : (zenith.hungHook.el.textContent || 'Zenith')).trim();
      text = `enter: ${label.toLowerCase()} · ↓ drop`;
    } else if (!zenith.hasInteractedOnce && inInitial5s) {
      text = 'play with me · ← ↑ →';
    }

    if (!text) return;

    ctx.save();
    ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
    const padX = 10;
    const bw = ctx.measureText(text).width + padX * 2;
    const bh = 24;
    const bx = Math.max(10, Math.min(w - bw - 10, zenith.x - bw / 2));
    const by = zenith.hanging ? zenith.y + 58 : Math.max(74, zenith.y - 78);

    ctx.fillStyle = bg;
    ctx.strokeStyle = rule;
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 6);
    ctx.fill();
    ctx.stroke();

    if (!zenith.hanging) {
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

  const drawHangingPose = (ink) => {
    ctx.save();
    ctx.translate(zenith.x, zenith.y);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const speed = Math.abs(zenith.vx);
    const isMoving = speed > 0.12;
    const pull = zenith.pullUp;
    const sway = isMoving ? -zenith.vx * 2.2 : Math.sin(zenith.hangSway) * 2.2;

    const reachL = isMoving ? Math.max(0, Math.sin(zenith.runCycle)) * 5 : 0;
    const reachR = isMoving ? Math.max(0, -Math.sin(zenith.runCycle)) * 5 : 0;

    const shoulderY = 17 - pull;
    const headY = 12 - pull;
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
    ctx.arc(sway * 0.25, headY, 4.6, 0, Math.PI * 2);
    ctx.stroke();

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
  };

  const drawPushUpPose = (ink) => {
    ctx.save();
    ctx.translate(zenith.x, zenith.y);
    ctx.scale(zenith.facing, 1);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.1;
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
    ctx.arc(shoulderX + 6, shoulderY - 2, 4.4, 0, Math.PI * 2);
    ctx.stroke();

    const elbowX = shoulderX - 3 - dip * 4;
    const elbowY = (shoulderY + handY) * 0.5 - 1;
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    ctx.restore();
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

    ctx.save();
    ctx.translate(zenith.x, zenith.y);

    const sx = 1 / Math.sqrt(zenith.squash);
    const sy = zenith.squash;
    ctx.scale(zenith.facing * sx, sy);

    if (zenith.flipping && !zenith.grounded) {
      ctx.translate(0, -22);
      ctx.rotate(zenith.spin);
      ctx.translate(0, 22);
    }

    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const speed = Math.abs(zenith.vx);
    const isMoving = zenith.grounded && speed > 0.25;
    const t = zenith.runCycle;
    const isHurt = performance.now() < zenith.hurtUntil;

    const bob = isMoving ? Math.abs(Math.sin(t)) * 2.4 : (isHurt ? 3.5 : 0);
    const lean = zenith.grounded ? Math.min(0.24, speed * 0.045) : 0.14;
    const hipY = -20 + bob;
    const shoulderY = -36 + bob;
    const shoulderX = Math.sin(lean) * 14;
    const headX = shoulderX + 1.5;
    const headY = shoulderY - 7;

    ctx.beginPath();
    ctx.arc(headX, headY, 4.8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();

    const drawLeg = (phase) => {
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
      const swing = isMoving ? Math.sin(t + phase) * 0.65 : (!zenith.grounded ? -0.95 : 0.14 * (phase > 0 ? 1 : -1));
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

  const updateDust = () => {
    for (let i = dust.length - 1; i >= 0; i--) {
      const d = dust[i];
      d.x += d.vx;
      d.y += d.vy;
      d.life -= 0.05;
      if (d.life <= 0) dust.splice(i, 1);
    }
    for (let i = burstRings.length - 1; i >= 0; i--) {
      const r = burstRings[i];
      r.r += (r.maxR - r.r) * 0.18;
      r.life -= 0.055;
      if (r.life <= 0) burstRings.splice(i, 1);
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

  const update = () => {
    if (!zenith.active) return;
    updateDust();

    const now = performance.now();

    if (zenith.themeSwap && zenith.themeSwap.startSwapAt > 0) {
      const ts = zenith.themeSwap;
      const elapsed = now - ts.startSwapAt;
      if (elapsed >= 480 && !ts.swapped) {
        ts.swapped = true;
        ts.btnEl.style.opacity = '';
        ts.onSwap();
        say(ts.nextTheme === 'light' ? 'lights on!' : 'lights off!', 1300);
        sfx('playCheckpoint');
      }
      if (elapsed >= 580) {
        ts.btnEl.style.opacity = '';
        zenith.themeSwap = null;
      }
    }

    const manual = isManualMode();
    const inInitial5s = (now - zenith.startedAt) < INITIAL_WAIT_MS;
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
        if (zenith.themeSwap && zenith.themeSwap.hook === s.hook && zenith.themeSwap.startSwapAt === 0) {
          zenith.themeSwap.startSwapAt = now;
          zenith.themeSwap.btnEl.style.opacity = '0';
          zenith.pullUpVel = 2.4;
          sfx('playBlip', 2);
        }
      }
      checkWorldInteractions();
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
      if (!inInitial5s && !manual && zenith.idleFrames > zenith.nextHopAt) {
        zenith.idleFrames = 0;
        zenith.nextHopAt = 120 + Math.random() * 90;
        pickRandomAutoMove();
      }
      checkWorldInteractions();
      return;
    }

    if (zenith.pushUp && zenith.grounded && !keys.left && !keys.right) {
      zenith.vx = 0;
      const prevPhase = zenith.pushUpPhase;
      zenith.pushUpPhase += 0.12;
      if (Math.floor(prevPhase / (Math.PI * 2)) < Math.floor(zenith.pushUpPhase / (Math.PI * 2))) {
        zenith.pushUpReps++;
        say(`push-up x${zenith.pushUpReps}`, 900);
        sfx('playBlip', zenith.pushUpReps);
      }
      checkWorldInteractions();
      return;
    }

    if (keys.left && !keys.right) {
      zenith.autoWalkTarget = null;
      zenith.autoGravity = false;
      zenith.vx += (-3.6 - zenith.vx) * 0.22;
      zenith.facing = -1;
    } else if (keys.right && !keys.left) {
      zenith.autoWalkTarget = null;
      zenith.autoGravity = false;
      zenith.vx += (3.6 - zenith.vx) * 0.22;
      zenith.facing = 1;
    } else if (!manual && zenith.grounded && zenith.autoWalkTarget !== null) {
      const dist = zenith.autoWalkTarget - zenith.x;
      if (Math.abs(dist) < 4) {
        zenith.autoWalkTarget = null;
        zenith.vx = 0;
      } else {
        zenith.facing = dist > 0 ? 1 : -1;
        zenith.vx += (zenith.facing * 1.9 - zenith.vx) * 0.16;
      }
    } else if (zenith.grounded) {
      zenith.vx *= 0.78;
      if (Math.abs(zenith.vx) < 0.08) zenith.vx = 0;
    }

    if (zenith.grounded) {
      zenith.coyoteFrames = 6;
      zenith.idleFrames++;
      if (!keys.left && !keys.right && zenith.autoWalkTarget === null && zenith.mouseX > 0 && Math.abs(zenith.vx) < 0.2) {
        zenith.facing = zenith.mouseX >= zenith.x ? 1 : -1;
      }
      if (!inInitial5s && !manual && zenith.autoWalkTarget === null && zenith.idleFrames > zenith.nextHopAt) {
        zenith.idleFrames = 0;
        zenith.nextHopAt = 120 + Math.random() * 90;
        pickRandomAutoMove();
      }
    } else if (zenith.coyoteFrames > 0) {
      zenith.coyoteFrames--;
    }

    const prevY = zenith.y;
    zenith.x += zenith.vx;
    zenith.y += zenith.vy;
    if (!zenith.grounded) {
      zenith.vy += zenith.autoGravity ? 0.32 : GRAVITY;
      if (zenith.flipping) zenith.spin += 0.26;
    }

    if (!zenith.grounded && zenith.vy < 0 && zenith.dropCooldown === 0 && !zenith.targetEl) {
      const headY = zenith.y - 44;
      for (const hk of navHooks) {
        if (zenith.x >= hk.left - 8 && zenith.x <= hk.right + 8 && headY <= hk.grabY + 4 && zenith.y >= hk.grabY) {
          if (currentLandedEl) notifyLanded(null);
          zenith.hanging = true;
          zenith.hungHook = hk;
          zenith.x = hk.centerX;
          zenith.y = hk.grabY;
          zenith.vy = 0;
          zenith.vx = 0;
          zenith.flipping = false;
          zenith.idleFrames = 0;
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
        if (zenith.x >= p.left - 6 && zenith.x <= p.right + 6 && prevY <= p.top + 8 && zenith.y >= p.top) {
          const wasTargeted = zenith.targetEl === p.el && p.el !== null;
          zenith.targetEl = null;
          zenith.dropThroughY = -1;
          const impactVy = zenith.vy;
          zenith.y = p.top;
          if (!zenith.grounded && impactVy > 2.5) {
            if (manual && !wasTargeted && impactVy >= HURT_VY_THRESHOLD) {
              zenith.squash = 0.56;
              zenith.hurtUntil = now + 2200;
              spawnDust(zenith.x, zenith.y, 14, 4.5);
              say(HURT_LINES[Math.floor(Math.random() * HURT_LINES.length)], 2200);
              sfx('playHurt');
            } else {
              zenith.squash = 0.76;
              spawnDust(zenith.x, zenith.y, 6);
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
          landed = true;
          notifyLanded(p.el);
          break;
        }
      }
    }

    if (!zenith.hanging && !landed && zenith.grounded) {
      const activePlat = platforms.find((p) => zenith.x >= p.left - 6 && zenith.x <= p.right + 6 && Math.abs(zenith.y - p.top) < 4);
      if (!activePlat) {
        zenith.grounded = false;
        notifyLanded(null);
      } else if (activePlat.el !== currentLandedEl) {
        notifyLanded(activePlat.el);
      }
    }

    if (zenith.x < 16) { zenith.x = 16; zenith.vx = Math.max(0, zenith.vx); }
    if (zenith.x > w - 16) { zenith.x = w - 16; zenith.vx = Math.min(0, zenith.vx); }
    if (zenith.y > h - 12) {
      zenith.targetEl = null;
      zenith.dropThroughY = -1;
      const impactVy = zenith.vy;
      zenith.y = h - 12;
      if (!zenith.grounded && manual && impactVy >= HURT_VY_THRESHOLD) {
        zenith.squash = 0.56;
        zenith.hurtUntil = now + 2200;
        spawnDust(zenith.x, zenith.y, 14, 4.5);
        say(HURT_LINES[Math.floor(Math.random() * HURT_LINES.length)], 2200);
        sfx('playHurt');
      } else if (!zenith.grounded && impactVy > 2.5 && !zenith.autoGravity) {
        sfx('playLand', impactVy);
      }
      zenith.vy = 0;
      zenith.grounded = true;
      zenith.flipping = false;
      if (currentLandedEl) notifyLanded(null);
      else syncHud();
    }

    zenith.squash += (1 - zenith.squash) * 0.22;
    zenith.runCycle += Math.abs(zenith.vx) * 0.13;

    checkWorldInteractions();
  };

  const render = () => {
    ctx.clearRect(0, 0, w, h);
    if (zenith.active) {
      const muted = getMuted();
      const ink = getInk();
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
        const t = Math.min(1, (performance.now() - ts.startSwapAt) / 480);

        const tossT = Math.min(1, t / 0.65);
        const oldX = ts.btnX - tossT * 26;
        const oldY = ts.btnY + tossT * tossT * 42;
        drawCelestialIcon(ts.oldTheme, oldX, oldY, 1 - tossT * 0.35, 1 - tossT, ink);

        if (t > 0.25) {
          const putT = Math.min(1, (t - 0.25) / 0.75);
          const ease = 1 - Math.pow(1 - putT, 3);
          const newX = zenith.x + 10 + (ts.btnX - (zenith.x + 10)) * ease;
          const newY = (zenith.y + 12) + (ts.btnY - (zenith.y + 12)) * ease;
          drawCelestialIcon(ts.nextTheme, newX, newY, 0.7 + ease * 0.3, ease, ink);
        }
      }

      drawStickFigure(ink);
      drawThoughtBubble(ink, getBg(), getRule());
    }
    update();
    requestAnimationFrame(render);
  };

  const startZenith = () => {
    resize();
    if (platforms.length) {
      const titlePlat = platforms[0];
      zenith.x = titlePlat.left + 44;
      zenith.y = -30;
      zenith.vy = 2;
      zenith.vx = 0.8;
      zenith.grounded = false;
      zenith.dropCooldown = 45;
    }
    zenith.startedAt = performance.now();
    zenith.active = true;
    syncHud();
  };

  window.addEventListener('resize', resize, { passive: true });
  if (document.body.classList.contains('is-hero-ready')) {
    startZenith();
  } else {
    window.addEventListener('zk:loader-done', () => {
      setTimeout(startZenith, 350);
    }, { once: true });
  }

  requestAnimationFrame(render);
})();
