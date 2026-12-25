'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { detectIntent } from '@/lib/router';
import { Moon, MoonStars } from './Moon';

const POKE_LINES = [
  'Stop poking the moon. Paste a repo instead.',
  'Easy. That sphere tracks 11 tools, not your anger.',
  'If you double-click a celestial body, your PR gets 3 more comments.',
  'Rotation unlocked. Bugs remain strictly your problem.',
];

const QUICK_PICKS = [
  { label: 'torvalds', value: 'torvalds' },
  { label: 'vercel/next.js', value: 'vercel/next.js' },
  { label: 'bun vs deno', value: 'oven-sh/bun vs denoland/deno' },
  { label: 'https://github.com', value: 'https://github.com' },
  { label: 'Play Zero-Day Orbit', value: 'arena' },
];

export function UniversalHero() {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [whisper, setWhisper] = useState<string | null>(null);
  const [surge, setSurge] = useState(false);
  const [pokes, setPokes] = useState(0);

  const intent = useMemo(() => detectIntent(value), [value]);

  const submit = (raw?: string) => {
    const targetText = (raw ?? value).trim();
    const detected = detectIntent(targetText);
    if (!detected) return;
    if (detected.storageKey) {
      try {
        sessionStorage.setItem(detected.storageKey, targetText);
      } catch {
        // Ignore storage failure
      }
    }
    router.push(detected.href);
  };

  const handlePoke = () => {
    const msg = POKE_LINES[pokes % POKE_LINES.length];
    setPokes((p) => p + 1);
    setWhisper(msg);
    setSurge(true);
    window.setTimeout(() => setSurge(false), 1100);
    window.setTimeout(() => setWhisper((prev) => (prev === msg ? null : prev)), 3200);
  };

  return (
    <header className="wl-hero">
      {whisper && (
        <div className="wl-whisper" role="status" aria-live="polite">
          {whisper}
        </div>
      )}

      <div className="wl-moon-stage">
        <MoonStars />
        <div className="wl-moon-halo">
          <Moon variant="hero" alert={surge} onPoke={handlePoke} />
        </div>
      </div>

      <div className="wl-hero__copy">
        <h1 className="wl-hero__title">Wildgate</h1>
        <p className="wl-hero__eyebrow">Orbital Code Forensics</p>
        <p className="wl-hero__desc">
          One moon. Eleven ruthless lenses into how software sleeps, fights, bloats, breaks, and
          dies. Paste anything developer-related below.
        </p>

        <form
          className="wg-omni"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="wg-omni__box">
            <input
              type="text"
              className="wg-omni__input"
              placeholder="Paste username, owner/repo, a vs b, URL, PR link, git diff, or stack trace..."
              value={value}
              onChange={(e) => setValue(e.target.value)}
              aria-label="Universal Wildgate forensics input"
            />
            <button
              type="submit"
              className="wg-btn wg-btn--primary"
              disabled={!intent}
            >
              {intent ? `Open ${intent.label}` : 'Launch'}
            </button>
          </div>

          <div className="wg-omni__detect" aria-live="polite">
            {intent ? (
              <>
                <span className="wg-badge wg-badge--phosphor">{intent.wing}</span>
                <span>{intent.hint}</span>
              </>
            ) : (
              <span>Auto-detects intent locally · Press ⌘K anywhere to jump</span>
            )}
          </div>

          <div className="wg-omni__chips">
            {QUICK_PICKS.map((pick) => (
              <button
                key={pick.label}
                type="button"
                className="wg-chip"
                onClick={() => submit(pick.value)}
              >
                {pick.label}
              </button>
            ))}
          </div>
        </form>
      </div>
    </header>
  );
}
