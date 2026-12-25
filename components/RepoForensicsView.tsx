'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { RepoForensicsReport } from '@/lib/github';
import { downloadSvgCard } from '@/lib/cardExport';
import { Moon, type MoonMarker } from './Moon';

type RepoTab = 'blast' | 'graveyard' | 'bus' | 'tarot';

const TABS: Array<{ id: RepoTab; num: string; label: string }> = [
  { id: 'blast', num: '02', label: 'Blast Radius' },
  { id: 'graveyard', num: '03', label: 'Graveyard' },
  { id: 'bus', num: '05', label: 'Bus Factor' },
  { id: 'tarot', num: '06', label: 'Commit Tarot' },
];

export function RepoForensicsView({
  initialTab,
  initialSlug,
  data,
  error,
}: {
  initialTab: RepoTab;
  initialSlug: string;
  data: RepoForensicsReport | null;
  error: string | null;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<RepoTab>(initialTab);
  const [slug, setSlug] = useState(initialSlug);
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 2400);
  };

  const markers = useMemo<MoonMarker[]>(() => {
    if (!data) return [];
    if (tab === 'blast') {
      return data.blastRadius.hotFiles.map((f, i) => ({
        angle: (i / Math.max(1, data.blastRadius.hotFiles.length)) * Math.PI * 2,
        color: i < 2 ? '#ff8b7b' : i < 5 ? '#ffd27d' : '#cfeaff',
        size: 0.75 + Math.min(1.3, f.touches * 0.25),
      }));
    }
    if (tab === 'bus') {
      return data.busFactor.contributors.map((c, i) => ({
        angle: (i / Math.max(1, data.busFactor.contributors.length)) * Math.PI * 2,
        color: i === 0 && data.busFactor.score <= 1 ? '#ff8b7b' : '#cfeaff',
        size: 0.7 + (c.sharePct / 100) * 2.2,
      }));
    }
    if (tab === 'graveyard') {
      const color =
        data.graveyard.status === 'Alive'
          ? '#9ee5c3'
          : data.graveyard.status === 'Comatose'
            ? '#ffd27d'
            : '#ff8b7b';
      return [
        { angle: -0.4, color, size: 1.8 },
        { angle: 1.9, color, size: 1.0 },
        { angle: 4.1, color, size: 0.9 },
      ];
    }
    return [
      { angle: -0.5, color: '#cfeaff', size: 1.3 },
      { angle: 1.6, color: '#ffd27d', size: 1.3 },
      { angle: 3.7, color: '#ff8b7b', size: 1.3 },
    ];
  }, [data, tab]);

  const handleLoad = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = slug.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '');
    const parts = cleaned.split('/').filter(Boolean);
    if (parts.length >= 2) {
      router.push(`/repo/${encodeURIComponent(parts[0])}/${encodeURIComponent(parts[1])}?tab=${tab}`);
    }
  };

  return (
    <main className="wg-page">
      <div className="wg-panel">
        <div className="wg-inline-form">
          <form onSubmit={handleLoad} className="wg-inline-form" style={{ flex: 1 }}>
            <input
              className="wg-input"
              placeholder="owner/repo (e.g. vercel/next.js, facebook/create-react-app)"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
            <button type="submit" className="wg-btn wg-btn--primary">
              Run forensics
            </button>
          </form>
          {data && (
            <>
              <Link
                href={`/war?a=${encodeURIComponent(data.repo.full_name)}&b=oven-sh/bun`}
                className="wg-btn wg-btn--sm"
              >
                Orbit War
              </Link>
              <button
                type="button"
                className="wg-btn wg-btn--sm"
                onClick={() => {
                  downloadSvgCard({
                    filename: `wildgate-${data.repo.full_name.replace('/', '-')}-${tab}.svg`,
                    eyebrow: `${tab} · ${data.repo.full_name}`,
                    title:
                      tab === 'graveyard'
                        ? data.graveyard.status
                        : tab === 'bus'
                          ? `Bus Factor ${data.busFactor.score}`
                          : tab === 'blast'
                            ? `Landmine ${data.blastRadius.landmineScore}/100`
                            : 'Commit Tarot Spread',
                    stat:
                      tab === 'graveyard'
                        ? `${data.graveyard.daysSincePush}d quiet`
                        : tab === 'bus'
                          ? data.busFactor.riskLabel
                          : tab === 'blast'
                            ? `${data.blastRadius.hotFiles.length} hotspots`
                            : `${data.commitCount} commits`,
                    subtitle: data.graveyard.causeOfDeath,
                    quote:
                      tab === 'graveyard'
                        ? data.graveyard.lastWords
                        : tab === 'bus'
                          ? data.busFactor.roast
                          : data.blastRadius.roast,
                    accent: tab === 'graveyard' && data.graveyard.status !== 'Alive' ? '#ff8b7b' : '#cfeaff',
                  });
                  notify('SVG forensic card downloaded.');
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
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="wg-badge wg-badge--phosphor">Repo Forensics Hub</span>
                {data.repo.language && <span className="wg-badge">{data.repo.language}</span>}
                <span
                  className={`wg-badge wg-badge--${
                    data.graveyard.status === 'Alive'
                      ? 'mint'
                      : data.graveyard.status === 'Comatose'
                        ? 'amber'
                        : 'coral'
                  }`}
                >
                  {data.graveyard.status}
                </span>
              </div>
              <h1 className="wg-page__title">{data.repo.full_name}</h1>
              <p className="wg-page__sub">
                {data.repo.description ?? 'No description provided. Living dangerously.'}
              </p>

              <div className="wg-tabs" style={{ marginTop: 18 }}>
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`wg-tab${tab === t.id ? ' wg-tab--active' : ''}`}
                    onClick={() => setTab(t.id)}
                  >
                    <span style={{ fontFamily: 'var(--mono)', opacity: 0.6, marginRight: 6 }}>
                      {t.num}
                    </span>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="wl-moon-inline">
              <Moon
                variant="full"
                markers={markers}
                alert={
                  (tab === 'bus' && data.busFactor.score <= 1) ||
                  (tab === 'graveyard' && data.graveyard.status === 'Flatlined')
                }
              />
            </div>
          </section>

          <section className="wg-stats">
            <div className="wg-stat">
              <span className="wg-stat__label">Stars</span>
              <span className="wg-stat__value">{data.repo.stargazers_count.toLocaleString()}</span>
              <span className="wg-stat__hint">{data.repo.forks_count.toLocaleString()} forks</span>
            </div>
            <div className="wg-stat">
              <span className="wg-stat__label">Open Issues</span>
              <span className="wg-stat__value">{data.repo.open_issues_count.toLocaleString()}</span>
              <span className="wg-stat__hint">Default branch: {data.repo.default_branch}</span>
            </div>
            <div className="wg-stat">
              <span className="wg-stat__label">Bus Factor</span>
              <span className="wg-stat__value">{data.busFactor.score}</span>
              <span className="wg-stat__hint">{data.busFactor.riskLabel} ownership</span>
            </div>
            <div className="wg-stat">
              <span className="wg-stat__label">Last Pulse</span>
              <span className="wg-stat__value">
                {data.graveyard.daysSincePush === 0 ? 'Today' : `${data.graveyard.daysSincePush}d`}
              </span>
              <span className="wg-stat__hint">{data.commitCount} recent commits read</span>
            </div>
          </section>

          {tab === 'blast' && (
            <div className="wg-two-col">
              <section className="wg-panel">
                <div className="wg-panel__head">
                  <h2 className="wg-panel__title">02 · Blast Radius Hotspots</h2>
                  <span className="wg-badge wg-badge--coral">
                    Landmine {data.blastRadius.landmineScore}/100
                  </span>
                </div>
                <div className="wg-roast wg-roast--coral">{data.blastRadius.roast}</div>
                <div className="wg-rows">
                  {data.blastRadius.hotFiles.length === 0 ? (
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                      No file churn stats returned for recent commits.
                    </span>
                  ) : (
                    data.blastRadius.hotFiles.map((f) => (
                      <div key={f.path} className="wg-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                          <span className="wg-row__mono" style={{ color: 'var(--phosphor)' }}>
                            {f.path}
                          </span>
                          <span className="wg-badge wg-badge--amber">{f.touches} touches</span>
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          +{f.additions} / -{f.deletions} · “{f.lastMessage}”
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="wg-panel">
                <h2 className="wg-panel__title">Co-Change Pairs (“If you touch X, check Y”)</h2>
                <div className="wg-rows">
                  {data.blastRadius.coChanges.length === 0 ? (
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                      No repeated file couples detected inside the sampled 12 commits.
                    </span>
                  ) : (
                    data.blastRadius.coChanges.map((p, i) => (
                      <div key={i} className="wg-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                          <span className="wg-row__mono">{p.a}</span>
                          <span className="wg-badge wg-badge--coral">{p.together}× together</span>
                        </div>
                        <span className="wg-row__mono" style={{ color: 'var(--text-muted)' }}>
                          ↔ {p.b}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          )}

          {tab === 'graveyard' && (
            <section className="wg-panel">
              <div className="wg-panel__head">
                <h2 className="wg-panel__title">03 · Forensic Death Certificate</h2>
                <span className="wg-badge wg-badge--amber">
                  Revival odds: {data.graveyard.revivalOdds}%
                </span>
              </div>
              <div className={`wg-roast${data.graveyard.status === 'Alive' ? ' wg-roast--mint' : ' wg-roast--coral'}`}>
                {data.graveyard.roast}
              </div>
              <div className="wg-two-col">
                <div className="wg-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                  <span className="wg-stat__label">Cause of Death</span>
                  <strong style={{ fontSize: '1.1rem' }}>{data.graveyard.causeOfDeath}</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Born {new Date(data.repo.created_at).toLocaleDateString()} · Last heartbeat{' '}
                    {new Date(data.repo.pushed_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="wg-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                  <span className="wg-stat__label">Final Words (by @{data.graveyard.lastAuthor})</span>
                  <span className="wg-row__mono" style={{ color: 'var(--phosphor)' }}>
                    “{data.graveyard.lastWords}”
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="wg-btn wg-btn--sm"
                style={{ width: 'fit-content' }}
                onClick={async () => {
                  const md = `### Tombstone: ${data.repo.full_name}\n- **Status:** ${data.graveyard.status}\n- **Cause:** ${data.graveyard.causeOfDeath}\n- **Last words:** "${data.graveyard.lastWords}"\n- **Days silent:** ${data.graveyard.daysSincePush}`;
                  await navigator.clipboard.writeText(md);
                  notify('Death certificate markdown copied.');
                }}
              >
                Copy Tombstone Markdown
              </button>
            </section>
          )}

          {tab === 'bus' && (
            <section className="wg-panel">
              <div className="wg-panel__head">
                <h2 className="wg-panel__title">05 · Bus Factor &amp; Hostage Risk</h2>
                <span
                  className={`wg-badge wg-badge--${
                    data.busFactor.score <= 1 ? 'coral' : data.busFactor.score === 2 ? 'amber' : 'mint'
                  }`}
                >
                  Score: {data.busFactor.score} ({data.busFactor.riskLabel})
                </span>
              </div>
              <div className={`wg-roast${data.busFactor.score <= 1 ? ' wg-roast--coral' : ''}`}>
                {data.busFactor.roast}
              </div>
              <div className="wg-rows">
                {data.busFactor.contributors.map((c) => (
                  <div key={c.login} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem' }}>
                      <span>@{c.login}</span>
                      <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>
                        {c.commits} commits · {c.sharePct}%
                      </span>
                    </div>
                    <div className="wg-bar">
                      <div
                        className={`wg-bar__fill${c.sharePct >= 50 ? ' wg-bar__fill--coral' : ''}`}
                        style={{ width: `${c.sharePct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="wg-btn wg-btn--sm"
                style={{ width: 'fit-content' }}
                onClick={async () => {
                  const badge = `![Bus Factor](https://img.shields.io/badge/bus%20factor-${data.busFactor.score}-${data.busFactor.score <= 1 ? 'ff6b6b' : '86efac'})`;
                  await navigator.clipboard.writeText(badge);
                  notify('README warning badge copied.');
                }}
              >
                Copy README Badge
              </button>
            </section>
          )}

          {tab === 'tarot' && (
            <section className="wg-panel">
              <div className="wg-panel__head">
                <h2 className="wg-panel__title">06 · Commit Tarot Spread</h2>
                <button
                  type="button"
                  className="wg-btn wg-btn--sm"
                  onClick={() => setFlipped({ 0: true, 1: true, 2: true })}
                >
                  Reveal all cards
                </button>
              </div>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                Click each card to flip it. Every omen is anchored to a real commit message from{' '}
                <code>{data.repo.full_name}</code>.
              </p>

              <div className="wg-tarot-grid">
                {data.tarot.map((card, idx) => {
                  const isFlipped = Boolean(flipped[idx]);
                  return (
                    <div
                      key={card.position}
                      className={`wg-tarot-card${isFlipped ? ' wg-tarot-card--flipped' : ''}`}
                      onClick={() => setFlipped((p) => ({ ...p, [idx]: !p[idx] }))}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setFlipped((p) => ({ ...p, [idx]: !p[idx] }));
                        }
                      }}
                    >
                      <div className="wg-tarot-inner">
                        <div className="wg-tarot-face wg-tarot-back">
                          <span className="wg-badge wg-badge--phosphor">{card.position}</span>
                          <div style={{ fontSize: '1.8rem', color: 'var(--phosphor)' }}>☽</div>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            Click to reveal omen
                          </span>
                        </div>
                        <div className="wg-tarot-face wg-tarot-front">
                          <div>
                            <span className="wg-badge wg-badge--amber">{card.position}</span>
                            <h3 style={{ margin: '12px 0 8px', fontSize: '1.25rem' }}>{card.card}</h3>
                            <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.55, color: 'var(--text-secondary)' }}>
                              {card.meaning}
                            </p>
                          </div>
                          <div className="wg-tarot-quote">“{card.evidence}”</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {toast && <div className="wg-toast">{toast}</div>}
    </main>
  );
}
