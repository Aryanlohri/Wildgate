<div align="center">

# Wildgate

*Orbital engineering intelligence — eleven precision instruments around one living moon.*

[![CI](https://github.com/Aryanlohri/Wildgate/actions/workflows/ci.yml/badge.svg)](https://github.com/Aryanlohri/Wildgate/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-070606?style=flat&labelColor=151518&color=f1e1ca)
![TypeScript](https://img.shields.io/badge/TypeScript-5-070606?style=flat&labelColor=151518&color=f1e1ca)
![Tests](https://img.shields.io/badge/tests-node%3Atest-070606?style=flat&labelColor=151518&color=c2d4c4)

**Inspect any GitHub user, repository, organization, pull request, live URL, raw `git diff`, or crash log from a single observatory.**

[Getting Started](#getting-started) &nbsp;&middot;&nbsp;
[Screenshots](#screenshots) &nbsp;&middot;&nbsp;
[Modules](#the-11-modules--organization-matrix) &nbsp;&middot;&nbsp;
[Endpoints](#api-endpoints) &nbsp;&middot;&nbsp;
[Security & Privacy](#security--privacy) &nbsp;&middot;&nbsp;
[Deploy](#deployment)

</div>

---

## Screenshots

| **Horizon** — Obsidian & warm champagne corona | **Paper** — Cotton-rag linen & graphite ink |
| :---: | :---: |
| ![Wildgate Horizon Hero](docs/screenshots/hero-horizon.png) | ![Wildgate Paper Hero](docs/screenshots/hero-paper.png) |

| **Command Center** (`/dashboard`) | **Repository Dossier** (`/repo/oven-sh/bun`) |
| :---: | :---: |
| ![Wildgate Dashboard](docs/screenshots/dashboard.png) | ![Wildgate Repo Dossier](docs/screenshots/repo-dossier.png) |

| **Orbit War** (`/war`) | **PR Crime Scene** (`/crime-scene`) |
| :---: | :---: |
| ![Wildgate Orbit War](docs/screenshots/orbit-war.png) | ![Wildgate PR Crime Scene](docs/screenshots/crime-scene.png) |

---

## Why Wildgate

Most developer diagnostics look like 2012 spreadsheets, bury insights behind logins, or echo pasted secrets to third-party servers. **Wildgate** pairs calm, editorial craft with real engineering telemetry:

- **Two tactile themes** — **Horizon** (matte obsidian `#070606` with a whisper-warm champagne-ivory corona) and **Paper** (cotton-rag gallery linen `#f5f3ee` with graphite ink), toggled with a circular **View Transition eclipse** radiating from your click.
- **Procedural `<canvas>` moon** — Zero external 3D models or textures. Fibonacci-lattice stippled sphere with craters, cursor-tracked lighting, drag inertia, orbital hover tooltips, and intro assembly.
- **Executive by default, personality on demand** — Every module supports a global **Executive / Dry Wit** voice toggle synced to `localStorage` and shareable `?tone=` URLs.
- **Privacy-first architecture** — Raw `git diff`s and crash logs are parsed **100% client-side** and never uploaded. Secrets are auto-redacted across UI views, Markdown exports, and SARIF reports.
- **Embeddable & shareable** — Dynamic `/api/og` social cards, live `README.md` SVG badges, full Markdown dossiers, printable PDF reports (`@media print`), CSV exports, SARIF 2.1.0 downloads, and GitHub Action YAML generation.

---

## The Flow

```text
Landing (/)  ──▶  GitHub OAuth / Explorer (/login)  ──▶  Command Center (/dashboard)
                                                              │
              ┌───────────────────────┬───────────────────────┴───────────────────────┐
              ▼                       ▼                                               ▼
    GitHub Intelligence        Live Web Probes                             Local Code & Arena
    /night-watch/[user]        /dark-matter                                /blackbox
    /repo/[owner]/[repo]       /speed-duel                                 /crime-scene
    /org/[name] · /war                                                     /arena
```

Press **`⌘K` / `Ctrl+K`** anywhere to open the command palette, search recent investigations, switch voice mode, or auto-route pasted inputs (usernames, `owner/repo`, `a vs b`, URLs, PR links, raw diffs, and stack traces).

---

## The 11 Modules + Organization Matrix

### GitHub Intelligence Wing
| # | Module | Route | What it delivers |
| --- | --- | --- | --- |
| 01 | **Night Watch** | `/night-watch/[user]` | 24-hour lunar commit clock, dusk→midnight→dawn cadence heatmap, after-midnight %, chronotype, marginalia commit quotes, and SVG share card |
| 02 | **Blast Radius** | `/repo/[owner]/[repo]?tab=blast` | High-churn file hotspots, Landmine Index, co-change pairs (*"If you touch X, check Y"*), direct GitHub links, and hoverable moon markers |
| 03 | **Graveyard** | `/repo/[owner]/[repo]?tab=graveyard` | Pulse status (`Alive` / `Comatose` / `Zombie` / `Flatlined`), cause classification, literal latest commit message, and revival odds |
| 04 | **Orbit War** | `/war?a=…&b=…` | Head-to-head showdown between two GitHub users or two repos with twin orbital arcs and mirrored center-out tug-of-war bars |
| 05 | **Bus Factor** | `/repo/[owner]/[repo]?tab=bus` | Contributor ownership share, exact Bus Factor score, risk tier, and direct profile links |
| 06 | **Commit Patterns** *(Tarot)* | `/repo/[owner]/[repo]?tab=tarot` | Interactive 3-card flip spread anchored to verbatim commit messages from the repository |
| — | **Org Matrix** | `/org/[name]` | Sortable matrix across up to 30 public repos (`Stars` / `Issues` / `Stalest` / `A–Z`) with license/pulse counts and **CSV export** |

Every **Repository Dossier** (`/repo/[owner]/[repo]`) also includes:
- Unified **`S–F` Readiness Grade** with an expandable transparent formula breakdown (`Freshness 35%`, `Bus Factor 30%`, `Churn 20%`, `Issue Hygiene 15%`)
- Explicit sample-window disclosure (`SAMPLE: X COMMITS · Y DIFFS`)
- **Repository Hygiene & Manifest** check (`README`, `LICENSE`, GitHub Actions CI, `package.json` deps) + live **OSV.dev CVE advisory check**
- Local **drift deltas** comparing today's scan against your previous inspection
- One-click **README Badge**, **Export Dossier (`.md`)**, **Print PDF**, and **SVG Card**

### Live Web Probe Wing
| # | Module | Route | What it delivers |
| --- | --- | --- | --- |
| 07 | **Dark Matter** | `/dark-matter` | SSRF-guarded timing probe (TTFB / download split bar, payload size, encoding, caching, security headers, `S–F` grade), **3-run median** mode, and copyable fixes for **Next.js, Vercel, Nginx, and Cloudflare** |
| 08 | **Speed Duel** | `/speed-duel` | Side-by-side live satellite timing race between two public URLs |

### Code & Diff Wing *(100% Client-Side)*
| # | Module | Route | What it delivers |
| --- | --- | --- | --- |
| 09 | **Blackbox** | `/blackbox` | Paste any Node, browser, Python, Go, or Rust stack trace to build a vertical flight-recorder timeline, suspect blame frames, checklist, and copyable postmortem Markdown |
| 10 | **PR Crime Scene** | `/crime-scene` | Scans raw `git diff`s locally (or fetches public GitHub PR diffs) for secrets, `eval()`, XSS sinks, empty `catch {}`, `any`/`@ts-ignore`, `console.log`, and `TODO` spikes — with **secret auto-redaction**, **lockfile/minified skipping**, **per-rule toggles (`WG001–WG008`)**, **SARIF 2.1.0 download**, and **GitHub Action YAML export** |

### Arena Wing
| # | Module | Route | What it delivers |
| --- | --- | --- | --- |
| 11 | **Zero-Day Orbit** | `/arena` | 10 curated real-world production incidents (React, Async, Security, Performance) inside an IDE-framed editor against a 60-second satellite orbit, optional sonar cues, and rank certificate |

---

## Getting Started

Requires **Node.js 20.9+** (Node 22+ recommended for native TypeScript stripping in `npm test`).

```bash
git clone https://github.com/Aryanlohri/Wildgate.git
cd Wildgate
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Everything works immediately in **Explorer Mode** without configuring any secrets.

### Environment Variables (`.env.local`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `GITHUB_TOKEN` | Optional | Raises GitHub REST rate limit from `60/hr` to `5,000/hr` |
| `GITHUB_CLIENT_ID` | Optional | Enables live **Continue with GitHub** OAuth on `/login` |
| `GITHUB_CLIENT_SECRET` | Optional | Paired OAuth app secret (callback: `/api/auth/callback`) |
| `AUTH_SECRET` | Optional* | Long random string used to HMAC-sign `HttpOnly` session cookies (*recommended in production*) |
| `NEXT_PUBLIC_SITE_URL` | Optional | Canonical origin for `metadataBase` and `/api/og` social previews |

---

## Scripts

```bash
npm run dev      # Start Next.js 16 dev server (Turbopack)
npm test         # Run node:test unit suite (router, diffScan, logParse, rateLimit)
npx tsc --noEmit # Type-check the codebase
npm run build    # Production build + full TypeScript check
```

---

## API Endpoints

| Endpoint | Description |
| --- | --- |
| `GET /api/github/user/[username]` | Cached Night Watch profile & commit clock |
| `GET /api/github/repo/[owner]/[repo]` | Cached Repository Dossier, readiness score, hygiene & OSV.dev advisories |
| `GET /api/github/pr?pr=owner/repo#num` | Fetches public GitHub PR diff for PR Crime Scene |
| `GET /api/probe?url=https://…` | SSRF-guarded latency, payload & security-header probe |
| `GET /api/og?title=…&stat=…&theme=…` | Dynamic `1200×630` SVG Open Graph preview card |
| `GET /api/badge/[owner]/[repo]?metric=grade\|bus\|pulse&theme=horizon\|paper` | Live embeddable `README.md` SVG badge |
| `GET /api/auth/github` · `/callback` · `/logout` | CSRF-protected GitHub OAuth flow |

---

## Security & Privacy

See the live [`/privacy`](http://localhost:3000/privacy) page for full methodology:

- **Client-only parsing:** Pasted diffs and crash logs never leave the browser.
- **Secret redaction:** Matched credentials (`sk-…`, `AKIA…`, `ghp_…`, `AIza…`) are automatically masked in evidence cards, Markdown exports, and SARIF output.
- **SSRF protection:** `/api/probe` resolves DNS and blocks loopback, RFC1918 private networks, link-local / cloud metadata IPs, and non-HTTP(S) protocols; reads cap at 512 KB with an 8 s timeout.
- **Rate limiting:** Sliding-window per-IP limiter (`429` + `Retry-After`) protects `/api/probe` and `/api/github/*`.
- **Self-hardened headers:** `next.config.ts` ships strict `HSTS`, `CSP`, `X-Content-Type-Options`, `X-Frame-Options`, and `Referrer-Policy` headers.
- **Minimal OAuth scope:** Requests `read:user` only, stored in an HMAC-signed `HttpOnly`, `SameSite=Lax` cookie expiring in 7 days.

---

## Deployment

Wildgate builds cleanly with zero database dependency and deploys in one click to **Vercel**:

1. Import `https://github.com/Aryanlohri/Wildgate`.
2. Add optional `GITHUB_TOKEN`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `AUTH_SECRET`, and `NEXT_PUBLIC_SITE_URL` environment variables.
3. Set your GitHub OAuth App callback URL to `https://<your-domain>/api/auth/callback`.

> **Note:** API caching and per-IP rate limiting currently use in-memory maps (ideal for single-instance/local or light serverless use). For heavy multi-region traffic, swap `lib/rateLimit.ts` and the cache in `lib/github.ts` for Upstash Redis.

---

## Project Structure

```text
app/
  page.tsx                  # Flagship landing page with orbital reveal
  login/                    # Split GitHub OAuth / Explorer sign-in
  dashboard/                # Unified command center, watchlist & Slack digest
  night-watch/[user]/       # 01 Night Watch chronotype & commit clock
  repo/[owner]/[repo]/      # 02 Blast Radius, 03 Graveyard, 05 Bus Factor, 06 Patterns
  org/[name]/               # Multi-repo Organization Health Matrix + CSV export
  war/                      # 04 Orbit War head-to-head showdown
  dark-matter/              # 07 SSRF-safe web probe & header fix snippets
  speed-duel/               # 08 Live URL vs URL satellite race
  blackbox/                 # 09 Local crash log postmortem generator
  crime-scene/              # 10 Local diff / PR scanner, SARIF & Action YAML
  arena/                    # 11 Zero-Day Orbit bug hunt game
  privacy/                  # Privacy & scoring methodology
  api/                      # Auth, GitHub proxy, SSRF probe, /api/og, /api/badge
components/                 # Moon, LandingReveal, SiteHeader, ToneContext, module views
lib/                        # router, github, diffScan, logParse, rateLimit, auth, history, sound
tests/                      # Zero-dependency node:test suite
```
