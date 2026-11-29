/* ===========================================================
   HORIZONTAL SCROLL — Event-driven project scroll rail
   Uses cached metrics + passive scroll updates (zero idle rAF loop)
   =========================================================== */
(() => {
    'use strict';

    const section = document.querySelector('.horizontal-scroll-section');
    const sticky = document.querySelector('.horizontal-scroll-sticky');
    const track = document.querySelector('.horizontal-scroll-track');
    const list = document.querySelector('.project-list');

    if (!section || !sticky || !track || !list) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const mql = window.matchMedia('(min-width: 861px)');

    const progressBar = document.createElement('div');
    progressBar.className = 'horizontal-scroll-progress';
    progressBar.setAttribute('aria-hidden', 'true');
    const progressFill = document.createElement('div');
    progressFill.className = 'horizontal-scroll-progress__fill';
    progressBar.appendChild(progressFill);
    sticky.appendChild(progressBar);

    let maxTranslate = 0;
    let triggerDepth = 0;
    let isEnabled = false;
    let ticking = false;

    const calculateMetrics = () => {
        if (!mql.matches) {
            section.style.height = '';
            sticky.style.top = '';
            list.style.transform = '';
            progressFill.style.transform = 'scaleX(0)';
            isEnabled = false;
            return;
        }

        isEnabled = true;
        const listWidth = list.scrollWidth;
        const containerWidth = track.clientWidth;
        maxTranslate = Math.max(0, listWidth - containerWidth + (window.innerWidth * 0.06));

        if (maxTranslate > 0) {
            const headerEl = section.querySelector('.section');
            const headerHeight = headerEl ? headerEl.offsetHeight : 0;
            const stickyHeight = sticky.offsetHeight;
            const stickyTop = Math.max(76, window.innerHeight - stickyHeight);

            triggerDepth = headerHeight - stickyTop;
            sticky.style.top = `${stickyTop}px`;
            section.style.height = `${headerHeight + stickyHeight + maxTranslate}px`;
        } else {
            section.style.height = '';
            sticky.style.top = '';
            triggerDepth = 0;
        }
        updatePosition();
    };

    const updatePosition = () => {
        ticking = false;
        if (!isEnabled || maxTranslate <= 0) return;

        const sectionTop = section.getBoundingClientRect().top;
        let progress = 0;
        if (sectionTop <= -triggerDepth) {
            const past = -sectionTop - triggerDepth;
            progress = Math.min(Math.max(past / maxTranslate, 0), 1);
        }

        const translateVal = progress * maxTranslate;
        list.style.transform = `translate3d(${-translateVal.toFixed(1)}px, 0, 0)`;
        progressFill.style.transform = `scaleX(${progress.toFixed(4)})`;
    };

    const requestUpdate = () => {
        if (!ticking && isEnabled) {
            ticking = true;
            requestAnimationFrame(updatePosition);
        }
    };

    window.addEventListener('scroll', requestUpdate, { passive: true });

    if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(calculateMetrics);
        ro.observe(list);
        ro.observe(document.documentElement);
    } else {
        window.addEventListener('resize', calculateMetrics);
    }

    if (mql.addEventListener) {
        mql.addEventListener('change', calculateMetrics);
    }

    window.addEventListener('load', calculateMetrics);
    calculateMetrics();
})();
