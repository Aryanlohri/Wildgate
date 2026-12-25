# Wildgate

> **One moon. Eleven lenses into how software sleeps, fights, bloats, breaks, and dies.**

**Wildgate** is an obsidian + phosphor-blue orbital developer forensics suite anchored by a procedural `<canvas>` moon (zero external 3D assets or textures). Paste any GitHub username, `owner/repo`, `a vs b` comparison, live URL, PR link, raw `git diff`, or stack trace into the universal command bar and Wildgate routes you straight to the right forensic lens.

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## All 11 Modules

### GitHub Intelligence Wing
1. **Night Watch** (`/night-watch/[user]`) — 24-hour lunar commit clock, after-midnight %, chronotype archetype, roast, and downloadable SVG share card.
2. **Blast Radius** (`/repo/[owner]/[repo]?tab=blast`) — File churn hotspots, Landmine Index, and co-change pairs (*"If you touch X, check Y"*).
3. **Graveyard** (`/repo/[owner]/[repo]?tab=graveyard`) — Forensic death certificate, status (`Alive` / `Comatose` / `Zombie` / `Flatlined`), literal last words, and revival odds.
4. **Orbit War** (`/war?a=...&b=...`) — Head-to-head showdown between two GitHub users or two repos with twin competing orbital arcs.
5. **Bus Factor** (`/repo/[owner]/[repo]?tab=bus`) — Contributor ownership gravity wells, exact Bus Factor score, and copyable README warning badge.
6. **Commit Tarot** (`/repo/[owner]/[repo]?tab=tarot`) — Interactive 3-card phosphor flip Tarot spread backed by real verbatim commit messages.

### Live Web Probe Wing
7. **Dark Matter** (`/dark-matter`) — SSRF-guarded server-side timing probe (TTFB, payload size, encoding, caching, security headers, grade `S–F`).
8. **Speed Duel** (`/speed-duel`) — Side-by-side live satellite timing race between two URLs around the moon's orbit.

### Code & Diff Wing *(100% Client-Side)*
9. **Blackbox** (`/blackbox`) — Paste any crash log or stack trace for a local NASA-style incident timeline, suspect blame frames, and copyable postmortem Markdown. Never leaves your browser.
10. **PR Crime Scene** (`/crime-scene`) — Scans raw `git diff`s locally (or fetches public GitHub PR diffs) for hardcoded secrets, `eval()`, XSS sinks, empty `catch {}`, `any` spam, `console.log`, and `TODO` spikes.

### Arena Wing
11. **Zero-Day Orbit** (`/arena`) — Beat-the-clock production bug hunt with 10 curated real-world bugs (React, Async, Security, Performance) before the satellite completes a 60-second orbit.

## Shortcuts & Features
- **`⌘K` / `Ctrl+K`** — Global command palette to jump between modules or auto-route pasted inputs.
- **Interactive Moon** — Drag to rotate with inertia; double-click for dry whispers.
- **Optional `GITHUB_TOKEN`** — Works unauthenticated (60 req/hr, 10-minute in-memory cache). Add `GITHUB_TOKEN` in `.env.local` to raise the limit to 5,000 req/hr.

## Security & Privacy
- `/api/probe` blocks loopback, RFC1918 private networks, link-local / cloud metadata IPs, non-HTTP(S) schemes, caps reads at 512 KB, and times out after 8 s.
- Raw diffs and crash logs pasted into **PR Crime Scene** and **Blackbox** are parsed exclusively in the browser.
