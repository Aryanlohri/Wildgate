'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Moon } from './Moon';

export type WarSide = {
  label: string;
  kind: 'user' | 'repo';
  metrics: Array<{ name: string; value: number; display: string }>;
};

export function OrbitWarView({
  initialA,
  initialB,
  sideA,
  sideB,
  error,
}: {
  initialA: string;
  initialB: string;
  sideA: WarSide | null;
  sideB: WarSide | null;
  error: string | null;
}) {
  const router = useRouter();
  const [a, setA] = useState(initialA);
  const [b, setB] = useState(initialB);

  let scoreA = 0;
  let scoreB = 0;
  if (sideA && sideB) {
    sideA.metrics.forEach((m, i) => {
      const other = sideB.metrics[i]?.value ?? 0;
      if (m.value > other) scoreA += 1;
      else if (other > m.value) scoreB += 1;
    });
  }
  const winner = sideA && sideB ? (scoreA === scoreB ? 'Dead Heat' : scoreA > scoreB ? sideA.label : sideB.label) : null;
  const totalRounds = Math.max(1, sideA?.metrics.length ?? 1);

  return (
    <main className="wg-page">
      <section className="wg-panel">
        <form
          className="wg-inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (a.trim() && b.trim()) {
              router.push(`/war?a=${encodeURIComponent(a.trim())}&b=${encodeURIComponent(b.trim())}`);
            }
          }}
        >
          <input
            className="wg-input"
            placeholder="Contender A (user or owner/repo)"
            value={a}
            onChange={(e) => setA(e.target.value)}
          />
          <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>vs</span>
          <input
            className="wg-input"
            placeholder="Contender B (user or owner/repo)"
            value={b}
            onChange={(e) => setB(e.target.value)}
          />
          <button type="submit" className="wg-btn wg-btn--primary">
            Start Orbit War
          </button>
        </form>
      </section>

      {error && <div className="wg-error">{error}</div>}

      {sideA && sideB && (
        <>
          <section className="wg-page__hero">
            <div>
              <span className="wg-badge wg-badge--amber">04 · Orbit War</span>
              <h1 className="wg-page__title">
                <span style={{ color: 'var(--phosphor)' }}>{sideA.label}</span>
                <span style={{ color: 'var(--text-muted)', margin: '0 10px', fontSize: '0.7em' }}>vs</span>
                <span style={{ color: 'var(--amber)' }}>{sideB.label}</span>
              </h1>
              <div className="wg-roast wg-roast--amber" style={{ marginTop: 12 }}>
                {winner === 'Dead Heat'
                  ? `Statistical tie (${scoreA}–${scoreB}). Both sides refused to blink.`
                  : `Referee verdict: ${winner} takes the orbit ${Math.max(scoreA, scoreB)}–${Math.min(scoreA, scoreB)}. No rematches until someone merges a PR.`}
              </div>
            </div>
            <div className="wl-moon-inline">
              <Moon
                variant="full"
                progress={scoreA / totalRounds}
                progressB={scoreB / totalRounds}
              />
            </div>
          </section>

          <section className="wg-panel">
            <h2 className="wg-panel__title">Round-by-Round Telemetry</h2>
            <div className="wg-rows">
              {sideA.metrics.map((m, idx) => {
                const mb = sideB.metrics[idx];
                const max = Math.max(1, m.value, mb.value);
                const aWins = m.value > mb.value;
                const bWins = mb.value > m.value;
                return (
                  <div key={m.name} className="wg-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <strong style={{ color: aWins ? 'var(--phosphor)' : 'var(--text-secondary)', fontFamily: 'var(--mono)' }}>
                        {m.display}
                      </strong>
                      <span style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.14em', color: 'var(--text-muted)' }}>
                        {m.name}
                      </span>
                      <strong style={{ color: bWins ? 'var(--amber)' : 'var(--text-secondary)', fontFamily: 'var(--mono)' }}>
                        {mb.display}
                      </strong>
                    </div>
                    <div className="wg-two-col" style={{ gap: 8 }}>
                      <div className="wg-bar">
                        <div className="wg-bar__fill" style={{ width: `${(m.value / max) * 100}%` }} />
                      </div>
                      <div className="wg-bar">
                        <div className="wg-bar__fill wg-bar__fill--amber" style={{ width: `${(mb.value / max) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
