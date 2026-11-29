/* ==========================================================================
   NAV — Mobile drawer & live KTM clock
   ========================================================================== */
(() => {
  'use strict';

  // Mobile drawer
  const menuBtn = document.getElementById('menuToggle');
  const drawer = document.getElementById('mobileDrawer');

  if (menuBtn && drawer) {
    const toggle = (open) => {
      const next = typeof open === 'boolean' ? open : !drawer.classList.contains('is-open');
      drawer.classList.toggle('is-open', next);
      menuBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
      menuBtn.textContent = next ? 'Close' : 'Menu';
    };

    menuBtn.addEventListener('click', () => toggle());
    drawer.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => toggle(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) toggle(false);
    });
  }

  // Live Asia/Kathmandu time
  const clockEl = document.getElementById('ktmClock');
  if (clockEl) {
    const fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kathmandu',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    const update = () => {
      clockEl.textContent = `Kathmandu, Nepal · ${fmt.format(new Date())} NPT`;
    };
    let timer = null;
    const start = () => {
      update();
      if (!timer) timer = setInterval(update, 15000);
    };
    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    start();
  }
})();
