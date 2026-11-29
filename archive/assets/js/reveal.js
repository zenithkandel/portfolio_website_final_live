/* ===========================================================
   REVEAL — IntersectionObserver reveals, nav scroll-spy,
   accessible mobile drawer with focus return
   =========================================================== */
(() => {
    'use strict';

    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* Reveal */
    const items = $$('[data-reveal]');
    if (items.length) {
        if (reduceMotion || !('IntersectionObserver' in window)) {
            items.forEach(i => i.classList.add('in-view'));
        } else {
            const io = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('in-view');
                        io.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
            items.forEach(i => io.observe(i));
        }
    }

    /* Nav scroll & surface theme tracking (passive listener, zero rAF loop) */
    const nav = $('#nav');
    if (nav) {
        let lastSectionWasDark = false;

        const setTheme = (isDark) => {
            lastSectionWasDark = isDark;
            const isDarkMode = document.documentElement.classList.contains('dark-mode');
            nav.classList.toggle('is-on-dark', isDark || isDarkMode);
        };

        const updateOnScroll = () => {
            const y = window.scrollY;
            nav.classList.toggle('is-scrolled', y > 16);
            if (y < 60) {
                setTheme(false);
            }
        };

        window.addEventListener('scroll', updateOnScroll, { passive: true });
        updateOnScroll();

        const themeSources = $$('.surface, .hero');
        if (themeSources.length && 'IntersectionObserver' in window) {
            const themeObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        setTheme(entry.target.classList.contains('surface--dark'));
                    }
                });
            }, { rootMargin: '-80px 0px -88% 0px', threshold: 0 });
            themeSources.forEach(s => themeObserver.observe(s));
        }

        window.addEventListener('theme-change', () => setTheme(lastSectionWasDark));

        const links = $$('.nav__link');
        const targets = links
            .map(a => {
                const href = a.getAttribute('href') || '';
                return href.startsWith('#') ? $(href) : null;
            })
            .filter(Boolean);

        if (targets.length && 'IntersectionObserver' in window) {
            const spy = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const id = '#' + entry.target.id;
                        links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === id));
                    }
                });
            }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
            targets.forEach(t => spy.observe(t));
        }
    }

    /* Accessible Mobile Menu */
    const btn = $('#navMenu');
    const menu = $('#mobileMenu');
    if (btn && menu) {
        const mainEl = $('main');
        const footerEl = $('footer');
        const menuLinks = $$('.mobile-menu__link', menu);

        const setOpenState = (open) => {
            btn.classList.toggle('is-open', open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            btn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
            menu.classList.toggle('is-open', open);
            menu.setAttribute('aria-hidden', open ? 'false' : 'true');
            if ('inert' in HTMLElement.prototype) {
                menu.inert = !open;
                if (mainEl) mainEl.inert = open;
                if (footerEl) footerEl.inert = open;
            }
            document.body.style.overflow = open ? 'hidden' : '';
            if (open && menuLinks[0]) {
                menuLinks[0].focus();
            } else if (!open) {
                btn.focus();
            }
        };

        if ('inert' in HTMLElement.prototype) menu.inert = true;

        btn.addEventListener('click', () => setOpenState(!menu.classList.contains('is-open')));
        menuLinks.forEach(a => a.addEventListener('click', () => setOpenState(false)));
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && menu.classList.contains('is-open')) {
                setOpenState(false);
            }
        });
    }
})();
