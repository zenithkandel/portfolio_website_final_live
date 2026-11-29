/* ==========================================================================
   LOADER — Cursive Stroke + Load-Aware Repeat + Split-Shutter Transition
   ========================================================================== */
(() => {
  'use strict';

  const loader = document.getElementById('zkLoader');
  if (!loader) return;

  const svg = loader.querySelector('.zk-loader__svg');
  const paths = Array.from(loader.querySelectorAll('.zk-loader__path'));
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let finished = false;
  let pageLoaded = document.readyState === 'complete';
  const timers = [];

  if (!pageLoaded) {
    window.addEventListener('load', () => {
      pageLoaded = true;
    }, { once: true });
  }

  const dismiss = () => {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);

    // Phase 1: Draw 1px center seam & gently fade signature
    loader.classList.add('is-seaming');

    // Phase 2: Part top & bottom curtains to reveal Hero underneath
    timers.push(setTimeout(() => {
      loader.classList.add('is-splitting');
      document.body.classList.remove('is-loading');
      window.dispatchEvent(new CustomEvent('zk:loader-done'));
    }, 340));

    // Phase 3: Remove loader from hit-testing
    timers.push(setTimeout(() => {
      loader.classList.add('is-hidden');
      loader.setAttribute('aria-hidden', 'true');
    }, 1220));
  };

  document.addEventListener('keydown', (e) => {
    if (!finished && (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter')) {
      dismiss();
    }
  });

  if (prefersReduced) {
    paths.forEach((p) => {
      p.style.strokeDasharray = 'none';
      p.style.strokeDashoffset = '0';
    });
    const waitReduced = () => {
      if (pageLoaded) dismiss();
      else timers.push(setTimeout(waitReduced, 200));
    };
    timers.push(setTimeout(waitReduced, 450));
    return;
  }

  const sequence = paths.map((p) => ({
    p,
    len: p.getTotalLength(),
    dur: Number(p.dataset.dur || 1000),
    delay: Number(p.dataset.delay || 0)
  }));

  const resetStrokes = () => {
    if (svg) svg.style.opacity = '1';
    sequence.forEach(({ p, len }) => {
      p.style.transition = 'none';
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = `${len}`;
    });
  };

  const runCycle = () => {
    if (finished) return;
    resetStrokes();

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (finished) return;
        let maxEnd = 0;
        sequence.forEach(({ p, dur, delay }) => {
          p.style.transition = `stroke-dashoffset ${dur}ms cubic-bezier(0.4, 0, 0.2, 1) ${delay}ms`;
          p.style.strokeDashoffset = '0';
          if (delay + dur > maxEnd) maxEnd = delay + dur;
        });

        timers.push(setTimeout(() => {
          if (finished) return;
          if (pageLoaded) {
            timers.push(setTimeout(dismiss, 480));
          } else {
            if (svg) {
              svg.style.transition = 'opacity 380ms ease';
              svg.style.opacity = '0';
            }
            timers.push(setTimeout(runCycle, 420));
          }
        }, maxEnd));
      });
    });
  };

  runCycle();
})();
