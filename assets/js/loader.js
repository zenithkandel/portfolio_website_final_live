/* ==========================================================================
   LOADER — Sequential cursive stroke-dashoffset animation
   ========================================================================== */
(() => {
  'use strict';

  const loader = document.getElementById('zkLoader');
  if (!loader) return;

  const paths = Array.from(loader.querySelectorAll('.zk-loader__path'));
  const skipBtn = document.getElementById('zkLoaderSkip');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let finished = false;
  let timers = [];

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
    timers.push(setTimeout(dismiss, 450));
    return;
  }

  // Prepare exact stroke lengths
  const sequence = paths.map((p) => {
    const len = p.getTotalLength();
    p.style.strokeDasharray = `${len}`;
    p.style.strokeDashoffset = `${len}`;
    p.style.transition = 'none';
    const dur = Number(p.dataset.dur || 600);
    const delay = Number(p.dataset.delay || 0);
    return { p, len, dur, delay };
  });

  // Trigger sequential Apple-style calligraphy draw on next frame
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      let maxEnd = 0;
      sequence.forEach(({ p, dur, delay }) => {
        p.style.transition = `stroke-dashoffset ${dur}ms cubic-bezier(0.37, 0, 0.63, 1) ${delay}ms`;
        p.style.strokeDashoffset = '0';
        if (delay + dur > maxEnd) maxEnd = delay + dur;
      });
      timers.push(setTimeout(dismiss, maxEnd + 420));
    });
  });
})();
