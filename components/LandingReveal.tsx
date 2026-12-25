'use client';

import { useEffect, useState } from 'react';

const SEEN_KEY = 'wg:intro-seen';

export function LandingReveal() {
  const [phase, setPhase] = useState<'loading' | 'opening' | 'done'>('loading');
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
    const duration = 1280;
    let rafId = 0;
    let finishTimer: ReturnType<typeof setTimeout> | null = null;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Smooth ease-out-quart progression for calm luxury pacing
      const eased = 1 - Math.pow(1 - t, 3.2);
      setPct(Math.round(eased * 100));

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setPhase('opening');
        try {
          sessionStorage.setItem(SEEN_KEY, '1');
        } catch {
          // Ignore
        }
        finishTimer = setTimeout(() => setPhase('done'), 900);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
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
    setTimeout(() => setPhase('done'), 880);
  };

  return (
    <div
      className={`wg-intro${phase === 'opening' ? ' wg-intro--opening' : ''}`}
      onClick={skip}
      role="presentation"
      aria-hidden="true"
    >
      <div className="wg-intro__core">
        <div className="wg-intro__orbit">
          <svg viewBox="0 0 120 120" className="wg-intro__svg">
            <circle cx="60" cy="60" r="52" className="wg-intro__track" />
            <circle
              cx="60"
              cy="60"
              r="52"
              className="wg-intro__ring"
              style={{
                strokeDashoffset: `${326.7 * (1 - pct / 100)}`,
              }}
            />
          </svg>
          <span className="wg-intro__eclipse" />
        </div>

        <div className="wg-intro__wordmark">Wildgate</div>

        <div className="wg-intro__meta">
          <span>OBS-01</span>
          <span>{String(pct).padStart(2, '0')}%</span>
        </div>
      </div>
    </div>
  );
}
