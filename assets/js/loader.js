/* ==========================================================================
   LOADER — Deliberate cursive stroke-dashoffset animation
   Repeats smoothly if the page has not finished loading yet.
   ========================================================================== */
(() => {
  'use strict';

  const loader = document.getElementById('zkLoader');
  if (!loader) return;

  const svg = loader.querySelector('.zk-loader__svg');
  const paths = Array.from(loader.querySelectorAll('.zk-loader__path'));
  const skipBtn = document.getElementById('zkLoaderSkip');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let finished = false;
  let pageLoaded = document.readyState === 'complete';
  let timers = [];

  if (!pageLoaded) {
    window.addEventListener('load', () => {
      pageLoaded = true;
    }, { once: true });
  }

  const dismiss = () => {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    loader.classList.add('is-done');
    document.body.classList.remove('is-loading');
    window.dispatchEvent(new CustomEvent('zk:loader-done'));
    setTimeout(() => {
      loader.setAttribute('aria-hidden', 'true');
    }, 700);
  };

  if (skipBtn) {
    skipBtn.addEventListener('click', dismiss);
  }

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
      else timers.push(setTimeout(waitReduced, 250));
    };
    timers.push(setTimeout(waitReduced, 500));
    return;
  }

  const sequence = paths.map((p) => {
    const len = p.getTotalLength();
    return {
      p,
      len,
      dur: Number(p.dataset.dur || 1000),
      delay: Number(p.dataset.delay || 0)
    };
  });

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
            // Page is ready: hold briefly so the completed signature breathes, then lift
            timers.push(setTimeout(dismiss, 550));
          } else {
            // Still loading: gently fade out the signature and repeat the cycle
            if (svg) {
              svg.style.transition = 'opacity 400ms ease';
              svg.style.opacity = '0';
            }
            timers.push(setTimeout(runCycle, 450));
          }
        }, maxEnd));
      });
    });
  };

  runCycle();
})();
