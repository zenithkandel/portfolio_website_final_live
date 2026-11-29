/* ==========================================================================
   WORK — Project Vault & Arcade Monitor + 12 SVG Blueprints + 22 Archive
   ========================================================================== */
(() => {
  'use strict';

  const spotlightKicker = document.getElementById('spotKicker');
  const spotlightTitle = document.getElementById('spotTitle');
  const spotlightDesc = document.getElementById('spotDesc');
  const spotlightStack = document.getElementById('spotStack');
  const spotlightLink = document.getElementById('spotLink');
  const spotlightSchematic = document.getElementById('spotSchematic');
  const spotlightStatus = document.getElementById('spotStatus');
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
  const unlocked = new Set();

  const esc = (s) => {
    const d = document.createElement('div');
    d.textContent = s || '';
    return d.innerHTML;
  };

  // Distinct monochrome SVG architectural blueprints for all 12 featured projects
  const getSchematic = (p) => {
    const t = (p.title || '').toLowerCase();
    const s = (p.slug || '').toLowerCase();

    // 01 / Himalix POS — Terminal SKU grid + bus link + IRD fiscal thermal receipt
    if (s === 'pos' || t.includes('pos')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="14" y="14" width="114" height="92" rx="3" opacity="0.55"/>
        <line x1="14" y1="30" x2="128" y2="30" opacity="0.45"/>
        <circle cx="23" cy="22" r="2" fill="currentColor" opacity="0.6"/>
        <circle cx="31" cy="22" r="2" fill="currentColor" opacity="0.35"/>
        <rect x="22" y="38" width="28" height="16" rx="1.5"/>
        <rect x="57" y="38" width="28" height="16" rx="1.5"/>
        <rect x="92" y="38" width="28" height="16" rx="1.5" opacity="0.65"/>
        <rect x="22" y="60" width="28" height="16" rx="1.5" opacity="0.65"/>
        <rect x="57" y="60" width="28" height="16" rx="1.5"/>
        <rect x="92" y="60" width="28" height="16" rx="1.5" opacity="0.45"/>
        <rect x="22" y="84" width="98" height="14" rx="2"/>
        <path d="M28 91h44M104 91h10" stroke-width="1.5"/>
        <path d="M128 58h16" stroke-dasharray="2.5 2.5" opacity="0.6"/>
        <path d="M144 20h62v82l-7-4-7 4-7-4-7 4-7-4-7 4-7-4-7 4-6-4V20z"/>
        <path d="M153 33h44M153 43h28M153 53h40M153 63h22" opacity="0.65"/>
        <line x1="153" y1="74" x2="197" y2="74" stroke-dasharray="2 2" opacity="0.45"/>
        <path d="M155 83v10M159 83v10M162 83v10M167 83v10M172 83v10M175 83v10M181 83v10M185 83v10M190 83v10M194 83v10" stroke-width="1.1"/>
      </svg>`;
    }

    // 02 / Sawari — Kathmandu bus transit route graph + transfer hub
    if (s.includes('sawari') || t.includes('sawari')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M20 20h180M20 60h180M20 100h180M60 14v92M110 14v92M160 14v92" opacity="0.1"/>
        <path d="M26 92 C62 92, 64 34, 108 34 C146 34, 152 68, 194 42" stroke-width="1.6"/>
        <path d="M52 24 C74 52, 88 78, 108 82 C136 88, 158 88, 190 92" stroke-dasharray="4 3" opacity="0.65"/>
        <line x1="108" y1="34" x2="108" y2="82" stroke-dasharray="2 2" opacity="0.5"/>
        <circle cx="26" cy="92" r="4.5" fill="currentColor"/>
        <circle cx="64" cy="60" r="3.5" fill="currentColor" opacity="0.7"/>
        <circle cx="108" cy="34" r="7"/>
        <circle cx="108" cy="34" r="3" fill="currentColor"/>
        <circle cx="108" cy="82" r="4"/>
        <circle cx="152" cy="54" r="3.5"/>
        <circle cx="194" cy="42" r="4.5" fill="currentColor"/>
        <circle cx="190" cy="92" r="3.5" opacity="0.7"/>
        <rect x="132" y="18" width="26" height="12" rx="2"/>
        <circle cx="138" cy="30" r="2" fill="currentColor"/>
        <circle cx="152" cy="30" r="2" fill="currentColor"/>
      </svg>`;
    }

    // 03 / LifeLine — LoRa handheld beacon + sub-GHz RF waves + command center
    if (s.includes('lifeline') || t.includes('lifeline')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="20" y="38" width="36" height="66" rx="4"/>
        <line x1="38" y1="38" x2="38" y2="14" stroke-width="1.6"/>
        <circle cx="38" cy="13" r="3" fill="currentColor"/>
        <rect x="26" y="46" width="24" height="18" rx="1.5" opacity="0.7"/>
        <path d="M30 55h16" stroke-dasharray="2 2"/>
        <polygon points="38,73 45,80 38,87 31,80"/>
        <circle cx="38" cy="80" r="1.5" fill="currentColor"/>
        <path d="M62 20 a24 24 0 0 1 0 38" opacity="0.85"/>
        <path d="M75 13 a36 36 0 0 1 0 52" opacity="0.55"/>
        <path d="M88 6 a48 48 0 0 1 0 66" opacity="0.35"/>
        <path d="M101 0 a60 60 0 0 1 0 78" stroke-dasharray="3 3" opacity="0.25"/>
        <rect x="142" y="24" width="62" height="72" rx="3"/>
        <line x1="142" y1="38" x2="204" y2="38" opacity="0.45"/>
        <circle cx="173" cy="62" r="14" stroke-dasharray="3 2" opacity="0.65"/>
        <circle cx="173" cy="62" r="4" fill="currentColor"/>
        <path d="M173 44v6M173 74v6M155 62h6M185 62h6"/>
        <path d="M152 86h42" opacity="0.5"/>
      </svg>`;
    }

    // 04 / BondPay — Milestone-based escrow vault flow (Buyer -> Vault -> Seller)
    if (s.includes('bondpay') || t.includes('bondpay')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="14" y="38" width="44" height="44" rx="4"/>
        <path d="M24 54h24M24 64h16" opacity="0.65"/>
        <circle cx="36" cy="46" r="2.5" fill="currentColor" opacity="0.7"/>
        <path d="M58 60h22" stroke-dasharray="3 2"/>
        <path d="M75 55l5 5-5 5"/>
        <rect x="82" y="22" width="56" height="76" rx="4"/>
        <path d="M110 34l16 7v14c0 11-7 19-16 23-9-4-16-12-16-23V41l16-7z"/>
        <path d="M104 56l4 4 9-9" stroke-width="1.5"/>
        <circle cx="96" cy="88" r="2.5" fill="currentColor"/>
        <circle cx="110" cy="88" r="2.5" fill="currentColor"/>
        <circle cx="124" cy="88" r="2.5"/>
        <path d="M138 60h24" stroke-dasharray="3 2"/>
        <path d="M157 55l5 5-5 5"/>
        <rect x="162" y="38" width="44" height="44" rx="4"/>
        <path d="M172 54h24M172 64h16" opacity="0.65"/>
        <path d="M180 73l3 3 6-6" opacity="0.8"/>
      </svg>`;
    }

    // 05 / Himalix Labs — Storefront grid + 3D print studio + PCB electronics
    if (s.includes('himalix-lab') || t.includes('labs')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="16" y="12" width="188" height="96" rx="4" opacity="0.55"/>
        <line x1="16" y1="28" x2="204" y2="28" opacity="0.45"/>
        <circle cx="25" cy="20" r="2" fill="currentColor" opacity="0.6"/>
        <circle cx="33" cy="20" r="2" fill="currentColor" opacity="0.35"/>
        <rect x="140" y="16" width="54" height="8" rx="1.5" opacity="0.4"/>
        <rect x="24" y="36" width="52" height="62" rx="2.5"/>
        <polygon points="50,46 64,54 64,70 50,78 36,70 36,54" opacity="0.85"/>
        <path d="M50 46v16m0 16V62m14-8L50 62 36 54" opacity="0.6"/>
        <path d="M32 88h36" opacity="0.5"/>
        <rect x="84" y="36" width="52" height="62" rx="2.5"/>
        <rect x="98" y="48" width="24" height="24" rx="2"/>
        <path d="M104 42v6M116 42v6M104 72v6M116 72v6M92 54h6M92 66h6M122 54h6M122 66h6"/>
        <path d="M92 88h36" opacity="0.5"/>
        <rect x="144" y="36" width="52" height="28" rx="2.5" opacity="0.7"/>
        <path d="M152 46h28M152 55h18" opacity="0.5"/>
        <rect x="144" y="70" width="52" height="28" rx="2.5" opacity="0.7"/>
        <path d="M152 80h24M152 89h34" opacity="0.5"/>
      </svg>`;
    }

    // 06 / ZenChat — 1-hop offline BLE peer-to-peer phones
    if (s.includes('zenchat') || t.includes('zenchat')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="22" y="18" width="46" height="84" rx="6"/>
        <line x1="39" y1="24" x2="51" y2="24" opacity="0.5"/>
        <rect x="28" y="34" width="28" height="12" rx="2" opacity="0.7"/>
        <rect x="34" y="52" width="28" height="12" rx="2"/>
        <rect x="28" y="70" width="22" height="10" rx="2" opacity="0.5"/>
        <circle cx="45" cy="94" r="2" fill="currentColor" opacity="0.5"/>
        <rect x="152" y="18" width="46" height="84" rx="6"/>
        <line x1="169" y1="24" x2="181" y2="24" opacity="0.5"/>
        <rect x="158" y="34" width="28" height="12" rx="2"/>
        <rect x="164" y="52" width="28" height="12" rx="2" opacity="0.7"/>
        <rect x="158" y="70" width="24" height="10" rx="2" opacity="0.5"/>
        <circle cx="175" cy="94" r="2" fill="currentColor" opacity="0.5"/>
        <circle cx="110" cy="60" r="22" stroke-dasharray="3 3" opacity="0.35"/>
        <path d="M110 42v36l9-9-18-18 18-0-18 18 9 9" opacity="0.9"/>
        <path d="M74 44h16M86 40l4 4-4 4M146 76h-16M134 72l-4 4 4 4" opacity="0.7"/>
      </svg>`;
    }

    // 07 / Edu Track Pro — RFID card tap + gate reader + attendance roster
    if (s === 'ss' || t.includes('edu track')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="16" y="36" width="44" height="54" rx="4"/>
        <rect x="23" y="45" width="12" height="9" rx="1.5"/>
        <path d="M23 64h28M23 73h20" opacity="0.55"/>
        <path d="M66 50 a14 14 0 0 1 0 20" opacity="0.75"/>
        <path d="M73 44 a22 22 0 0 1 0 32" opacity="0.45"/>
        <rect x="86" y="22" width="24" height="76" rx="3"/>
        <circle cx="98" cy="36" r="4"/>
        <circle cx="98" cy="36" r="1.5" fill="currentColor"/>
        <rect x="92" y="50" width="12" height="24" rx="1.5" opacity="0.5"/>
        <path d="M110 60h18" stroke-dasharray="2.5 2"/>
        <rect x="128" y="22" width="76" height="76" rx="3"/>
        <line x1="128" y1="36" x2="204" y2="36" opacity="0.45"/>
        <path d="M138 48l3 3 5-5M152 49h42" opacity="0.85"/>
        <path d="M138 64l3 3 5-5M152 65h36" opacity="0.7"/>
        <path d="M138 80l3 3 5-5M152 81h40" opacity="0.55"/>
      </svg>`;
    }

    // 08 / Kushma Art Project — Gallery frame, suspension bridge motif & EN/NE toggle
    if (s.includes('kushma') || t.includes('kushma')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <line x1="48" y1="10" x2="172" y2="10" opacity="0.4"/>
        <path d="M74 10l-18 14M146 10l18 14" stroke-dasharray="2 2" opacity="0.35"/>
        <rect x="38" y="22" width="144" height="82" rx="2"/>
        <rect x="48" y="31" width="124" height="64" rx="1" opacity="0.65"/>
        <path d="M48 76 L72 52 L92 68 L120 46 L146 70 L172 56" opacity="0.55"/>
        <path d="M56 76 Q110 90 164 76" stroke-width="1.5"/>
        <path d="M76 76v6M94 80v5M110 82v6M126 80v5M144 76v6" opacity="0.5"/>
        <circle cx="152" cy="44" r="5" opacity="0.75"/>
        <rect x="148" y="96" width="24" height="8" rx="1" opacity="0.5"/>
      </svg>`;
    }

    // 09 / Web File Manager — Directory tree + file explorer code/archive pane
    if (s.includes('filemanager') || t.includes('file manager')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="16" y="14" width="188" height="92" rx="4" opacity="0.6"/>
        <line x1="16" y1="30" x2="204" y2="30" opacity="0.45"/>
        <line x1="88" y1="30" x2="88" y2="106" opacity="0.45"/>
        <path d="M26 42h12v8H26zM44 46h28" opacity="0.8"/>
        <path d="M32 50v42M32 60h10M32 74h10M32 88h10" opacity="0.5"/>
        <rect x="44" y="56" width="32" height="8" rx="1" opacity="0.7"/>
        <rect x="44" y="70" width="28" height="8" rx="1"/>
        <rect x="44" y="84" width="34" height="8" rx="1" opacity="0.5"/>
        <path d="M100 44h36M100 56h74M100 68h58M100 80h82M100 92h46" stroke-dasharray="4 3" opacity="0.7"/>
        <rect x="168" y="38" width="24" height="20" rx="2" opacity="0.75"/>
        <path d="M180 38v20M176 43h8M176 48h8M176 53h8" opacity="0.6"/>
      </svg>`;
    }

    // 10 / InstaDM — Automated DM outreach queue & CDP dispatch pipeline
    if (s.includes('insta') || t.includes('instadm')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="16" y="22" width="48" height="22" rx="3" opacity="0.5"/>
        <circle cx="26" cy="33" r="4" opacity="0.7"/>
        <path d="M34 31h22M34 36h14" opacity="0.5"/>
        <rect x="16" y="49" width="48" height="22" rx="3"/>
        <circle cx="26" cy="60" r="4"/>
        <path d="M34 58h22M34 63h16" opacity="0.7"/>
        <rect x="16" y="76" width="48" height="22" rx="3" opacity="0.5"/>
        <circle cx="26" cy="87" r="4" opacity="0.7"/>
        <path d="M34 85h22M34 90h12" opacity="0.5"/>
        <path d="M64 60h26" stroke-dasharray="3 2"/>
        <path d="M85 55l5 5-5 5"/>
        <polygon points="110,38 128,49 128,71 110,82 92,71 92,49"/>
        <circle cx="110" cy="60" r="5"/>
        <path d="M128 60h26" stroke-dasharray="3 2"/>
        <path d="M149 55l5 5-5 5"/>
        <rect x="156" y="28" width="48" height="64" rx="4"/>
        <path d="M164 44h32M164 56h24M164 68h30" opacity="0.65"/>
        <path d="M182 80l4 4 8-8" stroke-width="1.5"/>
      </svg>`;
    }

    // 11 / Prince Neupane Portfolio — Neo-brutalist artist stage & audio waveform
    if (s.includes('prince') || t.includes('prince')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="24" y="24" width="176" height="76" opacity="0.3"/>
        <rect x="18" y="18" width="176" height="76" fill="none"/>
        <line x1="18" y1="34" x2="194" y2="34" opacity="0.45"/>
        <circle cx="30" cy="26" r="2.5" fill="currentColor"/>
        <path d="M40 26h44" opacity="0.6"/>
        <line x1="32" y1="54" x2="32" y2="62"/>
        <line x1="40" y1="48" x2="40" y2="68"/>
        <line x1="48" y1="42" x2="48" y2="74"/>
        <line x1="56" y1="50" x2="56" y2="66"/>
        <line x1="64" y1="40" x2="64" y2="76"/>
        <line x1="72" y1="46" x2="72" y2="70"/>
        <line x1="80" y1="38" x2="80" y2="78" stroke-width="1.8"/>
        <line x1="88" y1="44" x2="88" y2="72"/>
        <line x1="96" y1="52" x2="96" y2="64"/>
        <line x1="104" y1="42" x2="104" y2="74"/>
        <line x1="112" y1="48" x2="112" y2="68"/>
        <line x1="120" y1="54" x2="120" y2="62"/>
        <circle cx="160" cy="58" r="16"/>
        <circle cx="160" cy="58" r="9" opacity="0.45"/>
        <circle cx="160" cy="58" r="2.5" fill="currentColor"/>
        <line x1="30" y1="85" x2="182" y2="85" opacity="0.35"/>
        <line x1="30" y1="85" x2="98" y2="85" stroke-width="2"/>
        <circle cx="98" cy="85" r="3" fill="currentColor"/>
      </svg>`;
    }

    // 12 / DevTools Pro — MV3 Burp-style HTTP request interceptor
    if (s.includes('devtools') || t.includes('devtools')) {
      return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="14" y="14" width="192" height="92" rx="4" opacity="0.5"/>
        <line x1="14" y1="30" x2="206" y2="30" opacity="0.45"/>
        <rect x="24" y="42" width="38" height="26" rx="2"/>
        <path d="M31 52h24M31 59h16" opacity="0.7"/>
        <path d="M62 55h28" stroke-dasharray="3 2"/>
        <path d="M85 50l5 5-5 5"/>
        <polygon points="102,38 118,38 128,48 128,62 118,72 102,72 92,62 92,48"/>
        <line x1="106" y1="49" x2="106" y2="61" stroke-width="1.7"/>
        <line x1="114" y1="49" x2="114" y2="61" stroke-width="1.7"/>
        <path d="M128 55h28" stroke-dasharray="3 2"/>
        <path d="M151 50l5 5-5 5"/>
        <rect x="158" y="42" width="38" height="26" rx="2"/>
        <path d="M165 52h24M165 59h18" opacity="0.7"/>
        <line x1="24" y1="82" x2="196" y2="82" opacity="0.3"/>
        <path d="M26 92h48M84 92h64M158 92h34" stroke-dasharray="4 3" opacity="0.7"/>
      </svg>`;
    }

    // Generic architectural fallback
    return `<svg viewBox="0 0 220 120" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="24" y="20" width="172" height="80" rx="4" opacity="0.4"/><line x1="24" y1="38" x2="196" y2="38" opacity="0.4"/><rect x="36" y="48" width="60" height="38" rx="2" opacity="0.7"/><path d="M108 52h74M108 64h54M108 76h64" opacity="0.5"/></svg>`;
  };

  const updateStatus = () => {
    if (!spotlightStatus) return;
    const total = featured.length;
    const count = unlocked.size;
    spotlightStatus.textContent = `UNLOCKED ${count}/${total}`;
    spotlightStatus.classList.toggle('is-complete', total > 0 && count === total);
  };

  const unlockProject = (idx) => {
    if (idx < 0 || idx >= featured.length) return;
    if (!unlocked.has(idx)) {
      unlocked.add(idx);
      const btn = pedestalsEl.querySelector(`.zk-pedestal[data-idx="${idx}"]`);
      if (btn) {
        btn.classList.add('is-unlocked');
        const check = btn.querySelector('.zk-pedestal__check');
        if (check) check.style.display = 'inline-flex';
      }
      updateStatus();
    }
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
        spotlightLink.setAttribute('aria-hidden', 'false');
      } else {
        spotlightLink.style.display = 'none';
        spotlightLink.setAttribute('aria-hidden', 'true');
      }
    }

    pedestalsEl.querySelectorAll('.zk-pedestal').forEach((btn, i) => {
      const active = i === idx;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  };

  const openArchiveModal = (trigger) => {
    if (!modal) return;
    lastFocus = trigger || document.activeElement;
    if (modalTitle) modalTitle.textContent = `Vault Archive (${seeMore.length})`;
    if (modalBody) {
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
    }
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
    pedestalsEl.innerHTML = featured.map((p, i) => {
      const isUnlocked = unlocked.has(i);
      return `
        <button type="button" class="zk-pedestal${i === 0 ? ' is-active' : ''}${isUnlocked ? ' is-unlocked' : ''}" data-idx="${i}" aria-pressed="${i === 0 ? 'true' : 'false'}">
          <div class="zk-pedestal__top">
            <span class="zk-pedestal__num">${String(i + 1).padStart(2, '0')}</span>
            <span class="zk-pedestal__tag">${esc((p.tag || '').split('·')[0].trim())}</span>
            <span class="zk-pedestal__check" aria-hidden="true" style="display:${isUnlocked ? 'inline-flex' : 'none'};align-items:center;justify-content:center;font-family:var(--font-mono);font-size:11px;line-height:1;color:var(--ink);flex-shrink:0;">✓</span>
          </div>
          <span class="zk-pedestal__name">${esc(p.title)}</span>
          <span class="zk-pedestal__tech">${esc((p.tech_stack || []).slice(0, 2).join(' · '))}</span>
        </button>
      `;
    }).join('');

    pedestalsEl.querySelectorAll('.zk-pedestal').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        setSpotlight(idx);
        unlockProject(idx);
      });
    });

    if (featured.length > 0) {
      setSpotlight(0);
      unlockProject(0);
    } else {
      updateStatus();
    }

    if (moreBtn) {
      moreBtn.textContent = `Vault Archive (${seeMore.length}) →`;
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
      if (!Number.isNaN(idx)) {
        if (idx !== activeIdx) setSpotlight(idx);
        unlockProject(idx);
      }
    }
  });

  // Contact quick-copy buttons (with sync execCommand fallback for file:// or non-HTTPS)
  const fallbackCopy = (val) => {
    try {
      const ta = document.createElement('textarea');
      ta.value = val;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  };

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.copy;
      if (!val) return;
      const orig = btn.dataset.copyLabel || (btn.dataset.copyLabel = btn.textContent);
      const showCopied = () => {
        btn.textContent = 'Copied!';
        btn.classList.add('is-copied');
        clearTimeout(btn._copyTimer);
        btn._copyTimer = setTimeout(() => {
          btn.textContent = orig;
          btn.classList.remove('is-copied');
        }, 1600);
      };

      if (window.isSecureContext && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(val).then(showCopied, () => {
          if (fallbackCopy(val)) showCopied();
        });
      } else if (fallbackCopy(val)) {
        showCopied();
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
