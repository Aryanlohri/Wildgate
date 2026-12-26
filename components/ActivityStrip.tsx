'use client';

import { useMemo } from 'react';

export function ActivityStrip({
  label = 'Recent Commit Cadence (UTC)',
  daysUtc,
  hoursUtc,
}: {
  label?: string;
  daysUtc?: number[];
  hoursUtc?: number[];
}) {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const maxH = useMemo(() => Math.max(1, ...(hoursUtc ?? [1])), [hoursUtc]);
  const maxD = useMemo(() => Math.max(1, ...(daysUtc ?? [1])), [daysUtc]);

  return (
    <div className="wg-panel" style={{ gap: 14 }}>
      <div className="wg-panel__head">
        <h2 className="wg-panel__title">{label}</h2>
        <span style={{ fontFamily: 'var(--mono)', fontSize: '0.68rem', color: 'var(--text-quiet)' }}>
          LESS → MORE
        </span>
      </div>

      {hoursUtc && (
        <div className="wg-heat-row" aria-label="24-hour activity heatmap">
          {hoursUtc.map((c, i) => {
            const level = c === 0 ? 0 : Math.min(4, Math.ceil((c / maxH) * 4));
            const isNight = i >= 0 && i <= 4;
            return (
              <div
                key={i} style={{animationDelay:i*24+"ms"}}
                className={`wg-heat-cell wg-heat-cell--${level}${isNight && c > 0 ? ' is-night' : ''}`}
                title={`${String(i).padStart(2, '0')}:00 UTC · ${c} commit${c === 1 ? '' : 's'}`}
              />
            );
          })}
        </div>
      )}

      {daysUtc && (
        <div className="wg-day-strip" aria-label="Weekly cadence">
          {daysUtc.map((c, i) => {
            const level = c === 0 ? 0 : Math.min(4, Math.ceil((c / maxD) * 4));
            return (
              <div key={dayNames[i]} className="wg-day-pill" title={`${dayNames[i]} · ${c} commit${c === 1 ? '' : 's'}`}>
                <span className={`wg-heat-cell wg-heat-cell--${level}`} style={{ width: 12, height: 12 }} />
                <span>{dayNames[i]}</span>
                <strong style={{ fontFamily: 'var(--mono)', color: 'var(--text)' }}>{c}</strong>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
