/* ==========================================================================
   TRANSITIONS — Nav Spy, Section Entrance Reveals & Zenith Section Entry
   ========================================================================== */
(() => {
  'use strict';

  const pages = Array.from(document.querySelectorAll('.zk-page'));
  const hero = document.getElementById('top');
  const navLinks = Array.from(document.querySelectorAll('.zk-nav__link'));
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const wipe = document.createElement('div');
  wipe.className = 'zk-wipe';
  wipe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(wipe);

  const setActiveNav = (id) => {
    navLinks.forEach((link) => {
      const href = link.getAttribute('href') || '';
      link.classList.toggle('is-active', href === `#${id}`);
    });
  };

  if ('IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          if (typeof window.zkRefreshPlatforms === 'function') {
            setTimeout(window.zkRefreshPlatforms, 260);
          }
        }
      });
    }, { threshold: 0.22 });

    pages.forEach((p) => revealObs.observe(p));

    const spyObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveNav(entry.target.id);
        }
      });
    }, { threshold: 0.45 });

    if (hero) spyObs.observe(hero);
    pages.forEach((p) => spyObs.observe(p));
  } else {
    pages.forEach((p) => p.classList.add('is-visible'));
  }

  const navigateTo = (targetId) => {
    const target = document.getElementById(targetId);
    if (!target) return;

    if (prefersReduced) {
      target.scrollIntoView({ behavior: 'auto' });
      target.classList.add('is-visible');
      return;
    }

    wipe.classList.add('is-active');
    setTimeout(() => {
      if (target.classList.contains('zk-page')) {
        target.classList.remove('is-visible');
      }
      target.scrollIntoView({ behavior: 'auto' });
      setActiveNav(targetId);

      requestAnimationFrame(() => {
        wipe.classList.remove('is-active');
        if (target.classList.contains('zk-page')) {
          setTimeout(() => {
            target.classList.add('is-visible');
            if (typeof window.zkZenithEnterSection === 'function') {
              window.zkZenithEnterSection();
            }
          }, 80);
        } else if (typeof window.zkZenithEnterSection === 'function') {
          setTimeout(window.zkZenithEnterSection, 80);
        }
      });
    }, 240);
  };

  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (!href || href.length < 2) return;
      const id = href.slice(1);
      if (document.getElementById(id)) {
        e.preventDefault();
        navigateTo(id);
      }
    });
  });
})();
