'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { ProbeResult } from '@/app/api/probe/route';
import { Moon } from './Moon';

export function SpeedDuelView() {
  const sp = useSearchParams();
  const initA = sp.get('a') || 'https://example.com';
  const initB = sp.get('b') || 'https://news.ycombinator.com';

  const [a, setA] = useState(initA);
  const [b, setB] = useState(initB);
  const [resA, setResA] = useState<ProbeResult | null>(null);
  const [resB, setResB] = useState<ProbeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const race = useCallback(async (urlA: string, urlB: string) => {
    setLoading(true);
    setError(null);
    try {
      const [ra, rb] = await Promise.all([
        fetch(`/api/probe?url=${encodeURIComponent(urlA)}`).then(async (r) => ({ ok: r.ok, d: await r.json() })),
        fetch(`/api/probe?url=${encodeURIComponent(urlB)}`).then(async (r) => ({ ok: r.ok, d: await r.json() })),
      ]);
      if (!ra.ok) throw new Error(`Lane A: ${ra.d.error}`);
      if (!rb.ok) throw new Error(`Lane B: ${rb.d.error}`);
      setResA(ra.d as ProbeResult);
      setResB(rb.d as ProbeResult);
    } catch (err: any) {
      setError(err?.message ?? 'Race aborted.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    race(initA, initB);
  }, [initA, initB, race]);

  const maxMs = Math.max(1, resA?.totalMs ?? 1, resB?.totalMs ?? 1);
  const faster =
    resA && resB ? (resA.totalMs <= resB.totalMs ? resA : resB) : null;
  const slower =
    resA && resB ? (resA.totalMs <= resB.totalMs ? resB : resA) : null;

  const progA = resA ? Math.max(0.15, Math.min(1, resB ? resB.totalMs / maxMs : 0.8)) : 0;
  const progB = resB ? Math.max(0.15, Math.min(1, resA ? resA.totalMs / maxMs : 0.8)) : 0;

  return (
    <main className="wg-page">
      <section className="wg-panel">
        <form
          className="wg-inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            race(a, b);
          }}
        >
          <input className="wg-input" value={a} onChange={(e) => setA(e.target.value)} placeholder="https://site-a.com" />
          <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>vs</span>
          <input className="wg-input" value={b} onChange={(e) => setB(e.target.value)} placeholder="https://site-b.com" />
          <button type="submit" className="wg-btn wg-btn--primary" disabled={loading}>
            {loading ? 'Racing…' : 'Launch duel'}
          </button>
        </form>
      </section>

      {error && <div className="wg-error">{error}</div>}
      {loading && !resA && <div className="wg-loading">Launching twin satellites around the moon…</div>}

      {resA && resB && faster && slower && (
        <>
          <section className="wg-page__hero">
            <div>
              <span className="wg-badge wg-badge--mint">08 · Speed Duel</span>
              <h1 className="wg-page__title">
                {faster.url.replace(/^https?:\/\//, '')} wins by{' '}
                {Math.max(0, slower.totalMs - faster.totalMs)}ms
              </h1>
              <div className="wg-roast wg-roast--mint" style={{ marginTop: 12 }}>
                {faster.totalMs === slower.totalMs
                  ? 'Dead heat down to the millisecond.'
                  : `${slower.url.replace(/^https?:\/\//, '')} arrived ${(slower.totalMs / Math.max(1, faster.totalMs)).toFixed(2)}× slower. ${faster.url.replace(/^https?:\/\//, '')} took the inner orbit cleanly.`}
              </div>
            </div>
            <div className="wl-moon-inline">
              <Moon variant="full" progress={progA} progressB={progB} />
            </div>
          </section>

          <div className="wg-two-col">
            {[
              { label: 'Contender A', r: resA, tone: 'phosphor' as const, fill: '' },
              { label: 'Contender B', r: resB, tone: 'amber' as const, fill: ' wg-bar__fill--amber' },
            ].map(({ label, r, tone, fill }) => (
              <section key={label} className="wg-panel">
                <div className="wg-panel__head">
                  <span className={`wg-badge wg-badge--${tone}`}>{label}</span>
                  <span className="wg-badge wg-badge--mint">Grade {r.grade}</span>
                </div>
                <strong style={{ wordBreak: 'break-all', fontSize: '1.05rem' }}>
                  {r.url.replace(/^https?:\/\//, '')}
                </strong>
                <div className="wg-stats" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                  <div className="wg-stat">
                    <span className="wg-stat__label">Total Time</span>
                    <span className="wg-stat__value">{r.totalMs}ms</span>
                  </div>
                  <div className="wg-stat">
                    <span className="wg-stat__label">TTFB</span>
                    <span className="wg-stat__value">{r.ttfbMs}ms</span>
                  </div>
                  <div className="wg-stat">
                    <span className="wg-stat__label">Payload</span>
                    <span className="wg-stat__value">{(r.bytes / 1024).toFixed(1)} KB</span>
                  </div>
                  <div className="wg-stat">
                    <span className="wg-stat__label">Missing Sec Headers</span>
                    <span className="wg-stat__value">
                      {r.securityHeaders.filter((h) => !h.present).length}
                    </span>
                  </div>
                </div>
                <div className="wg-bar">
                  <div className={`wg-bar__fill${fill}`} style={{ width: `${(r.totalMs / maxMs) * 100}%` }} />
                </div>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Shorter bar = faster response ({r.totalMs}ms vs {maxMs}ms max)
                </span>
              </section>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
