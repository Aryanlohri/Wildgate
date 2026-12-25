'use client';

import { useEffect, useState } from 'react';

import { playEclipseChime } from '@/lib/sound';

export type MoonTheme = 'eclipse' | 'paper';

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<MoonTheme>('eclipse');

  useEffect(() => {
    const sync = () => {
      const current = document.documentElement.getAttribute('data-theme');
      setTheme(current === 'paper' ? 'paper' : 'eclipse');
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => obs.disconnect();
  }, []);

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next: MoonTheme = theme === 'eclipse' ? 'paper' : 'eclipse';
    playEclipseChime(next === 'paper');
    const commit = () => {
      setTheme(next);
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('wg:theme', next);
      } catch {
        // Ignore storage failure
      }
    };

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!doc.startViewTransition || reduced) {
      commit();
      return;
    }

    // Award-winning circular eclipse reveal radiating straight from the click origin
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const transition = doc.startViewTransition(commit);
    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 680,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      })
      .catch(() => {
        // Graceful no-op if interrupted
      });
  };

  const isPaper = theme === 'paper';

  return (
    <button
      type="button"
      className="wg-theme-toggle"
      onClick={toggle}
      aria-label={`Switch to ${isPaper ? 'Horizon' : 'Paper'} theme`}
      title={`Switch to ${isPaper ? 'Horizon' : 'Paper'} theme`}
    >
      <span className={`wg-theme-toggle__glyph${isPaper ? ' is-paper' : ''}`} aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 3.5a8.5 8.5 0 0 0 0 17V3.5Z" fill="currentColor" />
        </svg>
      </span>
      <span className="wg-theme-toggle__label">{isPaper ? 'Horizon' : 'Paper'}</span>
    </button>
  );
}
