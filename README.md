# Portfolio — Zenith Kandel (`zenithkandel.com.np`)

Static-first personal portfolio, projects archive, and print-ready curriculum vitae for **Zenith Kandel** (full-stack developer, security researcher, and hardware builder in Kathmandu, Nepal), paired with a lightweight PHP/JSON admin CMS and static rebuild pipeline.

Built with vanilla HTML5, CSS3, and ES6+ JavaScript — no npm, bundler, or frontend framework.

---

## Project Structure

```
portfolio-nneeww/
├── index.html                        # Portfolio home (pre-rendered semantic HTML + Schema.org @graph)
├── index.md                          # Clean Markdown twin of / (served via Accept: text/markdown)
├── projects/
│   ├── index.html                    # Projects & Security Disclosures archive (filter + modal + WebMCP)
│   └── index.md                      # Markdown twin of /projects/
├── cv.html                           # Print-ready CV (lazy-loaded html2pdf export + dark theme toggle)
├── cv.md                             # Markdown twin of /cv.html
├── 404.html / 404.md / 404.php       # Custom 404 handler (negotiates HTML or Markdown)
├── llms.txt & llms-full.txt          # AI agent entry index and complete single-file context
├── resume.json                       # Standard JSON Resume (jsonresume.org)
├── openapi.json                      # OpenAPI 3.1 schema for public JSON endpoints
├── feed.xml                          # Atom 1.0 syndication feed
├── robots.txt                        # Crawler policy (search engines, AI search/fetch & training crawlers)
├── sitemap.xml                       # XML sitemap with image metadata
├── site.webmanifest                  # Web app manifest
├── favicon.ico                       # Multi-size favicon (16/32/48)
├── c8a4f2e91d7b40529e3a6f1b8c04d572.txt # IndexNow verification key
├── .htaccess                         # Canonical redirects, Markdown content negotiation, Link/Cache headers
├── .well-known/
│   ├── api-catalog                   # RFC 9727 linkset API catalog
│   └── security.txt                  # RFC 9116 vulnerability disclosure contact
├── data/
│   ├── data.json                     # Canonical portfolio, CV & projects JSON
│   └── backups/                      # Timestamped JSON backups on save (blocked publicly via .htaccess)
├── admin/
│   ├── .htaccess                     # Prevents search indexing & protects helper PHP files
│   ├── index.php                     # PIN login gate (rate-limited session auth)
│   ├── dashboard.php                 # Admin CMS UI
│   ├── api.php                       # JSON CRUD, uploads, backup/restore, static build & IndexNow hook
│   ├── build.php                     # PHP static generator (rebuilds HTML, JSON-LD, MD twins, llms-full, sitemap)
│   ├── auth.php                      # Session + CSRF helpers
│   └── config.php                    # Paths and configuration
└── assets/
    ├── css/
    │   ├── tokens.css                # Design tokens (light/dark surfaces, 4px spacing scale, typography)
    │   ├── nav.css                   # Fixed navigation bar & mobile drawer
    │   ├── hero.css                  # Hero layout, portrait frame, KTM clock
    │   ├── sections.css              # About, Work, Stack, Research, Contact, tables & cards
    │   ├── projects.css              # Archive toolbar, project grid, <details> specs, modal
    │   ├── footer.css                # Footer layout & brand scramble styles
    │   ├── animations.css            # Scroll reveal transitions & keyframes
    │   ├── life.css                  # Theme & subtle surface accents
    │   └── responsive.css            # Breakpoints, touch overrides & print rules
    ├── js/
    │   ├── main.js                   # Entry init
    │   ├── reveal.js                 # IntersectionObserver reveals, nav spy, accessible mobile drawer
    │   ├── interactions.js           # Pointer tilt on cards & stat counters
    │   ├── horizontal-scroll.js      # Desktop horizontal work shelf scroll
    │   ├── clock.js                  # Live Asia/Kathmandu clock
    │   ├── footer-life.js            # Once-per-session footer wordmark scramble
    │   ├── page-wipe.js              # View wipe transition between pages
    │   └── projects.js               # Archive search/filter, modal focus management & WebMCP tools
    ├── icons/                        # SVG & PNG app icons (48, 96, 180, 192, 512)
    ├── images/                       # Optimized WebP portraits, OG card, and project photos
    └── svg/                          # Crisp vector emblems & project diagrams
```

---

## Development & Static Rebuild Flow

- **Open locally:** Serve the repository root with any static server or PHP server (XAMPP, VS Code Live Server on port 5501, or `php -S localhost:8000`). No build tool or `npm install` is required.
- **Admin CMS & Auto-Build:** Logging into `/admin/` and saving `data/data.json` via `admin/api.php?action=save`:
  1. Writes a timestamped backup inside `data/backups/`.
  2. Executes `build_static_site()` (`admin/build.php`) to synchronize pre-rendered sections and Schema.org `@graph` JSON-LD in `index.html` and `projects/index.html`, refresh `index.md`, `projects/index.md`, and `llms-full.txt`, and update `<lastmod>` dates in `sitemap.xml`.
  3. Sends an IndexNow notification (`ping_indexnow()`) with a short timeout so offline local edits still save cleanly.
- **Manual CLI rebuild:** Run `php admin/build.php` from the repository root after editing `data/data.json` by hand.

---

## Discovery & Machine-Readable Endpoints

| Endpoint | Format | Purpose |
| --- | --- | --- |
| `/` · `/projects/` · `/cv.html` | HTML5 | Pre-rendered semantic pages with Schema.org JSON-LD `@graph` |
| `/index.md` · `/projects/index.md` · `/cv.md` | `text/markdown` | Clean Markdown twins (also served when `Accept: text/markdown` is sent) |
| `/llms.txt` · `/llms-full.txt` | `text/plain` | AI-agent discovery index and single-file portfolio briefing |
| `/resume.json` | `application/json` | JSON Resume schema representation |
| `/data/data.json` | `application/json` | Full structured portfolio, projects, and disclosure dataset |
| `/openapi.json` | `application/json` | OpenAPI 3.1 spec describing public endpoints |
| `/.well-known/api-catalog` | `application/linkset+json` | RFC 9727 machine-readable linkset catalog |
| `/.well-known/security.txt` | `text/plain` | RFC 9116 security disclosure contact policy |
| `/feed.xml` | `application/atom+xml` | Atom syndication feed for releases and security disclosures |
