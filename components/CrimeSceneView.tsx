'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { SAMPLE_DIFF, scanGitDiff } from '@/lib/diffScan';
import { useTone } from './ToneContext';
import { Moon, type MoonMarker } from './Moon';

export function CrimeSceneView() {
  const sp = useSearchParams();
  const { tone, toggleTone } = useTone();
  const [diff, setDiff] = useState(SAMPLE_DIFF);
  const [prInput, setPrInput] = useState(sp.get('pr') || '');
  const [loadingPr, setLoadingPr] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sevFilter, setSevFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [mutedRules, setMutedRules] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const loadPr = useCallback(async (ref: string) => {
    const clean = ref.trim();
    if (!clean) return;
    setLoadingPr(true);
    setError(null);
    try {
      const res = await fetch(`/api/github/pr?pr=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not fetch PR diff.');
      setDiff(data.diff);
    } catch (err: any) {
      setError(err?.message ?? 'PR fetch failed.');
    } finally {
      setLoadingPr(false);
    }
  }, []);

  useEffect(() => {
    if (sp.get('source') === 'paste') {
      try {
        const stored = sessionStorage.getItem('wg:raw-diff');
        if (stored) setDiff(stored);
      } catch {
        // Ignore
      }
    } else if (sp.get('pr')) {
      loadPr(sp.get('pr')!);
    }
  }, [sp, loadPr]);

  const report = useMemo(() => (diff.trim() ? scanGitDiff(diff) : null), [diff]);

  const filtered = useMemo(() => {
    if (!report) return [];
    return report.findings.filter((f) => {
      if (mutedRules.includes(f.ruleId)) return false;
      if (sevFilter !== 'all' && f.severity !== sevFilter) return false;
      return true;
    });
  }, [report, sevFilter, mutedRules]);

  const ruleIds = useMemo(() => {
    if (!report) return [];
    return [...new Set(report.findings.map((f) => f.ruleId))];
  }, [report]);

  const markers = useMemo<MoonMarker[]>(() => {
    if (!report) return [];
    return report.findings.slice(0, 16).map((f, i) => ({
      angle: (i / Math.max(1, Math.min(16, report.findings.length))) * Math.PI * 2,
      color: f.severity === 'high' ? '#ff8b7b' : f.severity === 'medium' ? '#ffd27d' : '#cfeaff',
      size: f.severity === 'high' ? 1.5 : 1.0,
    }));
  }, [report]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 2400);
  };

  return (
    <main className="wg-page">
      <section className="wg-panel">
        <form
          className="wg-inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            loadPr(prInput);
          }}
        >
          <input
            className="wg-input"
            placeholder="Optional: public PR URL or owner/repo#123 (or paste raw git diff below)"
            value={prInput}
            onChange={(e) => setPrInput(e.target.value)}
          />
          <button type="submit" className="wg-btn wg-btn--primary" disabled={loadingPr || !prInput.trim()}>
            {loadingPr ? 'Fetching diff…' : 'Load GitHub PR'}
          </button>
          <button type="button" className="wg-btn wg-btn--sm" onClick={() => setDiff(SAMPLE_DIFF)}>
            Load sample diff
          </button>
        </form>
      </section>

      {error && <div className="wg-error">{error}</div>}

      {report && (
        <section className="wg-page__hero">
          <div>
            <span className="wg-badge wg-badge--amber">10 · PR Crime Scene</span>
            <h1 className="wg-page__title">
              Recklessness Score: {report.recklessnessScore} / 100
            </h1>
            <p className="wg-page__sub">
              {report.filesChanged} files · +{report.additions} / -{report.deletions} lines ·{' '}
              {report.findings.length} flagged patterns
              {report.skippedFiles > 0 ? ` · ${report.skippedFiles} lockfile/bundle skipped` : ''}.
              Raw diffs are scanned 100% locally.
            </p>
            <div
              className={`wg-roast${
                report.recklessnessScore >= 55
                  ? ' wg-roast--coral'
                  : report.recklessnessScore > 0
                    ? ' wg-roast--amber'
                    : ' wg-roast--mint'
              }`}
              style={{ marginTop: 12 }}
            >
              {tone === 'executive' ? report.executiveVerdict : report.verdict}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              <button type="button" className="wg-btn wg-btn--sm wg-btn--ghost" onClick={toggleTone}>
                Tone: {tone === 'executive' ? 'Executive' : 'Dry Wit'}
              </button>
              {report.secretsRedacted > 0 && (
                <span className="wg-badge wg-badge--coral">
                  {report.secretsRedacted} secret{report.secretsRedacted > 1 ? 's' : ''} auto-redacted
                </span>
              )}
            </div>
          </div>
          <div className="wl-moon-inline">
            <Moon
              variant="full"
              markers={markers}
              progress={report.recklessnessScore / 100}
              alert={report.recklessnessScore >= 55}
            />
          </div>
        </section>
      )}

      <section className="wg-panel">
        <div className="wg-panel__head">
          <h2 className="wg-panel__title">Raw git diff (never uploaded)</h2>
          {report && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="wg-btn wg-btn--sm"
                onClick={async () => {
                  const yml = `name: Wildgate PR Crime Scene\non:\n  pull_request:\njobs:\n  diff-scan:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n        with:\n          fetch-depth: 0\n      - name: Check added lines for high-risk patterns\n        run: |\n          DIFF=$(git diff origin/\${{ github.base_ref }}...HEAD)\n          echo "$DIFF" | grep -E "^\\+.*(eval\\(|dangerouslySetInnerHTML|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9_-]{12,})" && echo "High-risk pattern detected!" && exit 1 || echo "Clean"\n`;
                  await navigator.clipboard.writeText(yml);
                  notify('GitHub Action workflow (.github/workflows/wildgate.yml) copied.');
                }}
              >
                Copy GitHub Action
              </button>
              <button
                type="button"
                className="wg-btn wg-btn--sm"
                onClick={() => {
                  const blob = new Blob([report.sarif], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'wildgate-findings.sarif.json';
                  a.click();
                  URL.revokeObjectURL(url);
                  notify('SARIF 2.1.0 report downloaded.');
                }}
              >
                Export SARIF
              </button>
              <button
                type="button"
                className="wg-btn wg-btn--sm wg-btn--primary"
                onClick={async () => {
                  await navigator.clipboard.writeText(report.markdown);
                  notify('Redacted PR review markdown copied.');
                }}
              >
                Copy Review Markdown
              </button>
            </div>
          )}
        </div>
        <textarea
          className="wg-textarea"
          value={diff}
          onChange={(e) => setDiff(e.target.value)}
          placeholder="Paste output of `git diff` here..."
        />
      </section>

      {report && (
        <section className="wg-panel">
          <div className="wg-panel__head">
            <h2 className="wg-panel__title">Flagged Evidence ({filtered.length})</h2>
            <div className="wg-tabs">
              {(['all', 'high', 'medium', 'low'] as const).map((sev) => (
                <button
                  key={sev}
                  type="button"
                  className={`wg-tab${sevFilter === sev ? ' wg-tab--active' : ''}`}
                  onClick={() => setSevFilter(sev)}
                >
                  {sev.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {ruleIds.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--mono)', fontSize: '0.68rem', color: 'var(--text-quiet)' }}>
                RULES:
              </span>
              {ruleIds.map((rid) => {
                const muted = mutedRules.includes(rid);
                return (
                  <button
                    key={rid}
                    type="button"
                    className="wg-chip"
                    style={{ opacity: muted ? 0.42 : 1, textDecoration: muted ? 'line-through' : 'none' }}
                    onClick={() =>
                      setMutedRules((prev) =>
                        prev.includes(rid) ? prev.filter((x) => x !== rid) : [...prev, rid],
                      )
                    }
                  >
                    {rid}
                  </button>
                );
              })}
            </div>
          )}

          <div className="wg-rows">
            {filtered.length === 0 ? (
              <div className="wg-empty-mark">
                <svg width="40" height="40" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.6" aria-hidden="true">
                  <circle cx="22" cy="22" r="15" />
                  <path d="M15 22l5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Clean under this filter. Zero high-risk patterns flagged.</span>
              </div>
            ) : (
              filtered.map((f) => (
                <div key={f.id} className={`wg-evidence-row wg-evidence-row--${f.severity}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span className={`wg-badge wg-badge--${f.severity === 'high' ? 'coral' : f.severity === 'medium' ? 'amber' : 'phosphor'}`}>
                      {f.severity.toUpperCase()} · {f.rule}
                    </span>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {f.file}:{f.line}
                    </span>
                  </div>
                  <pre className="wg-mono-pre">{f.snippet}</pre>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {tone === 'executive' ? f.executive : f.roast}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {toast && <div className="wg-toast">{toast}</div>}
    </main>
  );
}
