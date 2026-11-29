/* ===========================================================
   MAIN — theme toggle + footer year utility
   =========================================================== */
(() => {
    'use strict';

    const yearEl = document.querySelector('[data-year]');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    const themeBtn = document.getElementById('themeToggle');
    if (themeBtn) {
        const syncThemeState = (isDark) => {
            document.body.classList.toggle('dark-mode', isDark);
            themeBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
        };

        syncThemeState(document.documentElement.classList.contains('dark-mode'));

        themeBtn.addEventListener('click', () => {
            const isDark = document.documentElement.classList.toggle('dark-mode');
            syncThemeState(isDark);
            try {
                localStorage.setItem('theme', isDark ? 'dark' : 'light');
            } catch (_) {}
            window.dispatchEvent(new CustomEvent('theme-change', { detail: { isDark } }));
        });
    }
})();
