/* ==========================================================================
   WORK — Renders 12 Featured Projects + "See More (22)" Accessible Modal
   ========================================================================== */
(() => {
  'use strict';

  const grid = document.getElementById('workGrid');
  const moreBtn = document.getElementById('seeMoreBtn');
  const modal = document.getElementById('workModal');
  const modalTitle = document.getElementById('workModalTitle');
  const modalBody = document.getElementById('workModalBody');
  const modalClose = document.getElementById('workModalClose');

  if (!grid) return;

  let featured = [];
  let seeMore = [];
  let lastFocus = null;

  const esc = (s) => {
    const d = document.createElement('div');
    d.textContent = s || '';
    return d.innerHTML;
  };

  const openModal = (title, html, trigger) => {
    if (!modal) return;
    lastFocus = trigger || document.activeElement;
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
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
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  const openProjectDetail = (p, trigger) => {
    const stack = (p.tech_stack || []).join(' · ');
    const repoHtml = p.repo_url
      ? `<p style="margin-top:16px;"><a href="${esc(p.repo_url)}" target="_blank" rel="noopener" class="zk-archive-link">View on GitHub ↗</a></p>`
      : '';
    const html = `
      <p style="font-family:var(--font-mono);font-size:11px;color:var(--ink-muted);text-transform:uppercase;letter-spacing:0.06em;margin-bottom:10px;">${esc(p.tag)}</p>
      <p style="font-size:15px;line-height:1.6;color:var(--ink);margin-bottom:16px;">${esc(p.description)}</p>
      <p style="font-family:var(--font-mono);font-size:12px;color:var(--ink-secondary);">Stack: ${esc(stack)}</p>
      ${repoHtml}
    `;
    openModal(p.title, html, trigger);
  };

  const openArchiveModal = (trigger) => {
    const rows = seeMore.map((p) => {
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
    openModal(`More Projects (${seeMore.length})`, rows, trigger);
  };

  const renderFeatured = () => {
    grid.innerHTML = featured.map((p, i) => `
      <button type="button" class="zk-proj" data-idx="${i}">
        <div class="zk-proj__top">
          <span class="zk-proj__num">${String(i + 1).padStart(2, '0')}</span>
          <span class="zk-proj__tag">${esc(p.tag)}</span>
        </div>
        <div>
          <div class="zk-proj__title">${esc(p.title)}</div>
          <p class="zk-proj__desc">${esc(p.description)}</p>
        </div>
        <div class="zk-proj__stack">${esc((p.tech_stack || []).slice(0, 3).join(' · '))}</div>
      </button>
    `).join('');

    grid.querySelectorAll('.zk-proj').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        if (featured[idx]) openProjectDetail(featured[idx], btn);
      });
    });

    if (moreBtn) {
      moreBtn.textContent = `See More (${seeMore.length}) →`;
      moreBtn.addEventListener('click', () => openArchiveModal(moreBtn));
    }
  };

  const init = (data) => {
    featured = Array.isArray(data.featured) ? data.featured : [];
    seeMore = Array.isArray(data.see_more) ? data.see_more : [];
    renderFeatured();
  };

  // Prefer inline JSON fallback on file://, or fetch data/projects.json over HTTP
  const inline = document.getElementById('projectsInlineData');
  if (location.protocol === 'file:' && inline && inline.textContent) {
    try {
      init(JSON.parse(inline.textContent));
      return;
    } catch (_) {}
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
