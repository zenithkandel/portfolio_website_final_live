/* ==========================================================================
   WORK — Interactive Spotlight + Monochrome SVG Blueprints + 12 Tiles + 22 Archive
   ========================================================================== */
(() => {
  'use strict';

  const spotlightKicker = document.getElementById('spotKicker');
  const spotlightTitle = document.getElementById('spotTitle');
  const spotlightDesc = document.getElementById('spotDesc');
  const spotlightStack = document.getElementById('spotStack');
  const spotlightLink = document.getElementById('spotLink');
  const spotlightSchematic = document.getElementById('spotSchematic');
  const pedestalsEl = document.getElementById('workPedestals');
  const moreBtn = document.getElementById('seeMoreBtn');
  const modal = document.getElementById('workModal');
  const modalTitle = document.getElementById('workModalTitle');
  const modalBody = document.getElementById('workModalBody');
  const modalClose = document.getElementById('workModalClose');

  if (!pedestalsEl) return;

  let featured = [];
  let seeMore = [];
  let activeIdx = 0;
  let lastFocus = null;

  const esc = (s) => {
    const d = document.createElement('div');
    d.textContent = s || '';
    return d.innerHTML;
  };

  // Crisp bespoke monochrome SVG schematics per project archetype
  const getSchematic = (p) => {
    const t = (p.title || '').toLowerCase();
    if (t.includes('pos')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="18" y="14" width="110" height="92" rx="4" opacity="0.45"/><line x1="18" y1="34" x2="128" y2="34" opacity="0.45"/><rect x="28" y="44" width="42" height="16" rx="2"/><rect x="76" y="44" width="42" height="16" rx="2"/><rect x="28" y="66" width="90" height="10" rx="2" opacity="0.6"/><rect x="144" y="22" width="58" height="84" rx="3"/><path d="M154 38h38M154 50h28M154 62h38M154 84h38" stroke-dasharray="3 3"/></svg>`;
    }
    if (t.includes('sawari')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M24 92 C64 92, 68 32, 110 32 C152 32, 156 76, 196 44" stroke-dasharray="4 3" opacity="0.7"/><circle cx="24" cy="92" r="5" fill="currentColor"/><circle cx="110" cy="32" r="5"/><circle cx="196" cy="44" r="5" fill="currentColor"/><path d="M24 92 L110 32 L196 44" opacity="0.22"/></svg>`;
    }
    if (t.includes('lifeline')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="30" y="34" width="36" height="62" rx="4"/><line x1="48" y1="34" x2="48" y2="16"/><circle cx="48" cy="14" r="3" fill="currentColor"/><path d="M74 28 a26 26 0 0 1 0 36" opacity="0.5"/><path d="M88 20 a38 38 0 0 1 0 52" opacity="0.35"/><path d="M102 12 a50 50 0 0 1 0 68" opacity="0.2"/><rect x="148" y="40" width="44" height="54" rx="4"/><path d="M158 58h24M158 70h16" opacity="0.6"/></svg>`;
    }
    if (t.includes('bondpay')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="20" y="42" width="48" height="36" rx="4"/><rect x="86" y="34" width="48" height="52" rx="4"/><rect x="152" y="42" width="48" height="36" rx="4"/><path d="M68 60h18M134 60h18" stroke-dasharray="3 2"/><circle cx="110" cy="60" r="9"/><path d="M106 60l3 3 6-6"/></svg>`;
    }
    if (t.includes('zenchat')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="32" y="24" width="44" height="72" rx="6"/><rect x="144" y="24" width="44" height="72" rx="6"/><circle cx="110" cy="60" r="14" stroke-dasharray="3 3" opacity="0.5"/><path d="M82 52h56M130 46l8 6-8 6M138 68H82M90 62l-8 6 8 6"/></svg>`;
    }
    if (t.includes('devtools')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="20" y="18" width="180" height="84" rx="4" opacity="0.5"/><line x1="20" y1="36" x2="200" y2="36" opacity="0.4"/><path d="M34 52h52M34 66h120M34 80h86" stroke-dasharray="4 3"/><circle cx="176" cy="70" r="14"/><path d="M170 70h12M176 64v12"/></svg>`;
    }
    return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="24" y="20" width="172" height="80" rx="4" opacity="0.4"/><line x1="24" y1="38" x2="196" y2="38" opacity="0.4"/><rect x="36" y="48" width="60" height="38" rx="2" opacity="0.7"/><path d="M108 52h74M108 64h54M108 76h64" opacity="0.5"/></svg>`;
  };

  const setSpotlight = (idx) => {
    const p = featured[idx];
    if (!p) return;
    activeIdx = idx;

    if (spotlightKicker) spotlightKicker.textContent = `${String(idx + 1).padStart(2, '0')} / ${p.tag}`;
    if (spotlightTitle) spotlightTitle.textContent = p.title;
    if (spotlightDesc) spotlightDesc.textContent = p.description;
    if (spotlightStack) spotlightStack.textContent = (p.tech_stack || []).join(' · ');
    if (spotlightSchematic) spotlightSchematic.innerHTML = getSchematic(p);
    if (spotlightLink) {
      if (p.repo_url) {
        spotlightLink.href = p.repo_url;
        spotlightLink.style.display = 'inline-flex';
      } else {
        spotlightLink.style.display = 'none';
      }
    }

    pedestalsEl.querySelectorAll('.zk-pedestal').forEach((btn, i) => {
      btn.classList.toggle('is-active', i === idx);
    });
  };

  const openArchiveModal = (trigger) => {
    if (!modal) return;
    lastFocus = trigger || document.activeElement;
    modalTitle.textContent = `More Projects (${seeMore.length})`;
    modalBody.innerHTML = seeMore.map((p) => {
      const link = p.repo_url
        ? `<a href="${esc(p.repo_url)}" target="_blank" rel="noopener" class="zk-archive-link">GitHub ↗</a>`
        : `<span style="font-family:var(--font-mono);font-size:11px;color:var(--ink-muted);">Local</span>`;
      return `
        <div class="zk-archive-row">
          <div>
            <span class="zk-archive-name">${esc(p.title)}</span>
            <span class="zk-archive-tag">${esc(p.tag)} · ${esc((p.tech_stack || []).slice(0, 3).join(', '))}</span>
          </div>
          <p class="zk-archive-desc">${esc(p.description)}</p>
          <div>${link}</div>
        </div>
      `;
    }).join('');
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (modalClose) modalClose.focus();
  };

  const closeModal = () => {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  };

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  const renderFeatured = () => {
    pedestalsEl.innerHTML = featured.map((p, i) => `
      <button type="button" class="zk-pedestal${i === 0 ? ' is-active' : ''}" data-idx="${i}">
        <div class="zk-pedestal__top">
          <span class="zk-pedestal__num">${String(i + 1).padStart(2, '0')}</span>
          <span class="zk-pedestal__tag">${esc((p.tag || '').split('·')[0].trim())}</span>
        </div>
        <span class="zk-pedestal__name">${esc(p.title)}</span>
        <span class="zk-pedestal__tech">${esc((p.tech_stack || []).slice(0, 2).join(' · '))}</span>
      </button>
    `).join('');

    pedestalsEl.querySelectorAll('.zk-pedestal').forEach((btn) => {
      btn.addEventListener('click', () => {
        setSpotlight(Number(btn.dataset.idx));
      });
    });

    setSpotlight(0);

    if (moreBtn) {
      moreBtn.textContent = `See More (${seeMore.length}) →`;
      moreBtn.addEventListener('click', () => openArchiveModal(moreBtn));
    }

    if (typeof window.zkRefreshPlatforms === 'function') {
      window.zkRefreshPlatforms();
    }
  };

  window.addEventListener('zk:zenith-land', (e) => {
    const el = e.detail && e.detail.el;
    if (el && el.classList.contains('zk-pedestal')) {
      const idx = Number(el.dataset.idx);
      if (!Number.isNaN(idx) && idx !== activeIdx) {
        setSpotlight(idx);
      }
    }
  });

  // Contact quick-copy buttons
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.copy;
      if (!val || !navigator.clipboard) return;
      navigator.clipboard.writeText(val).then(() => {
        const prev = btn.textContent;
        btn.textContent = 'Copied!';
        setTimeout(() => { btn.textContent = prev; }, 1600);
      });
    });
  });

  const init = (data) => {
    featured = Array.isArray(data.featured) ? data.featured : [];
    seeMore = Array.isArray(data.see_more) ? data.see_more : [];
    renderFeatured();
  };

  const inline = document.getElementById('projectsInlineData');
  if (location.protocol === 'file:' && inline && inline.textContent) {
    try { init(JSON.parse(inline.textContent)); return; } catch (_) {}
  }

  fetch('data/projects.json')
    .then((r) => r.json())
    .then(init)
    .catch(() => {
      if (inline && inline.textContent) {
        try { init(JSON.parse(inline.textContent)); } catch (_) {}
      }
    });
})();
