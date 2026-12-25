'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { parseCrashLog, SAMPLE_CRASH_LOG } from '@/lib/logParse';
import { Moon, type MoonMarker } from './Moon';

export function BlackboxView() {
  const sp = useSearchParams();
  const [raw, setRaw] = useState(SAMPLE_CRASH_LOG);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (sp.get('source') === 'paste') {
      try {
        const stored = sessionStorage.getItem('wg:raw-log');
        if (stored) setRaw(stored);
      } catch {
        // Ignore storage access failure
      }
    }
  }, [sp]);

  const report = useMemo(() => (raw.trim() ? parseCrashLog(raw) : null), [raw]);

  const markers = useMemo<MoonMarker[]>(() => {
    if (!report) return [];
    return report.timeline.map((t, i) => ({
      angle: (i / Math.max(1, report.timeline.length)) * Math.PI * 2 - Math.PI * 0.4,
      color: t.tone === 'coral' ? '#ff8b7b' : t.tone === 'amber' ? '#ffd27d' : '#cfeaff',
      size: t.tone === 'coral' ? 1.5 : 1.0,
    }));
  }, [report]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 2400);
  };

  return (
    <main className="wg-page">
      <section className="wg-page__hero">
        <div>
          <span className="wg-badge wg-badge--coral">09 · Blackbox · 100% Local</span>
          <h1 className="wg-page__title">
            {report ? report.title : 'Paste a crash log'}
          </h1>
          <p className="wg-page__sub">
            Parsed entirely inside your browser—nothing you paste here is ever transmitted to a
            server. Turns messy stack traces into a calm NASA-style postmortem.
          </p>
          {report && (
            <div className="wg-roast wg-roast--coral" style={{ marginTop: 12 }}>
              <strong>{report.severity}</strong> · {report.rootCause}
            </div>
          )}
        </div>
        <div className="wl-moon-inline">
          <Moon variant="full" markers={markers} alert={report?.severity === 'SEV-1'} />
        </div>
      </section>

      <section className="wg-panel">
        <div className="wg-panel__head">
          <h2 className="wg-panel__title">Flight Recorder Input</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="wg-btn wg-btn--sm" onClick={() => setRaw(SAMPLE_CRASH_LOG)}>
              Load sample crash
            </button>
            <button type="button" className="wg-btn wg-btn--sm wg-btn--ghost" onClick={() => setRaw('')}>
              Clear
            </button>
            {report && (
              <button
                type="button"
                className="wg-btn wg-btn--sm wg-btn--primary"
                onClick={async () => {
                  await navigator.clipboard.writeText(report.markdown);
                  notify('Postmortem Markdown copied for Slack/GitHub.');
                }}
              >
                Copy Postmortem Markdown
              </button>
            )}
          </div>
        </div>
        <textarea
          className="wg-textarea"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder="Paste any Node, browser, Python, Go, or Rust stack trace here..."
        />
      </section>

      {report && (
        <div className="wg-two-col">
          <section className="wg-panel">
            <h2 className="wg-panel__title">Incident Timeline</h2>
            <div className="wg-rows">
              {report.timeline.map((t, i) => (
                <div key={i} className="wg-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                  <span className={`wg-badge wg-badge--${t.tone}`}>{t.step}</span>
                  <span className="wg-row__mono" style={{ fontSize: '0.78rem' }}>{t.detail}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="wg-panel">
            <h2 className="wg-panel__title">Blame Files &amp; Recovery Checklist</h2>
            <div className="wg-rows">
              {report.blameFiles.length > 0 && (
                <div className="wg-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                  <span className="wg-stat__label">Top Suspect Frames</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {report.blameFiles.map((f) => (
                      <span key={f} className="wg-badge wg-badge--amber" style={{ fontFamily: 'var(--mono)' }}>
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {report.checklist.map((item, i) => (
                <div key={i} className="wg-row">
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    ☐ {item}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {toast && <div className="wg-toast">{toast}</div>}
    </main>
  );
}
