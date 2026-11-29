/* ==========================================================================
   WORK — Interactive Spotlight + Unboxed 12-Project Index + 22 Archive Modal
   Syncs automatically when Zenith lands on any index line.
   ========================================================================== */
(() => {
  'use strict';

  const spotlightTitle = document.getElementById('spotTitle');
  const spotlightDesc = document.getElementById('spotDesc');
  const spotlightStack = document.getElementById('spotStack');
  const spotlightLink = document.getElementById('spotLink');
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

  const setSpotlight = (idx) => {
    const p = featured[idx];
    if (!p) return;
    activeIdx = idx;

    if (spotlightTitle) spotlightTitle.textContent = p.title;
    if (spotlightDesc) spotlightDesc.textContent = p.description;
    if (spotlightStack) spotlightStack.textContent = (p.tech_stack || []).join(', ');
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
    modalTitle.textContent = `Archive (${seeMore.length} more builds)`;
    modalBody.innerHTML = seeMore.map((p) => {
      const link = p.repo_url
        ? `<a href="${esc(p.repo_url)}" target="_blank" rel="noopener" class="zk-archive-link">GitHub</a>`
        : `<span style="font-size:13px;color:var(--ink-muted);">Local</span>`;
      return `
        <div class="zk-archive-row">
          <div>
            <span class="zk-archive-name">${esc(p.title)}</span>
            <span class="zk-archive-tag">${esc((p.tech_stack || []).slice(0, 3).join(', '))}</span>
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
        <span class="zk-pedestal__name">${esc(p.title)}</span>
        <span class="zk-pedestal__num">${String(i + 1).padStart(2, '0')}</span>
      </button>
    `).join('');

    pedestalsEl.querySelectorAll('.zk-pedestal').forEach((btn) => {
      btn.addEventListener('click', () => {
        setSpotlight(Number(btn.dataset.idx));
      });
    });

    setSpotlight(0);

    if (moreBtn) {
      moreBtn.textContent = `Archive (${seeMore.length})`;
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

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.copy;
      if (!val) return;
      const done = () => {
        const prev = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(() => { btn.textContent = prev; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(done).catch(done);
      } else {
        done();
      }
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
