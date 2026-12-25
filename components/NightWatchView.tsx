'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { NightWatchReport } from '@/lib/github';
import { downloadSvgCard } from '@/lib/cardExport';
import { recordHistory } from '@/lib/history';
import { useTone } from './ToneContext';
import { ActivityStrip } from './ActivityStrip';
import { Moon, type MoonMarker } from './Moon';

export function NightWatchView({
  initialUser,
  data,
  error,
}: {
  initialUser: string;
  data: NightWatchReport | null;
  error: string | null;
}) {
  const router = useRouter();
  const { tone, toggleTone } = useTone();
  const [userInput, setUserInput] = useState(initialUser);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    recordHistory({
      id: `user:${data.user.login}`,
      kind: 'user',
      label: `@${data.user.login}`,
      href: `/night-watch/${encodeURIComponent(data.user.login)}`,
      metric: `${data.archetype} · ${data.afterMidnightPct}% nocturnal`,
    });
  }, [data]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 2400);
  };

  const maxHour = useMemo(() => {
    if (!data) return 1;
    return Math.max(1, ...data.hoursUtc);
  }, [data]);

  const markers = useMemo<MoonMarker[]>(() => {
    if (!data) return [];
    const out: MoonMarker[] = [];
    data.hoursUtc.forEach((count, hour) => {
      if (count === 0) return;
      const angle = (hour / 24) * Math.PI * 2 - Math.PI * 0.5;
      const intensity = count / maxHour;
      const isNight = hour >= 0 && hour <= 4;
      out.push({
        angle,
        size: 0.7 + intensity * 1.4,
        color: isNight ? '#e57a6e' : intensity > 0.75 ? '#ece8e1' : '#9c968d',
        label: `${String(hour).padStart(2, '0')}:00 UTC · ${count} event${count === 1 ? '' : 's'}`,
      });
    });
    return out;
  }, [data, maxHour]);

  const submitUser = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = userInput.trim().replace(/^@/, '');
    if (clean) router.push(`/night-watch/${encodeURIComponent(clean)}`);
  };

  const copyMarkdown = async () => {
    if (!data) return;
    const md = [
      `### Night Watch Report: @${data.user.login}`,
      `- **Archetype:** ${data.archetype}`,
      `- **After midnight (UTC):** ${data.afterMidnightPct}%`,
      `- **Peak chaos:** ${data.peakDay} @ ${String(data.peakHour).padStart(2, '0')}:00 UTC`,
      `- **Verdict:** ${data.roast}`,
    ].join('\n');
    await navigator.clipboard.writeText(md);
    notify('Roast card markdown copied.');
  };

  return (
    <main className="wg-page">
      <div className="wg-panel">
        <div className="wg-inline-form">
          <form onSubmit={submitUser} className="wg-inline-form" style={{ flex: 1 }}>
            <input
              className="wg-input"
              placeholder="GitHub username (e.g. torvalds, gaearon, sindresorhus)"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
            />
            <button type="submit" className="wg-btn wg-btn--primary">
              Inspect sleep schedule
            </button>
          </form>
          {data && (
            <>
              <Link
                href={`/war?a=${encodeURIComponent(data.user.login)}&b=${data.user.login.toLowerCase() === 'torvalds' ? 'gaearon' : 'torvalds'}`}
                className="wg-btn wg-btn--sm"
              >
                Challenge in Orbit War
              </Link>
              <button type="button" className="wg-btn wg-btn--sm" onClick={copyMarkdown}>
                Copy Markdown
              </button>
              <button
                type="button"
                className="wg-btn wg-btn--sm"
                onClick={() => {
                  downloadSvgCard({
                    filename: `night-watch-${data.user.login}.svg`,
                    eyebrow: `Night Watch · @${data.user.login}`,
                    title: data.archetype,
                    stat: `${data.afterMidnightPct}% nocturnal`,
                    subtitle: `Peak chaos: ${data.peakDay} ${String(data.peakHour).padStart(2, '0')}:00 UTC`,
                    quote: data.roast,
                    accent: data.afterMidnightPct >= 30 ? '#ff8b7b' : '#cfeaff',
                  });
                  notify('SVG share card downloaded.');
                }}
              >
                Download SVG
              </button>
            </>
          )}
        </div>
      </div>

      {error && <div className="wg-error">{error}</div>}

      {data && (
        <>
          <section className="wg-page__hero">
            <div>
              <span className="wg-badge wg-badge--phosphor">01 · Night Watch</span>
              <h1 className="wg-page__title">
                @{data.user.login}{' '}
                <span style={{ color: 'var(--phosphor)', fontWeight: 500 }}>— {data.archetype}</span>
              </h1>
              <p className="wg-page__sub">
                {data.user.name ? `${data.user.name} · ` : ''}
                {data.user.public_repos.toLocaleString('en-US')} public repos ·{' '}
                {data.user.followers.toLocaleString('en-US')} followers · {data.analyzedCommits} recent push
                signals analyzed.
              </p>
              <div className={`wg-roast${data.afterMidnightPct >= 30 ? ' wg-roast--coral' : ''}`} style={{ marginTop: 14 }}>
                {tone === 'executive'
                  ? `${data.afterMidnightPct}% of sampled push activity occurred between 00:00 and 04:59 UTC. Peak volume: ${data.peakDay} at ${String(data.peakHour).padStart(2, '0')}:00 UTC.`
                  : data.roast}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button type="button" className="wg-btn wg-btn--sm wg-btn--ghost" onClick={toggleTone}>
                  Tone: {tone === 'executive' ? 'Executive' : 'Dry Wit'}
                </button>
                <a
                  href={`https://github.com/${data.user.login}`}
                  target="_blank"
                  rel="noreferrer"
                  className="wg-btn wg-btn--sm wg-btn--ghost"
                >
                  Open on GitHub ↗
                </a>
              </div>
            </div>
            <div className="wl-moon-inline">
              <Moon variant="full" markers={markers} alert={data.afterMidnightPct >= 35} />
            </div>
          </section>

          <section className="wg-stats">
            <div className="wg-stat">
              <span className="wg-stat__label">After Midnight (UTC)</span>
              <span className="wg-stat__value">{data.afterMidnightPct}%</span>
              <span className="wg-stat__hint">00:00 – 04:59 UTC</span>
            </div>
            <div className="wg-stat">
              <span className="wg-stat__label">Peak Chaos Hour</span>
              <span className="wg-stat__value">{String(data.peakHour).padStart(2, '0')}:00</span>
              <span className="wg-stat__hint">{data.peakDay}</span>
            </div>
            <div className="wg-stat">
              <span className="wg-stat__label">Weekend Share</span>
              <span className="wg-stat__value">{data.weekendPct}%</span>
              <span className="wg-stat__hint">Sat + Sun commits</span>
            </div>
            <div className="wg-stat">
              <span className="wg-stat__label">Stars Scanned</span>
              <span className="wg-stat__value">{data.totalStars.toLocaleString('en-US')}</span>
              <span className="wg-stat__hint">Across {data.reposScanned} latest repos</span>
            </div>
          </section>

          <section className="wg-panel">
            <div className="wg-panel__head">
              <h2 className="wg-panel__title">24-Hour Lunar Commit Clock (UTC)</h2>
              <span className="wg-badge wg-badge--coral">Coral = midnight – 04:59</span>
            </div>
            <div className="wg-hours-dusk">
              <div className="wg-hours">
                {data.hoursUtc.map((count, hour) => {
                  const pct = Math.max(4, Math.round((count / maxHour) * 100));
                  const isNight = hour >= 0 && hour <= 4;
                  const isPeak = hour === data.peakHour && count > 0;
                  return (
                    <div key={hour} className="wg-hour" title={`${String(hour).padStart(2, '0')}:00 UTC — ${count} events`}>
                      <div
                        className={`wg-hour__bar${isPeak ? ' wg-hour__bar--peak' : isNight && count > 0 ? ' wg-hour__bar--night' : ''}`}
                        style={{ height: `${pct}%` }}
                      />
                      <span className="wg-hour__lbl">{hour % 6 === 0 ? `${String(hour).padStart(2, '0')}` : ''}</span>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontFamily: 'var(--mono)', fontSize: '0.64rem', color: 'var(--text-quiet)', letterSpacing: '0.12em' }}>
                <span>00:00 MIDNIGHT</span>
                <span>06:00 DAWN</span>
                <span>12:00 NOON</span>
                <span>18:00 DUSK</span>
              </div>
            </div>
          </section>

          <ActivityStrip
            label="Cadence Heatmap (UTC)"
            hoursUtc={data.hoursUtc}
            daysUtc={data.daysUtc}
          />

          <div className="wg-two-col">
            <section className="wg-panel">
              <h2 className="wg-panel__title">Top Languages (Recent Repos)</h2>
              <div className="wg-rows">
                {data.topLanguages.length === 0 ? (
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                    No primary language metadata returned.
                  </span>
                ) : (
                  data.topLanguages.map((l) => {
                    const max = data.topLanguages[0].count || 1;
                    return (
                      <div key={l.name} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                          <span>{l.name}</span>
                          <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>
                            {l.count} {l.count === 1 ? 'repo' : 'repos'}
                          </span>
                        </div>
                        <div className="wg-bar">
                          <div className="wg-bar__fill" style={{ width: `${(l.count / max) * 100}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            <section className="wg-panel">
              <h2 className="wg-panel__title">Recent Public Commit Whispers</h2>
              <div className="wg-rows">
                {data.sampleMessages.length === 0 ? (
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                    GitHub returned no recent public PushEvent commit messages (fallback used repo timestamps).
                  </span>
                ) : (
                  data.sampleMessages.map((msg, i) => (
                    <div key={i} className="wg-marginalia">
                      “{msg}”
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      )}

      {toast && <div className="wg-toast">{toast}</div>}
    </main>
  );
}
