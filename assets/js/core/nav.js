/* ==========================================================================
   NAV — Mobile drawer
   ========================================================================== */
(() => {
  'use strict';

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
})();
