# Wildgate / Wildlife

Masked session replays, multi-behavior frustration detection, and dry sarcastic narration — anchored by an interactive procedural phosphor moon.

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open `http://localhost:3000/demo.html`, agree to recording, type in the masked field, rage-click **Sign up**, click **Stop & open replay**, and watch the narrator judge your choices.

## What's included

- **Interactive Phosphor Moon** (`components/Moon.tsx`) — Procedural Fibonacci-lattice stippled `<canvas>` sphere with sculpted craters, lunar maria shading, tilted front/back orbital ring with satellite wake, concave bottom horizon mask, masked twinkling stars, drag-to-rotate inertia, and double-click Easter egg whispers. Zero external 3D assets or extra dependencies.
- **Multi-Behavior Frustration Engine** (`lib/moments.ts`) — Detects:
  - `rage_click` (3+ rapid clicks in a tight spot, coalesced bursts)
  - `thrash` (rapid wide clicking across the viewport)
  - `scroll_frenzy` (rapid vertical direction reversals)
  - `idle_stare` (awkward 5s+ silences)
  Computes a real `0–100` frustration score and verdict for every session.
- **Sightings Observatory** (`app/page.tsx`, `components/SightingsBoard.tsx`) — Live metrics strip, search (`/` shortcut), `All / Spicy / Calm` filter tabs, sort (`Newest`, `Most unhinged`, `Longest`), inline two-click delete, and a ready-to-paste **Install snippet** modal.
- **Replay Studio** (`app/sessions/[id]/Player.tsx`) — Compact full-sphere moon reacting to live drama, three toggleable narrator personas (**Attenborough**, **Deadpan Dev**, **Therapist**), speech synthesis with animated voice wave, optional auto-narrate, clickable moment timeline pins, keyboard shortcuts (`Space`, `N`, `M`), Markdown PR report copy, and JSON telemetry export.
- **Recorder & API** (`public/recorder.js`, `app/api/ingest/route.ts`, `app/api/sessions/[id]/route.ts`) — Consent-gated `rrweb` recording with `maskAllInputs: true` and `[data-private]` redaction, CORS preflight support (`ALLOWED_ORIGINS`), session summary `GET`, and `DELETE`.
- **Moon 404 Lockup** (`app/not-found.tsx`) & custom SVG moon favicon (`app/icon.svg`).

## Keyboard shortcuts

| Page | Key | Action |
| --- | --- | --- |
| Home | `/` | Focus sightings search |
| Home | `Esc` | Clear search / close modal |
| Replay | `Space` | Play / pause |
| Replay | `N` | Jump to next detected moment |
| Replay | `M` | Read current narration aloud |

## Snippet installation

```html
<script src="https://your-wildlife-host/rrweb.js"></script>
<script src="https://your-wildlife-host/recorder.js" data-sha="your-commit-sha"></script>
<script>
  Wildlife.start();
</script>
```

For cross-origin recording, set `ALLOWED_ORIGINS=https://yoursite.com`.

## Notes before production deployment

Storage currently uses local files in `.data/` (swap `lib/store.ts` for Postgres + object storage on serverless hosts), and there is no authentication or rate limiting yet.
