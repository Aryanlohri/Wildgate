'use client';

import { useEffect, useState } from 'react';

export type MoonTheme = 'eclipse' | 'paper' | 'mare';

const OPTIONS: Array<{ id: MoonTheme; label: string; dot: string }> = [
  { id: 'eclipse', label: 'Horizon', dot: '#ece8e1' },
  { id: 'paper', label: 'Paper', dot: '#14161a' },
  { id: 'mare', label: 'Mare', dot: '#cfeaff' },
];

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<MoonTheme>('eclipse');

  useEffect(() => {
    const sync = () => {
      const current = document.documentElement.getAttribute('data-theme');
      if (current === 'eclipse' || current === 'paper' || current === 'mare') {
        setTheme(current);
      }
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => obs.disconnect();
  }, []);

  const apply = (next: MoonTheme) => {
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('wg:theme', next);
    } catch {
      // Ignore storage failure
    }
  };

  return (
    <div className="wg-theme-switch" role="group" aria-label="Theme">
      {OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          className={`wg-theme-opt${theme === opt.id ? ' wg-theme-opt--active' : ''}`}
          onClick={() => apply(opt.id)}
          aria-pressed={theme === opt.id}
        >
          <span
            className="wg-theme-opt__dot"
            style={{ background: opt.dot }}
            aria-hidden="true"
          />
          <span>{opt.label}</span>
        </button>
      ))}
    </div>
  );
}
