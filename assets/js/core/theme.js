/* ==========================================================================
   THEME — localStorage 'theme' controller ('dark' | 'light')
   Coordinates Sun/Moon swap animation with Zenith character when available.
   ========================================================================== */
(() => {
  'use strict';

  const STORAGE_KEY = 'theme';
  const root = document.documentElement;
  const btn = document.getElementById('themeToggle');
  const metaTheme = document.querySelector('meta[name="theme-color"]');

  const getTheme = () => {
    try {
      const val = localStorage.getItem(STORAGE_KEY);
      return val === 'light' ? 'light' : 'dark';
    } catch (_) {
      return 'dark';
    }
  };

  const applyTheme = (mode, persist = true) => {
    const clean = mode === 'light' ? 'light' : 'dark';
    if (clean === 'light') root.setAttribute('data-theme', 'light');
    else root.removeAttribute('data-theme');

    if (metaTheme) {
      metaTheme.setAttribute('content', clean === 'light' ? '#fafafa' : '#09090b');
    }

    if (btn) {
      btn.setAttribute('aria-pressed', clean === 'light' ? 'true' : 'false');
      btn.setAttribute('aria-label', clean === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
    }

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, clean);
      } catch (_) {}
    }

    window.dispatchEvent(new CustomEvent('zk:theme-change', { detail: { theme: clean } }));
  };

  window.setTheme = (mode) => applyTheme(mode, true);

  applyTheme(getTheme(), false);

  if (btn) {
    btn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      if (typeof window.zkZenithThemeSwap === 'function' && window.scrollY < 160) {
        window.zkZenithThemeSwap(next, btn, () => applyTheme(next, true));
      } else {
        applyTheme(next, true);
      }
    });
  }

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) applyTheme(e.newValue, false);
  });
})();
