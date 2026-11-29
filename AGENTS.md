# AGENTS.md — portfolio-nneeww

## What this is

Static portfolio (`index.html`), projects & security archive (`projects/index.html`), and curriculum vitae (`cv.html`) for **Zenith Kandel** (`https://zenithkandel.com.np/`), backed by `data/data.json` and an optional PHP Admin CMS (`/admin/`) that statically regenerates public artifacts on save.  
Vanilla HTML5, CSS3, and ES6+ JS. No npm, no bundler, no preprocessor.

## Open / develop

- Serve the project root over HTTP/PHP (XAMPP, VS Code Live Server on port 5501, or `php -S localhost:8000`).
- **Admin rebuild flow:** Saving via `/admin/` (`admin/api.php`) or running `php admin/build.php` regenerates pre-rendered HTML sections and Schema.org `@graph` JSON-LD inside `index.html` and `projects/index.html`, Markdown twins (`index.md`, `projects/index.md`), `llms-full.txt`, and `sitemap.xml` from `data/data.json`.
- **No JS build step.** Reload the browser after static CSS/JS edits.

## Public routes & AI discovery endpoints

| Route | Notes |
| --- | --- |
| `index.html` (`/`) | Main portfolio (`hero`, `about`, `work`, `stack`, `research`, `contact`), connected Schema.org `@graph`, `.md` twin `index.md` |
| `projects/index.html` (`/projects/`) | Pre-rendered 7-entry catalog with native `<details>` specs, search/category filter, accessible modal, W3C WebMCP `filter_projects` / `open_project`, `.md` twin `projects/index.md` |
| `cv.html` | Print-ready CV; lazy-loaded `html2pdf` PDF export on click, dark/light toggle, `.md` twin `cv.md` |
| `llms.txt` / `llms-full.txt` | AI-agent directory index and full single-file reference |
| `resume.json` / `openapi.json` / `feed.xml` | JSON Resume, OpenAPI 3.1 descriptor, Atom feed |
| `.well-known/security.txt` / `.well-known/api-catalog` | RFC 9116 contact & RFC 9727 linkset catalog |

## Key architecture

- **Pre-rendered static HTML (no sync XHR):** `index.html` and `projects/index.html` ship full semantic content in HTML so non-JS search engines and AI fetchers read everything directly. Interactive UI scripts enhance progressively.
- **Design tokens:** Defined in `assets/css/tokens.css` (`--paper`, `--obsidian`, `--sienna`, 4px spacing scale, `Rethink Sans` display + `IBM Plex Sans` body + `JetBrains Mono` mono). All tokens support `[data-theme="dark"]` where used (`cv.html`).
- **Reduced motion & touch devices:** All motion/transitions respect `prefers-reduced-motion: reduce`; touch devices use native scrolling and `:active` feedback without pointer-tilt hover dependency.
- **Apache content negotiation (`.htaccess`):** Serves `.md` twins when `Accept: text/markdown` is sent (with `Vary: Accept`), emits RFC 8288 `Link` and `Content-Signal` headers, blocks internal backups/admin helper scripts/repo docs (`README.md`, `AGENTS.md`), and limits production HTTPS redirects to `zenithkandel.com.np`.

## All JS files (8, all `defer`)

```
assets/js/
├── main.js               # minimal entry hook
├── reveal.js             # IntersectionObserver reveals + nav spy + accessible mobile drawer
├── horizontal-scroll.js  # scroll-driven horizontal track on desktop #work section
├── interactions.js       # feature card tilt & stat counters
├── clock.js              # live Asia/Kathmandu clock in hero (visibility-paused)
├── footer-life.js        # footer brand scramble (once per session)
├── page-wipe.js          # page transition wipe between routes
└── projects.js           # archive search/filter, accessible modal + WebMCP tool registration
```

## All CSS files (9)

```
assets/css/
├── tokens.css            # design tokens, reset, typography scale, focus/skip-link
├── nav.css               # fixed top bar + full-height mobile drawer
├── hero.css              # hero layout, portrait frame, live KTM time
├── sections.css          # about, work, work comparison table, stack, research, contact
├── projects.css          # projects archive toolbar, grid, native <details>, modal
├── footer.css            # site footer
├── animations.css        # reveal states + keyframes
├── life.css              # surface accents & theme polish
└── responsive.css        # responsive breakpoints, reduced motion & print overrides
```

## Conventions

- **JS:** Self-contained IIFEs (`(() => { 'use strict'; ... })()`). No ES modules or bundler. DOM helpers `$` / `$$`. Always preserve `aria-*` and keyboard focus handling on interactive controls and dialogs.
- **CSS:** Custom properties for spacing, color, typography, borders, and radii. BEM-like naming (`.block__elem--mod`). Native system cursor everywhere.
