/* ===========================================================
   PAGE-WIPE — Smooth transition across /, /cv, and /projects/
   =========================================================== */
(() => {
    'use strict';

    const wipe = document.getElementById('pageWipe');
    if (!wipe) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let origin = null;
    let shouldAnimateArrival = false;
    try {
        shouldAnimateArrival = sessionStorage.getItem('zenith:wiping') === '1';
        sessionStorage.removeItem('zenith:wiping');
        const stored = sessionStorage.getItem('zenith:wipeOrigin');
        if (stored === 'left' || stored === 'right') {
            origin = stored;
            sessionStorage.removeItem('zenith:wipeOrigin');
        }
    } catch (_) {}

    if (!origin) {
        const attr = (wipe.getAttribute('data-wipe-origin') || '').toLowerCase();
        origin = (attr === 'left' || attr === 'right') ? attr : 'right';
    }

    wipe.style.transformOrigin = origin === 'left' ? 'left center' : 'right center';

    if (shouldAnimateArrival) {
        requestAnimationFrame(() => {
            wipe.classList.add('is-out');
            setTimeout(() => wipe.classList.remove('is-out'), 380);
        });
    }

    document.addEventListener('click', (e) => {
        const a = e.target.closest('a');
        if (!a) return;
        if (a.target && a.target !== '_self') return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

        const rawHref = a.getAttribute('href') || '';
        if (!rawHref || /^(mailto:|tel:|javascript:|#)/i.test(rawHref)) return;

        let targetUrl;
        try {
            targetUrl = new URL(a.href, window.location.href);
        } catch (_) {
            return;
        }

        if (targetUrl.origin !== window.location.origin) return;

        const normalize = (p) => {
            let path = p.toLowerCase().replace(/\\/g, '/');
            if (path.endsWith('/')) path += 'index.html';
            return path;
        };

        const targetPath = normalize(targetUrl.pathname);
        const currentPath = normalize(window.location.pathname);
        if (targetPath === currentPath) return;

        const isHtmlRoute = /\.(html|htm)$/i.test(targetPath) ||
            targetPath.endsWith('/index.html') ||
            /\/cv$/i.test(targetPath);
        if (!isHtmlRoute) return;

        e.preventDefault();
        try {
            sessionStorage.setItem('zenith:wipeOrigin', origin);
            sessionStorage.setItem('zenith:wiping', '1');
        } catch (_) {}
        wipe.classList.add('is-in');
        setTimeout(() => {
            window.location.href = a.href;
        }, 320);
    });
})();
