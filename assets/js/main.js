/* ==========================================================================
   MAIN — Theme toggle, mobile drawer, and hero entrance sync
   ========================================================================== */
(() => {
  'use strict';

  // Reveal hero when loader finishes (or immediately if no loader)
  const triggerHero = () => {
    document.body.classList.add('is-hero-ready');
  };

  if (document.getElementById('zkLoader')) {
    window.addEventListener('zk:loader-done', triggerHero, { once: true });
  } else {
    triggerHero();
  }

  // Theme toggle (dark-first monochrome <-> light monochrome)
  const themeBtn = document.getElementById('themeToggle');
  const root = document.documentElement;

  const applyTheme = (theme) => {
    if (theme === 'light') root.setAttribute('data-theme', 'light');
    else root.removeAttribute('data-theme');
    if (themeBtn) {
      themeBtn.textContent = theme === 'light' ? 'Dark' : 'Light';
      themeBtn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
    }
  };

  try {
    const saved = localStorage.getItem('zk-theme');
    if (saved === 'light') applyTheme('light');
  } catch (_) {}

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next);
      try {
        localStorage.setItem('zk-theme', next);
      } catch (_) {}
    });
  }

  // Accessible mobile drawer
  const menuBtn = document.getElementById('menuToggle');
  const drawer = document.getElementById('mobileDrawer');
  if (menuBtn && drawer) {
    const toggleDrawer = (open) => {
      const isOpen = typeof open === 'boolean' ? open : !drawer.classList.contains('is-open');
      drawer.classList.toggle('is-open', isOpen);
      menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      menuBtn.textContent = isOpen ? 'Close' : 'Menu';
    };

    menuBtn.addEventListener('click', () => toggleDrawer());
    drawer.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => toggleDrawer(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        toggleDrawer(false);
      }
    });
  }
})();
