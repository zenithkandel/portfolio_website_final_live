/* ===========================================================
   PROJECTS ARCHIVE — Progressive enhancement over static HTML
   Includes search/category filtering, accessible modal lightbox,
   deep-link routing (#slug / ?project=), and W3C WebMCP tools.
   =========================================================== */
(() => {
    'use strict';

    const $ = (sel, ctx) => (ctx || document).querySelector(sel);
    const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

    let allProjects = [];
    let activeCategory = 'all';
    let searchQuery = '';
    let currentModalProject = null;
    let currentImageIndex = 0;
    let lastFocusedEl = null;

    function esc(str) {
        const d = document.createElement('div');
        d.textContent = str || '';
        return d.innerHTML;
    }

    function normalizeProjects(data) {
        const raw = data.projects || (data.work && data.work.projects) || [];
        return raw.map((p, idx) => {
            const images = Array.isArray(p.images) && p.images.length > 0
                ? p.images
                : [p.coverImage || p.image || p.illustration || 'assets/svg/emblems/work.svg'];
            const cover = p.coverImage || p.image || images[0] || p.illustration;
            return {
                id: p.id || p.slug || 'proj-' + (idx + 1),
                slug: p.slug || p.id || 'proj-' + (idx + 1),
                num: p.num || String(idx + 1).padStart(2, '0'),
                title: p.title || 'Untitled Project',
                tag: p.tag || 'Project',
                category: p.category || (p.tag ? p.tag.split(',')[0].trim() : 'Builds'),
                year: String(p.year || '2025'),
                featured: Boolean(p.featured),
                badge: p.badge || '',
                description: p.description || '',
                longDescription: p.longDescription || p.description || '',
                chips: Array.isArray(p.chips) ? p.chips : [],
                coverImage: cover,
                images: images,
                githubUrl: p.githubUrl || p.github || '',
                liveUrl: p.liveUrl || p.live || ''
            };
        });
    }

    function loadData() {
        const inlineEl = document.getElementById('projectsData');
        if (inlineEl && inlineEl.textContent) {
            try {
                initProjects(JSON.parse(inlineEl.textContent));
                return;
            } catch (_) {}
        }

        fetch('../data/data.json')
            .then(res => res.json())
            .then(data => initProjects(data))
            .catch(err => console.error('[projects.js] Unable to load projects data:', err));
    }

    function initProjects(data) {
        if (!data) return;
        allProjects = normalizeProjects(data);
        renderCategoryTabs();
        bindExistingCardActions();
        initModalEvents();
        registerWebMcpTools();
        handleDeepLink();
    }

    function bindExistingCardActions() {
        $$('[data-open-project]').forEach(btn => {
            btn.addEventListener('click', () => openProjectModal(btn.dataset.openProject, btn));
        });
    }

    function renderCategoryTabs() {
        const container = $('#archiveCategories');
        if (!container) return;

        const catMap = new Map();
        catMap.set('all', 'All');
        catMap.set('featured', 'Featured');
        allProjects.forEach(p => {
            if (p.category && !catMap.has(p.category)) {
                catMap.set(p.category, p.category);
            }
        });

        let html = '';
        catMap.forEach((label, catKey) => {
            const isActive = catKey === activeCategory;
            html += `<button type="button" class="archive-cat-btn${isActive ? ' is-active' : ''}" data-cat="${esc(catKey)}" aria-pressed="${isActive ? 'true' : 'false'}">${esc(label)}</button>`;
        });
        container.innerHTML = html;

        $$('.archive-cat-btn', container).forEach(btn => {
            btn.addEventListener('click', () => {
                $$('.archive-cat-btn', container).forEach(b => {
                    b.classList.remove('is-active');
                    b.setAttribute('aria-pressed', 'false');
                });
                btn.classList.add('is-active');
                btn.setAttribute('aria-pressed', 'true');
                activeCategory = btn.dataset.cat;
                applyFilters();
            });
        });
    }

    function filterList(queryText, categoryName) {
        const q = String(queryText || '').trim().toLowerCase();
        return allProjects.filter(p => {
            if (categoryName === 'featured' && !p.featured) return false;
            if (categoryName !== 'all' && categoryName !== 'featured' && p.category !== categoryName) return false;
            if (q) {
                const haystack = [
                    p.title, p.tag, p.category, p.year,
                    p.description, p.longDescription, ...(p.chips || [])
                ].join(' ').toLowerCase();
                if (!haystack.includes(q)) return false;
            }
            return true;
        });
    }

    function applyFilters() {
        const grid = $('#projectsGrid');
        const empty = $('#archiveEmpty');
        const countDisplay = $('#archiveCount');
        if (!grid) return;

        const filtered = filterList(searchQuery, activeCategory);

        if (countDisplay) {
            countDisplay.textContent = `${filtered.length} project${filtered.length !== 1 ? 's' : ''}`;
        }

        if (filtered.length === 0) {
            grid.innerHTML = '';
            if (empty) empty.classList.add('is-visible');
            return;
        }

        if (empty) empty.classList.remove('is-visible');

        const photoIcon = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3"/></svg>';

        grid.innerHTML = filtered.map(p => {
            const imgCount = p.images.length;
            return `
                <article class="archive-item" id="${esc(p.slug)}" data-id="${esc(p.id)}">
                    <div class="archive-item__top">
                        <span class="archive-item__num">${esc(p.num)}</span>
                        <span class="archive-item__year">${esc(p.year)}</span>
                    </div>

                    <button type="button" class="archive-item__banner" data-open-project="${esc(p.id)}" aria-label="Open gallery and details for ${esc(p.title)}">
                        <img src="../${esc(p.coverImage)}" alt="${esc(p.title)} preview" width="800" height="500" loading="lazy" onerror="this.onerror=null;this.src='../assets/svg/emblems/work.svg'" />
                        ${imgCount > 1 ? `<span class="archive-item__photo-count">${photoIcon}<span>${imgCount}</span></span>` : ''}
                    </button>

                    <span class="archive-item__tag">${esc(p.tag)}</span>
                    <h2 class="archive-item__title">${esc(p.title)}</h2>
                    <p class="archive-item__desc">${esc(p.description)}</p>

                    <details class="archive-item__specs">
                        <summary>Architecture and context</summary>
                        <p class="archive-item__long">${esc(p.longDescription)}</p>
                    </details>

                    <div class="archive-item__chips">
                        ${(p.chips || []).map(c => `<span>${esc(c)}</span>`).join('')}
                    </div>

                    <div class="archive-item__footer">
                        ${p.liveUrl ? `
                            <a href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer" class="archive-cta-btn archive-cta-btn--primary">
                                <span>Live demo</span>
                            </a>` : ''}
                        ${p.githubUrl ? `
                            <a href="${esc(p.githubUrl)}" target="_blank" rel="noopener noreferrer" class="archive-cta-btn archive-cta-btn--secondary">
                                <span>GitHub</span>
                            </a>` : ''}
                        <button type="button" class="archive-cta-btn archive-cta-btn--ghost" data-open-project="${esc(p.id)}">
                            <span>Full details</span>
                        </button>
                    </div>
                </article>
            `;
        }).join('');

        bindExistingCardActions();
    }

    function initSearch() {
        const input = $('#archiveSearch');
        const clear = $('#archiveClear');
        const resetBtn = $('#archiveReset');
        const form = $('#archiveSearchForm');

        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                if (input) {
                    searchQuery = input.value;
                    applyFilters();
                }
            });
        }

        let debounce;
        if (input) {
            input.addEventListener('input', () => {
                clearTimeout(debounce);
                debounce = setTimeout(() => {
                    searchQuery = input.value;
                    if (clear) clear.classList.toggle('is-visible', searchQuery.length > 0);
                    applyFilters();
                }, 120);
            });
        }

        if (clear && input) {
            clear.addEventListener('click', () => {
                input.value = '';
                searchQuery = '';
                clear.classList.remove('is-visible');
                input.focus();
                applyFilters();
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                searchQuery = '';
                activeCategory = 'all';
                if (input) input.value = '';
                if (clear) clear.classList.remove('is-visible');
                $$('.archive-cat-btn').forEach(b => {
                    const active = b.dataset.cat === 'all';
                    b.classList.toggle('is-active', active);
                    b.setAttribute('aria-pressed', active ? 'true' : 'false');
                });
                applyFilters();
            });
        }
    }

    function openProjectModal(id, triggerEl) {
        const p = allProjects.find(item => item.id === id || item.slug === id);
        if (!p) return;

        lastFocusedEl = triggerEl || document.activeElement;
        currentModalProject = p;
        currentImageIndex = 0;

        const modal = $('#projectModal');
        const dialog = $('#projectModalDialog');
        const mainEl = $('.archive-main');
        const headerEl = $('#nav');
        const footerEl = $('footer');
        if (!modal || !dialog) return;

        renderModalContent(p);
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        if ('inert' in HTMLElement.prototype) {
            if (mainEl) mainEl.inert = true;
            if (headerEl) headerEl.inert = true;
            if (footerEl) footerEl.inert = true;
        }

        const closeBtn = $('#modalCloseBtn', dialog);
        if (closeBtn) closeBtn.focus();
    }

    function closeProjectModal() {
        const modal = $('#projectModal');
        const mainEl = $('.archive-main');
        const headerEl = $('#nav');
        const footerEl = $('footer');
        if (!modal) return;

        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        if ('inert' in HTMLElement.prototype) {
            if (mainEl) mainEl.inert = false;
            if (headerEl) headerEl.inert = false;
            if (footerEl) footerEl.inert = false;
        }
        currentModalProject = null;
        if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
            lastFocusedEl.focus();
        }
    }

    function renderModalContent(p) {
        const dialog = $('#projectModalDialog');
        if (!dialog) return;

        const images = p.images && p.images.length > 0 ? p.images : [p.coverImage];
        const hasMultiple = images.length > 1;

        dialog.innerHTML = `
            <button type="button" class="archive-modal__close" id="modalCloseBtn" aria-label="Close project details">&times;</button>

            <div class="archive-modal__head">
                <span class="archive-modal__index">${esc(p.num)}, ${esc(p.tag)}, ${esc(p.year)}</span>
                <h2 class="archive-modal__title" id="projectModalTitle">${esc(p.title)}</h2>
            </div>

            <div class="archive-modal__gallery">
                <img id="modalGalleryMain" class="archive-modal__gallery-main" src="../${esc(images[currentImageIndex])}" alt="${esc(p.title)} visual" width="800" height="500" onerror="this.onerror=null;this.src='../assets/svg/emblems/work.svg'" />
                ${hasMultiple ? `
                    <div class="archive-modal__gallery-nav">
                        <button type="button" class="archive-modal__gallery-btn" id="modalPrevImg" aria-label="Previous image">&lsaquo;</button>
                        <button type="button" class="archive-modal__gallery-btn" id="modalNextImg" aria-label="Next image">&rsaquo;</button>
                    </div>
                ` : ''}
            </div>

            ${hasMultiple ? `
                <div class="archive-modal__thumbnails">
                    ${images.map((img, i) => `
                        <button type="button" class="archive-modal__thumb${i === currentImageIndex ? ' is-active' : ''}" data-thumb-idx="${i}" aria-label="Show image ${i + 1} of ${images.length}">
                            <img src="../${esc(img)}" alt="" width="80" height="52" onerror="this.onerror=null;this.src='../assets/svg/emblems/work.svg'" />
                        </button>
                    `).join('')}
                </div>
            ` : ''}

            <div>
                <h3 class="archive-modal__section-title">Context and architecture</h3>
                <p class="archive-modal__body">${esc(p.longDescription || p.description)}</p>
            </div>

            <div>
                <h3 class="archive-modal__section-title">Technologies</h3>
                <div class="archive-modal__chips">
                    ${(p.chips || []).map(c => `<span>${esc(c)}</span>`).join('')}
                </div>
            </div>

            ${(p.liveUrl || p.githubUrl) ? `
                <div class="archive-modal__actions">
                    ${p.liveUrl ? `<a href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer" class="archive-cta-btn archive-cta-btn--primary"><span>Open live prototype</span></a>` : ''}
                    ${p.githubUrl ? `<a href="${esc(p.githubUrl)}" target="_blank" rel="noopener noreferrer" class="archive-cta-btn archive-cta-btn--secondary"><span>View on GitHub</span></a>` : ''}
                </div>
            ` : ''}
        `;

        const closeBtn = $('#modalCloseBtn', dialog);
        if (closeBtn) closeBtn.addEventListener('click', closeProjectModal);

        const prevBtn = $('#modalPrevImg', dialog);
        const nextBtn = $('#modalNextImg', dialog);
        if (prevBtn) prevBtn.addEventListener('click', () => switchModalImage(-1));
        if (nextBtn) nextBtn.addEventListener('click', () => switchModalImage(1));

        $$('[data-thumb-idx]', dialog).forEach(btn => {
            btn.addEventListener('click', () => setModalImage(parseInt(btn.dataset.thumbIdx, 10)));
        });
    }

    function switchModalImage(direction) {
        if (!currentModalProject || !currentModalProject.images) return;
        const total = currentModalProject.images.length;
        currentImageIndex = (currentImageIndex + direction + total) % total;
        updateModalGalleryImage();
    }

    function setModalImage(index) {
        currentImageIndex = index;
        updateModalGalleryImage();
    }

    function updateModalGalleryImage() {
        if (!currentModalProject) return;
        const mainImg = $('#modalGalleryMain');
        if (mainImg) {
            mainImg.src = '../' + currentModalProject.images[currentImageIndex];
        }
        $$('.archive-modal__thumb').forEach((thumb, i) => {
            thumb.classList.toggle('is-active', i === currentImageIndex);
        });
    }

    function initModalEvents() {
        const modal = $('#projectModal');
        if (!modal) return;
        const backdrop = $('.archive-modal__backdrop', modal);
        if (backdrop) backdrop.addEventListener('click', closeProjectModal);

        document.addEventListener('keydown', (e) => {
            if (!modal.classList.contains('is-open')) return;
            if (e.key === 'Escape') closeProjectModal();
            else if (e.key === 'ArrowLeft') switchModalImage(-1);
            else if (e.key === 'ArrowRight') switchModalImage(1);
        });
    }

    function handleDeepLink() {
        const params = new URLSearchParams(window.location.search);
        const target = params.get('project') || (window.location.hash ? window.location.hash.slice(1) : '');
        if (!target) return;
        const match = allProjects.find(p => p.id === target || p.slug === target);
        if (match) {
            const card = document.getElementById(match.slug);
            if (card) card.scrollIntoView({ block: 'center' });
        }
    }

    /* W3C WebMCP progressive tool registration (Chrome 150+ document.modelContext) */
    function registerWebMcpTools() {
        if (typeof document === 'undefined' || !('modelContext' in document) || !document.modelContext?.registerTool) {
            return;
        }
        try {
            document.modelContext.registerTool({
                name: 'search_portfolio_projects',
                description: 'Search and filter Zenith Kandel projects and security disclosures by keyword or category.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        query: { type: 'string', description: 'Keyword to search across project titles, descriptions, and technologies' },
                        category: {
                            type: 'string',
                            enum: ['all', 'featured', 'Civic Tech', 'Hardware & IoT', 'Transit', 'EdTech', 'Security Research'],
                            description: 'Optional category filter'
                        }
                    }
                },
                annotations: { readOnlyHint: true },
                execute: async ({ query = '', category = 'all' } = {}) => {
                    const matches = filterList(query, category);
                    return JSON.stringify({ count: matches.length, projects: matches });
                }
            });
        } catch (_) {}
    }

    document.addEventListener('DOMContentLoaded', () => {
        initSearch();
        loadData();
    });
})();
