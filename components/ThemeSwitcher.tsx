'use client';

import { useEffect, useState } from 'react';

export type MoonTheme = 'mare' | 'eclipse' | 'paper';

const OPTIONS: Array<{ id: MoonTheme; label: string; dot: string }> = [
  { id: 'mare', label: 'Mare', dot: '#cfeaff' },
  { id: 'eclipse', label: 'Eclipse', dot: '#f5cfa0' },
  { id: 'paper', label: 'Paper', dot: '#1a1d24' },
];

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<MoonTheme>('mare');

  useEffect(() => {
    const current = document.documentElement.getAttribute('data-theme');
    if (current === 'eclipse' || current === 'paper' || current === 'mare') {
      setTheme(current);
    }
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
    <div className="wg-theme-switch" role="group" aria-label="Moon phase theme">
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
