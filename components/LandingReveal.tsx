'use client';

import { Moon } from './Moon';
import { useEffect, useState } from 'react';

const SEEN_KEY = 'wg:intro-seen-v2';
const MAX_WAIT = 3600;
const faces = [
  '400 1em var(--font-display)',
  'italic 400 1em var(--font-display)',
  '400 1em "DM Sans"',
  '400 1em "IBM Plex Mono"',
];

function finish() {
  document.documentElement.dataset.intro = 'seen';
  try {
    sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    // The in-memory flag also covers client navigation with storage disabled.
  }
}

export function LandingReveal({ heroReady }: { heroReady: boolean }) {
  const [phase, setPhase] = useState<'loading' | 'opening' | 'done'>('loading');
  const [fonts, setFonts] = useState(0);
  const [expired, setExpired] = useState(false);
  const ready = heroReady && fonts === faces.length;

  const done = phase === 'done';

  function skip() {
    finish();
    setPhase('done');
  }

  useEffect(() => {
    if (done) return;
    const root = document.documentElement;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (
      root.dataset.intro !== 'play' ||
      motion.matches ||
      root.dataset.motion === 'reduce' ||
      location.hash
    ) {
      setPhase('done');
      return;
    }

    let active = true;
    const deadline = window.setTimeout(() => setExpired(true), MAX_WAIT);
    const onKey = (e: KeyboardEvent) => {
      if (['Escape', 'Enter', 'Tab', ' '].includes(e.key)) skip();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', skip, { passive: true });
    window.addEventListener('touchmove', skip, { passive: true });
    motion.addEventListener('change', skip);

    // Load only the primary generated next/font family so a missing metric
    // fallback (for example local("Times New Roman") on Linux) cannot reject
    // the promise before the real webfont settles. A failed request still
    // settles its slot so the browser can continue with system fonts.
    const serif = getComputedStyle(root)
      .getPropertyValue('--font-display')
      .split(',')[0]
      .trim();
    for (const face of faces) {
      document.fonts
        .load(face.replace('var(--font-display)', serif))
        .catch(() => [])
        .then(() => {
          if (active) setFonts((n) => n + 1);
        });
    }

    return () => {
      active = false;
      window.clearTimeout(deadline);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', skip);
      window.removeEventListener('touchmove', skip);
      motion.removeEventListener('change', skip);
    };
  }, [done]);

  useEffect(() => {
    if (phase !== 'loading' || (!ready && !expired)) return;
    // Let the arc join its satellite before crossfading to the assembled moon.
    const timer = window.setTimeout(() => setPhase('opening'), expired ? 0 : 260);
    return () => window.clearTimeout(timer);
  }, [phase, ready, expired]);

  useEffect(() => {
    if (phase !== 'opening') return;
    const timer = window.setTimeout(skip, 560);
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (done) return null;

  const pct = Math.round((100 * (fonts + Number(heroReady))) / (faces.length + 1));
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const status = ready
    ? 'Ready for orbit'
    : fonts < faces.length
      ? 'Loading typefaces'
      : 'Aligning orbital lens';

  return (
    <div className={`wg-intro wg-intro--${phase}`} onClick={skip}>
      <div className="wg-intro__ambient" />

      <div className="wg-intro__core">
        <div className="wg-intro__orbit" aria-hidden="true">
          <svg viewBox="0 0 144 144" className={ready ? 'wg-intro__svg is-ready' : 'wg-intro__svg'}>
            {/* Outer delicate dashed meridian ring rotating softly */}
            <circle cx="72" cy="72" r="67" className="wg-intro__meridian" />
            {/* Crosshair tick marks */}
            <line x1="72" y1="0" x2="72" y2="7" className="wg-intro__tick" />
            <line x1="72" y1="137" x2="72" y2="144" className="wg-intro__tick" />
            <line x1="0" y1="72" x2="7" y2="72" className="wg-intro__tick" />
            <line x1="137" y1="72" x2="144" y2="72" className="wg-intro__tick" />
            {/* Main track + progress arc */}
            <circle cx="72" cy="72" r={radius} className="wg-intro__track" />
            <circle
              cx="72"
              cy="72"
              r={radius}
              className="wg-intro__ring"
              style={{
                strokeDasharray: `${circumference}`,
                strokeDashoffset: `${circumference * (1 - pct / 100)}`,
              }}
            />
            {/* Glowing satellite riding the tip of the sweep */}
            <circle
              cx={72 + radius}
              cy="72"
              style={{ transform: 'rotate(' + pct * 3.6 + 'deg)' }}
              r="2.8"
              className="wg-intro__sat"
            />
          </svg>
          <div className="obs-seed">
            <Moon variant="full" interactive={false} introAssemble />
          </div>
        </div>

        <div className="wg-intro__wordmark">Vesper</div>

        <div className="wg-intro__status" role="status">
          {status}
        </div>

        <div className="wg-intro__meta">
          <span>OBS-01</span>
          <span className="wg-intro__sep" />
          <span>{String(pct).padStart(2, '0')}%</span>
        </div>

        <button type="button" className="wg-intro__hint">
          Click or press Esc to skip
        </button>
      </div>
    </div>
  );
}
