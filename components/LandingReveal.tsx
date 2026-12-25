'use client';

import { useEffect, useState } from 'react';

const SEEN_KEY = 'wg:intro-seen-v2';

function statusForPct(pct: number): string {
  if (pct < 38) return 'Calibrating horizon';
  if (pct < 78) return 'Aligning orbital lens';
  if (pct < 98) return 'Focusing corona';
  return 'Ready for orbit';
}

export function LandingReveal() {
  const [phase, setPhase] = useState<'loading' | 'hold' | 'opening' | 'done'>('loading');
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(SEEN_KEY) === '1';
    } catch {
      // Ignore storage error
    }

    if (reduced || alreadySeen) {
      setPhase('done');
      return;
    }

    const start = performance.now();
    const sweepDuration = 2150;
    let rafId = 0;
    let holdTimer: ReturnType<typeof setTimeout> | null = null;
    let finishTimer: ReturnType<typeof setTimeout> | null = null;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / sweepDuration);
      // Graceful ease-in-out-cubic so the start feels deliberate and the finish settles calmly
      const eased =
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      setPct(Math.round(eased * 100));

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setPhase('hold');
        holdTimer = setTimeout(() => {
          setPhase('opening');
          try {
            sessionStorage.setItem(SEEN_KEY, '1');
          } catch {
            // Ignore
          }
          finishTimer = setTimeout(() => setPhase('done'), 1120);
        }, 320);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (holdTimer) clearTimeout(holdTimer);
      if (finishTimer) clearTimeout(finishTimer);
    };
  }, []);

  if (phase === 'done') return null;

  const skip = () => {
    if (phase === 'opening') return;
    setPhase('opening');
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      // Ignore
    }
    setTimeout(() => setPhase('done'), 1050);
  };

  // Compute live tracking satellite position riding the tip of the progress ring
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const angle = (pct / 100) * Math.PI * 2;
  const satX = 72 + Math.cos(angle) * radius;
  const satY = 72 + Math.sin(angle) * radius;

  return (
    <div
      className={`wg-intro${phase === 'hold' ? ' wg-intro--hold' : ''}${phase === 'opening' ? ' wg-intro--opening' : ''}`}
      onClick={skip}
      role="presentation"
      aria-hidden="true"
    >
      <div className="wg-intro__ambient" />

      <div className="wg-intro__core">
        <div className="wg-intro__orbit">
          <svg viewBox="0 0 144 144" className="wg-intro__svg">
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
            <circle cx={satX} cy={satY} r="2.8" className="wg-intro__sat" />
          </svg>
          <span className="wg-intro__eclipse" />
        </div>

        <div className="wg-intro__wordmark">Wildgate</div>

        <div className="wg-intro__status">{statusForPct(pct)}</div>

        <div className="wg-intro__meta">
          <span>OBS-01</span>
          <span className="wg-intro__sep" />
          <span>{String(pct).padStart(2, '0')}%</span>
        </div>

        <div className="wg-intro__hint">Click anywhere to skip</div>
      </div>
    </div>
  );
}
