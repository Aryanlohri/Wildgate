'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { ProbeResult } from '@/app/api/probe/route';
import { Moon } from './Moon';

export function DarkMatterView() {
  const sp = useSearchParams();
  const initial = sp.get('url') || 'https://github.com';
  const [url, setUrl] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ProbeResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runProbe = useCallback(async (target: string) => {
    const clean = target.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/probe?url=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Probe failed.');
      setResult(data as ProbeResult);
    } catch (err: any) {
      setResult(null);
      setError(err?.message ?? 'Failed to probe target.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runProbe(initial);
  }, [initial, runProbe]);

  const progress = result ? Math.min(1, result.totalMs / 1500) : loading ? 0.35 : 0;

  return (
    <main className="wg-page">
      <section className="wg-panel">
        <form
          className="wg-inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            runProbe(url);
          }}
        >
          <input
            className="wg-input"
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button type="submit" className="wg-btn wg-btn--primary" disabled={loading}>
            {loading ? 'Probing orbit…' : 'Probe URL'}
          </button>
          {result && (
            <Link
              href={`/speed-duel?a=${encodeURIComponent(result.url)}&b=${encodeURIComponent('https://example.com')}`}
              className="wg-btn wg-btn--sm"
            >
              Race in Speed Duel
            </Link>
          )}
        </form>
      </section>

      {error && <div className="wg-error">{error}</div>}
      {loading && !result && <div className="wg-loading">Sending telemetry ping into orbit…</div>}

      {result && (
        <>
          <section className="wg-page__hero">
            <div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className="wg-badge wg-badge--phosphor">07 · Dark Matter</span>
                <span className={`wg-badge wg-badge--${result.status < 400 ? 'mint' : 'coral'}`}>
                  HTTP {result.status}
                </span>
                <span className={`wg-badge wg-badge--${result.grade === 'S' || result.grade === 'A' ? 'mint' : result.grade === 'B' ? 'amber' : 'coral'}`}>
                  Grade {result.grade}
                </span>
              </div>
              <h1 className="wg-page__title" style={{ wordBreak: 'break-all' }}>
                {result.finalUrl.replace(/^https?:\/\//, '')}
              </h1>
              <div className={`wg-roast${result.grade === 'D' || result.grade === 'F' ? ' wg-roast--coral' : ''}`} style={{ marginTop: 12 }}>
                {result.verdict}
              </div>
            </div>
            <div className="wl-moon-inline">
              <Moon variant="full" progress={progress} alert={result.grade === 'D' || result.grade === 'F'} />
            </div>
          </section>

          <section className="wg-stats">
            <div className="wg-stat">
              <span className="wg-stat__label">TTFB</span>
              <span className="wg-stat__value">{result.ttfbMs}ms</span>
              <span className="wg-stat__hint">Time to first byte</span>
            </div>
            <div className="wg-stat">
              <span className="wg-stat__label">Total Time</span>
              <span className="wg-stat__value">{result.totalMs}ms</span>
              <span className="wg-stat__hint">Download: {result.downloadMs}ms</span>
            </div>
            <div className="wg-stat">
              <span className="wg-stat__label">Payload Sampled</span>
              <span className="wg-stat__value">{(result.bytes / 1024).toFixed(1)} KB</span>
              <span className="wg-stat__hint">Encoding: {result.encoding}</span>
            </div>
            <div className="wg-stat">
              <span className="wg-stat__label">Cache-Control</span>
              <span className="wg-stat__value" style={{ fontSize: '0.88rem', fontFamily: 'var(--mono)' }}>
                {result.cacheControl.slice(0, 28)}
              </span>
              <span className="wg-stat__hint">{result.redirected ? 'Redirected' : 'Direct response'}</span>
            </div>
          </section>

          <div className="wg-two-col">
            <section className="wg-panel">
              <h2 className="wg-panel__title">Security Header Audit</h2>
              <div className="wg-rows">
                {result.securityHeaders.map((h) => (
                  <div key={h.name} className="wg-row">
                    <span className="wg-row__mono">{h.name}</span>
                    <span className={`wg-badge wg-badge--${h.present ? 'mint' : 'coral'}`}>
                      {h.present ? 'Present' : 'Missing'}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="wg-panel">
              <h2 className="wg-panel__title">Forensic Findings</h2>
              <div className="wg-rows">
                {result.findings.length === 0 ? (
                  <div className="wg-roast wg-roast--mint">
                    Zero complaints found. Rare sighting—take a screenshot.
                  </div>
                ) : (
                  result.findings.map((f, i) => (
                    <div key={i} className="wg-row">
                      <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{f}</span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
