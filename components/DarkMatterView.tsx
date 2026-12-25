'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { ProbeResult } from '@/app/api/probe/route';
import { recordHistory } from '@/lib/history';
import { useTone } from './ToneContext';
import { OrbitalLoader } from './OrbitalLoader';
import { Moon } from './Moon';

type FixTarget = 'nextjs' | 'vercel' | 'nginx' | 'cloudflare';

function buildHeaderFix(target: FixTarget, missing: string[]): string {
  const map: Record<string, { key: string; value: string }> = {
    'strict-transport-security': { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
    'content-security-policy': { key: 'Content-Security-Policy', value: "default-src 'self'; frame-ancestors 'none'" },
    'x-content-type-options': { key: 'X-Content-Type-Options', value: 'nosniff' },
    'x-frame-options': { key: 'X-Frame-Options', value: 'DENY' },
    'referrer-policy': { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  };
  const list = missing.map((m) => map[m]).filter(Boolean);
  if (list.length === 0) return '// All recommended security headers are already present.';

  if (target === 'nextjs') {
    return `// next.config.ts
export default {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
${list.map((h) => `          { key: '${h.key}', value: "${h.value}" },`).join('\n')}
        ],
      },
    ];
  },
};`;
  }
  if (target === 'vercel') {
    return JSON.stringify(
      {
        headers: [
          {
            source: '/(.*)',
            headers: list.map((h) => ({ key: h.key, value: h.value })),
          },
        ],
      },
      null,
      2,
    );
  }
  if (target === 'nginx') {
    return list.map((h) => `add_header ${h.key} "${h.value}" always;`).join('\n');
  }
  return `// Cloudflare Workers response wrapper
const headers = new Headers(response.headers);
${list.map((h) => `headers.set('${h.key}', "${h.value}");`).join('\n')}
return new Response(response.body, { ...response, headers });`;
}

export function DarkMatterView() {
  const sp = useSearchParams();
  const { tone, toggleTone } = useTone();
  const initial = sp.get('url') || 'https://github.com';
  const [url, setUrl] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [medianMode, setMedianMode] = useState(false);
  const [runSamples, setRunSamples] = useState<number[]>([]);
  const [result, setResult] = useState<ProbeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const initialFix = (sp.get('fix') as FixTarget | null);
  const [fixTarget, setFixTarget] = useState<FixTarget>(
    initialFix === 'vercel' || initialFix === 'nginx' || initialFix === 'cloudflare'
      ? initialFix
      : 'nextjs',
  );
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 2300);
  };

  const runProbe = useCallback(async (target: string, useMedian = medianMode) => {
    const clean = target.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    setRunSamples([]);
    try {
      const runs = useMedian ? 3 : 1;
      const results: ProbeResult[] = [];
      for (let i = 0; i < runs; i++) {
        const res = await fetch(`/api/probe?url=${encodeURIComponent(clean)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Probe failed.');
        results.push(data as ProbeResult);
      }
      results.sort((a, b) => a.totalMs - b.totalMs);
      const chosen = results[Math.floor(results.length / 2)];
      setRunSamples(results.map((r) => r.totalMs));
      setResult(chosen);
      recordHistory({
        id: `url:${chosen.finalUrl}`,
        kind: 'url',
        label: chosen.finalUrl.replace(/^https?:\/\//, ''),
        href: `/dark-matter?url=${encodeURIComponent(chosen.url)}`,
        metric: `Grade ${chosen.grade} · ${chosen.totalMs}ms`,
        numeric: { totalMs: chosen.totalMs },
      });
    } catch (err: any) {
      setResult(null);
      setError(err?.message ?? 'Failed to probe target.');
    } finally {
      setLoading(false);
    }
  }, [medianMode]);

  useEffect(() => {
    runProbe(initial, false);
  }, [initial]); // eslint-disable-line react-hooks/exhaustive-deps

  const progress = result ? Math.min(1, result.totalMs / 1500) : loading ? 0.35 : 0;
  const missingHeaders = result ? result.securityHeaders.filter((h) => !h.present).map((h) => h.name) : [];
  const fixCode = buildHeaderFix(fixTarget, missingHeaders);

  return (
    <main className="wg-page">
      <section className="wg-panel">
        <form
          className="wg-inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            runProbe(url, medianMode);
          }}
        >
          <input
            className="wg-input"
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button
            type="button"
            className={`wg-btn wg-btn--sm${medianMode ? ' wg-btn--primary' : ''}`}
            onClick={() => setMedianMode((v) => !v)}
            title="Run 3 sequential probes and display the median"
          >
            3-run median: {medianMode ? 'On' : 'Off'}
          </button>
          <button type="submit" className="wg-btn wg-btn--primary" disabled={loading}>
            {loading ? 'Probing…' : 'Probe URL'}
          </button>
          {result && (
            <>
              <button type="button" className="wg-btn wg-btn--sm wg-btn--ghost" onClick={toggleTone}>
                {tone === 'executive' ? 'Executive' : 'Dry Wit'}
              </button>
              <Link
                href={`/speed-duel?a=${encodeURIComponent(result.url)}&b=${encodeURIComponent('https://example.com')}`}
                className="wg-btn wg-btn--sm"
              >
                Speed Duel
              </Link>
            </>
          )}
        </form>
      </section>

      {error && <div className="wg-error">{error}</div>}
      {loading && !result && (
        <OrbitalLoader
          label={medianMode ? 'Running 3-pass median telemetry probe' : 'Probing target endpoint'}
          steps={['Validating public DNS (SSRF guard)', 'Measuring TTFB & body stream', 'Auditing security headers']}
        />
      )}

      {result && (
        <>
          <section className="wg-page__hero">
            <div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="wg-mono-tag">
                  <span className={`wg-mono-tag__dot${result.grade === 'D' || result.grade === 'F' ? ' wg-mono-tag__dot--risk' : ''}`} />
                  <span>Grade {result.grade} · HTTP {result.status}</span>
                </span>
                {runSamples.length > 1 && (
                  <span className="wg-badge" style={{ fontFamily: 'var(--mono)' }}>
                    Median of [{runSamples.join('ms, ')}ms]
                  </span>
                )}
              </div>
              <div className="wg-grade-hero">
                <span className="wg-grade-giant">{result.grade}</span>
                <div>
                  <h1 className="wg-page__title" style={{ margin: 0, wordBreak: 'break-all' }}>
                    {result.finalUrl.replace(/^https?:\/\//, '')}
                  </h1>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    TTFB {result.ttfbMs}MS · DOWNLOAD {result.downloadMs}MS · TOTAL {result.totalMs}MS
                  </div>
                </div>
              </div>
              <div className="wg-split-bar" style={{ marginTop: 12, maxWidth: 420 }} aria-hidden="true">
                <div style={{ width: `${Math.max(8, (result.ttfbMs / Math.max(1, result.totalMs)) * 100)}%`, background: 'var(--phosphor)' }} />
                <div style={{ flex: 1, background: 'var(--text-quiet)' }} />
              </div>
              <div className={`wg-roast${result.grade === 'D' || result.grade === 'F' ? ' wg-roast--coral' : ''}`} style={{ marginTop: 12 }}>
                {tone === 'executive'
                  ? `HTTP ${result.status} in ${result.totalMs}ms (TTFB ${result.ttfbMs}ms, ${(result.bytes / 1024).toFixed(1)} KB sampled). ${missingHeaders.length} recommended security header(s) absent.`
                  : result.verdict}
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
              <span className="wg-stat__value" style={{ fontSize: '0.86rem', fontFamily: 'var(--mono)' }}>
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
              <div className="wg-panel__head">
                <h2 className="wg-panel__title">Copyable Fix Snippets</h2>
                <button
                  type="button"
                  className="wg-btn wg-btn--sm"
                  onClick={async () => {
                    await navigator.clipboard.writeText(fixCode);
                    notify(`Copied ${fixTarget} security header snippet.`);
                  }}
                >
                  Copy snippet
                </button>
              </div>
              <div className="wg-tabs">
                {(['nextjs', 'vercel', 'nginx', 'cloudflare'] as FixTarget[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`wg-tab${fixTarget === t ? ' wg-tab--active' : ''}`}
                    onClick={() => {
                      setFixTarget(t);
                      try {
                        const u = new URL(window.location.href);
                        u.searchParams.set('fix', t);
                        window.history.replaceState({}, '', u.toString());
                      } catch {
                        // Ignore
                      }
                    }}
                  >
                    {t === 'nextjs' ? 'Next.js' : t === 'vercel' ? 'Vercel' : t === 'nginx' ? 'Nginx' : 'Cloudflare'}
                  </button>
                ))}
              </div>
              <div>
                <div className="wg-code-chrome">
                  <span>
                    {fixTarget === 'nextjs'
                      ? 'next.config.ts'
                      : fixTarget === 'vercel'
                        ? 'vercel.json'
                        : fixTarget === 'nginx'
                          ? 'nginx.conf'
                          : 'worker.ts'}
                  </span>
                  <span>{missingHeaders.length} missing header{missingHeaders.length === 1 ? '' : 's'}</span>
                </div>
                <pre className="wg-mono-pre">{fixCode}</pre>
              </div>
            </section>
          </div>
        </>
      )}

      {toast && <div className="wg-toast">{toast}</div>}
    </main>
  );
}
