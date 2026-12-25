'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { RepoForensicsReport } from '@/lib/github';
import { downloadSvgCard } from '@/lib/cardExport';
import { recordHistory } from '@/lib/history';
import { playTick } from '@/lib/sound';
import { useTone } from './ToneContext';
import { ActivityStrip } from './ActivityStrip';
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
  const { tone, toggleTone } = useTone();
  const [tab, setTab] = useState<RepoTab>(initialTab);
  const [slug, setSlug] = useState(initialSlug);
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  const [showFormula, setShowFormula] = useState(false);
  const [drift, setDrift] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 2500);
  };

  // Persist visit history + compute drift delta against previous inspection
  useEffect(() => {
    if (!data) return;
    const { previous } = recordHistory({
      id: `repo:${data.repo.full_name}`,
      kind: 'repo',
      label: data.repo.full_name,
      href: `/repo/${data.repo.full_name}`,
      metric: `Grade ${data.readiness.grade} · Bus ${data.busFactor.score}`,
      numeric: {
        busFactor: data.busFactor.score,
        landmine: data.blastRadius.landmineScore,
        gradeScore: data.readiness.score,
      },
    });
    if (previous?.numeric) {
      const notes: string[] = [];
      if (
        previous.numeric.gradeScore !== undefined &&
        previous.numeric.gradeScore !== data.readiness.score
      ) {
        const diff = data.readiness.score - previous.numeric.gradeScore;
        notes.push(`Readiness ${diff > 0 ? `+${diff}` : diff}`);
      }
      if (
        previous.numeric.busFactor !== undefined &&
        previous.numeric.busFactor !== data.busFactor.score
      ) {
        notes.push(`Bus Factor ${previous.numeric.busFactor} → ${data.busFactor.score}`);
      }
      if (
        previous.numeric.landmine !== undefined &&
        previous.numeric.landmine !== data.blastRadius.landmineScore
      ) {
        const diff = data.blastRadius.landmineScore - previous.numeric.landmine;
        notes.push(`Landmine ${diff > 0 ? `+${diff}` : diff}`);
      }
      setDrift(notes.length > 0 ? `Since last inspection: ${notes.join(' · ')}` : null);
    }
  }, [data]);

  const markers = useMemo<MoonMarker[]>(() => {
    if (!data) return [];
    if (tab === 'blast') {
      return data.blastRadius.hotFiles.map((f, i) => ({
        angle: (i / Math.max(1, data.blastRadius.hotFiles.length)) * Math.PI * 2,
        color: i < 2 ? '#e57a6e' : i < 5 ? '#e6dfd5' : '#ece8e1',
        size: 0.75 + Math.min(1.3, f.touches * 0.25),
        label: `${f.path.split('/').pop()} · ${f.touches} touches`,
      }));
    }
    if (tab === 'bus') {
      return data.busFactor.contributors.map((c, i) => ({
        angle: (i / Math.max(1, data.busFactor.contributors.length)) * Math.PI * 2,
        color: i === 0 && data.busFactor.score <= 1 ? '#e57a6e' : '#ece8e1',
        size: 0.7 + (c.sharePct / 100) * 2.2,
        label: `@${c.login} · ${c.sharePct}%`,
      }));
    }
    if (tab === 'graveyard') {
      const color = data.graveyard.status === 'Alive' ? '#c2d4c4' : '#e57a6e';
      return [
        { angle: -0.4, color, size: 1.8, label: `${data.graveyard.status} · ${data.graveyard.daysSincePush}d` },
        { angle: 1.9, color, size: 1.0, label: `Revival odds ${data.graveyard.revivalOdds}%` },
        { angle: 4.1, color, size: 0.9, label: `${data.repo.open_issues_count} open issues` },
      ];
    }
    return [
      { angle: -0.5, color: '#ece8e1', size: 1.3, label: `Past: ${data.tarot[0]?.card}` },
      { angle: 1.6, color: '#e6dfd5', size: 1.3, label: `Present: ${data.tarot[1]?.card}` },
      { angle: 3.7, color: '#e57a6e', size: 1.3, label: `Future: ${data.tarot[2]?.card}` },
    ];
  }, [data, tab]);

  const handleTab = (next: RepoTab) => {
    setTab(next);
    playTick(640, 0.03, 0.02);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', next);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const handleLoad = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = slug.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '');
    const parts = cleaned.split('/').filter(Boolean);
    if (parts.length >= 2) {
      router.push(`/repo/${encodeURIComponent(parts[0])}/${encodeURIComponent(parts[1])}?tab=${tab}`);
    }
  };

  const copyFullDossier = async () => {
    if (!data) return;
    const md = [
      `# Wildgate Dossier: ${data.repo.full_name}`,
      `- **Readiness Grade:** ${data.readiness.grade} (${data.readiness.score}/100)`,
      `- **Status:** ${data.graveyard.status} (${data.graveyard.daysSincePush}d since last push)`,
      `- **Bus Factor:** ${data.busFactor.score} (${data.busFactor.riskLabel})`,
      `- **Landmine Index:** ${data.blastRadius.landmineScore}/100`,
      `- **GitHub:** ${data.repo.html_url}`,
      ``,
      `## Score Breakdown`,
      ...data.readiness.formula.map((f) => `- **${f.factor}** (${f.weight}): ${f.score}/100 — ${f.note}`),
      ``,
      `## Top Hot Files`,
      ...data.blastRadius.hotFiles.map((f) => `- \`${f.path}\` (${f.touches} touches, +${f.additions}/-${f.deletions})`),
      ``,
      `## Key Contributors`,
      ...data.busFactor.contributors.slice(0, 6).map((c) => `- @${c.login}: ${c.commits} commits (${c.sharePct}%)`),
      ``,
      `## README Badge`,
      `![Wildgate Grade](${window.location.origin}/api/badge/${data.repo.full_name}?metric=grade)`,
    ].join('\n');
    await navigator.clipboard.writeText(md);
    notify('Full dossier Markdown copied.');
  };

  const copyReadmeBadge = async () => {
    if (!data) return;
    const snippet = `[![Wildgate Grade](${window.location.origin}/api/badge/${data.repo.full_name}?metric=grade)](${window.location.origin}/repo/${data.repo.full_name})`;
    await navigator.clipboard.writeText(snippet);
    notify('Live README.md badge snippet copied.');
  };

  return (
    <main className="wg-page">
      <div className="wg-panel no-print">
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
              <button type="button" className="wg-btn wg-btn--sm" onClick={toggleTone}>
                Tone: {tone === 'executive' ? 'Executive' : 'Dry Wit'}
              </button>
              <button type="button" className="wg-btn wg-btn--sm" onClick={copyReadmeBadge}>
                README Badge
              </button>
              <button type="button" className="wg-btn wg-btn--sm" onClick={copyFullDossier}>
                Export Dossier
              </button>
              <button type="button" className="wg-btn wg-btn--sm" onClick={() => window.print()}>
                Print PDF
              </button>
              <button
                type="button"
                className="wg-btn wg-btn--sm"
                onClick={() => {
                  downloadSvgCard({
                    filename: `wildgate-${data.repo.full_name.replace('/', '-')}-${tab}.svg`,
                    eyebrow: `${tab} · ${data.repo.full_name}`,
                    title: `Grade ${data.readiness.grade} · ${data.readiness.score}/100`,
                    stat:
                      tab === 'graveyard'
                        ? data.graveyard.status
                        : tab === 'bus'
                          ? `Bus Factor ${data.busFactor.score}`
                          : tab === 'blast'
                            ? `Landmine ${data.blastRadius.landmineScore}`
                            : `${data.commitCount} commits`,
                    subtitle: data.graveyard.causeOfDeath,
                    quote: data.graveyard.lastWords,
                    accent: data.readiness.score < 60 ? '#e57a6e' : '#ece8e1',
                  });
                  notify('SVG forensic card downloaded.');
                }}
              >
                SVG Card
              </button>
            </>
          )}
        </div>
      </div>

      {error && <div className="wg-error">{error}</div>}

      {data && (
        <>
          <div className="wg-print-masthead">
            <span>Wildgate · Engineering Dossier</span>
            <span>{data.repo.full_name} · Grade {data.readiness.grade} ({data.readiness.score}/100)</span>
            <span>{data.repo.pushed_at.slice(0, 10)}</span>
          </div>

          {drift && (
            <div className="wg-roast" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem' }}>
              <span>{drift}</span>
              <span className="wg-badge">Drift detected</span>
            </div>
          )}

          <section className="wg-page__hero">
            <div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="wg-mono-tag">
                  <span className={`wg-mono-tag__dot${data.readiness.score < 60 ? ' wg-mono-tag__dot--risk' : ''}`} />
                  <span>Grade {data.readiness.grade} · {data.readiness.score}/100</span>
                </span>
                {data.repo.language && <span className="wg-badge">{data.repo.language}</span>}
                <span className={`wg-badge wg-badge--${data.graveyard.status === 'Alive' ? 'mint' : 'coral'}`}>
                  {data.graveyard.status}
                </span>
                {data.rateLimit && (
                  <span className="wg-badge" style={{ fontFamily: 'var(--mono)' }}>
                    API {data.rateLimit.remaining}/{data.rateLimit.limit}
                  </span>
                )}
              </div>

              <div className="wg-grade-hero">
                <span className="wg-grade-giant">{data.readiness.grade}</span>
                <div>
                  <h1 className="wg-page__title" style={{ margin: 0 }}>
                    <a href={data.repo.html_url} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                      {data.repo.full_name} <span style={{ fontSize: '0.5em', color: 'var(--text-muted)' }}>↗</span>
                    </a>
                  </h1>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    READINESS {data.readiness.score}/100 · SAMPLE: {data.commitCount} COMMITS · {data.sampledDiffs} DIFFS
                  </div>
                </div>
              </div>
              <p className="wg-page__sub">
                {data.repo.description ?? 'No description provided.'}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 18 }}>
                <div className="wg-tabs no-print">
                  {TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`wg-tab${tab === t.id ? ' wg-tab--active' : ''}`}
                      onClick={() => handleTab(t.id)}
                    >
                      <span style={{ fontFamily: 'var(--mono)', opacity: 0.6, marginRight: 6 }}>
                        {t.num}
                      </span>
                      {t.id === 'tarot' && tone === 'executive' ? 'Commit Patterns' : t.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="wg-btn wg-btn--sm wg-btn--ghost no-print"
                  onClick={() => setShowFormula((v) => !v)}
                >
                  ⓘ How grade is calculated
                </button>
              </div>
            </div>

            <div className="wl-moon-inline">
              <Moon
                variant="full"
                markers={markers}
                progress={data.readiness.score / 100}
                alert={
                  (tab === 'bus' && data.busFactor.score <= 1) ||
                  (tab === 'graveyard' && data.graveyard.status === 'Flatlined')
                }
              />
            </div>
          </section>

          {showFormula && (
            <section className="wg-panel">
              <h2 className="wg-panel__title">Transparent Readiness Grade Formula</h2>
              <div className="wg-stats">
                {data.readiness.formula.map((f) => (
                  <div key={f.factor} className="wg-stat">
                    <span className="wg-stat__label">{f.factor} ({f.weight})</span>
                    <span className="wg-stat__value">{f.score}/100</span>
                    <span className="wg-stat__hint">{f.note}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="wg-stats">
            <div className="wg-stat">
              <span className="wg-stat__label">Stars</span>
              <span className="wg-stat__value">{data.repo.stargazers_count.toLocaleString('en-US')}</span>
              <span className="wg-stat__hint">{data.repo.forks_count.toLocaleString('en-US')} forks</span>
            </div>
            <div className="wg-stat">
              <span className="wg-stat__label">Open Issues</span>
              <span className="wg-stat__value">{data.repo.open_issues_count.toLocaleString('en-US')}</span>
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

          <section className="wg-panel">
            <div className="wg-panel__head">
              <h2 className="wg-panel__title">Repository Hygiene &amp; Manifest</h2>
              <span className="wg-badge">
                {[data.hygiene.hasReadme, data.hygiene.hasLicense, data.hygiene.hasCi].filter(Boolean).length}/3 essentials
              </span>
            </div>
            <div className="wg-stats">
              <div className="wg-stat">
                <span className="wg-stat__label">README</span>
                <span className="wg-stat__value" style={{ fontSize: '1.05rem' }}>
                  {data.hygiene.hasReadme ? 'Present' : 'Missing'}
                </span>
              </div>
              <div className="wg-stat">
                <span className="wg-stat__label">License</span>
                <span className="wg-stat__value" style={{ fontSize: '1.05rem' }}>
                  {data.hygiene.licenseName ?? 'None'}
                </span>
              </div>
              <div className="wg-stat">
                <span className="wg-stat__label">GitHub Actions CI</span>
                <span className="wg-stat__value" style={{ fontSize: '1.05rem' }}>
                  {data.hygiene.hasCi ? 'Configured' : 'Not found'}
                </span>
              </div>
              <div className="wg-stat">
                <span className="wg-stat__label">package.json Deps</span>
                <span className="wg-stat__value" style={{ fontSize: '1.05rem' }}>
                  {data.hygiene.depCount !== null
                    ? `${data.hygiene.depCount} runtime / ${data.hygiene.devDepCount ?? 0} dev`
                    : 'N/A'}
                </span>
              </div>
            </div>
            {data.hygiene.advisories.length > 0 && (
              <div className="wg-rows" style={{ marginTop: 6 }}>
                <span className="wg-badge wg-badge--coral" style={{ width: 'fit-content' }}>
                  OSV.dev · {data.hygiene.advisories.length} known advisor{data.hygiene.advisories.length === 1 ? 'y' : 'ies'} found
                </span>
                {data.hygiene.advisories.map((adv) => (
                  <a
                    key={`${adv.pkg}-${adv.id}`}
                    href={`https://osv.dev/vulnerability/${adv.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="wg-evidence-row wg-evidence-row--high"
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                      <strong style={{ fontFamily: 'var(--mono)', fontSize: '0.8rem' }}>
                        {adv.pkg}@{adv.version}
                      </strong>
                      <span className="wg-badge wg-badge--coral">{adv.id} ↗</span>
                    </div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{adv.summary}</span>
                  </a>
                ))}
              </div>
            )}
          </section>

          <ActivityStrip
            label="Commit Cadence Strip (UTC)"
            hoursUtc={data.hoursUtc}
            daysUtc={data.daysUtc}
          />

          {tab === 'blast' && (
            <div className="wg-two-col">
              <section className="wg-panel">
                <div className="wg-panel__head">
                  <h2 className="wg-panel__title">02 · Blast Radius Hotspots</h2>
                  <span className="wg-badge wg-badge--coral">
                    Landmine {data.blastRadius.landmineScore}/100
                  </span>
                </div>
                <div className="wg-roast wg-roast--coral">
                  {tone === 'executive'
                    ? `Highest-churn file (${data.blastRadius.hotFiles[0]?.path ?? 'none'}) appeared across ${data.blastRadius.hotFiles[0]?.touches ?? 0} sampled commits. Hover moon markers for quick inspection.`
                    : data.blastRadius.roast}
                </div>
                <div className="wg-rows">
                  {data.blastRadius.hotFiles.length === 0 ? (
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                      No file churn stats returned for recent commits.
                    </span>
                  ) : (
                    data.blastRadius.hotFiles.map((f) => (
                      <a
                        key={f.path}
                        href={`${data.repo.html_url}/blob/${data.repo.default_branch}/${f.path}`}
                        target="_blank"
                        rel="noreferrer"
                        className="wg-row"
                        style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                          <span className="wg-row__mono" style={{ color: 'var(--phosphor)' }}>
                            {f.path} ↗
                          </span>
                          <span className="wg-badge">{f.touches} touches</span>
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          +{f.additions} / -{f.deletions} · “{f.lastMessage}”
                        </div>
                      </a>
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
                <h2 className="wg-panel__title">03 · Repository Pulse &amp; Autopsy</h2>
                <span className="wg-badge">Revival odds: {data.graveyard.revivalOdds}%</span>
              </div>
              <div className={`wg-roast${data.graveyard.status === 'Alive' ? ' wg-roast--mint' : ' wg-roast--coral'}`}>
                {tone === 'executive'
                  ? `Status: ${data.graveyard.status}. Last commit recorded ${data.graveyard.daysSincePush} day(s) ago. Classification: ${data.graveyard.causeOfDeath}.`
                  : data.graveyard.roast}
              </div>
              <div className="wg-two-col">
                <div className="wg-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                  <span className="wg-stat__label">Classification</span>
                  <strong style={{ fontSize: '1.1rem' }}>{data.graveyard.causeOfDeath}</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Created {data.repo.created_at.slice(0, 10)} · Last push {data.repo.pushed_at.slice(0, 10)}
                  </span>
                </div>
                <div className="wg-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                  <span className="wg-stat__label">
                    Latest Commit (
                    <a href={`https://github.com/${data.graveyard.lastAuthor}`} target="_blank" rel="noreferrer">
                      @{data.graveyard.lastAuthor} ↗
                    </a>
                    )
                  </span>
                  <span className="wg-row__mono" style={{ color: 'var(--phosphor)' }}>
                    “{data.graveyard.lastWords}”
                  </span>
                </div>
              </div>
            </section>
          )}

          {tab === 'bus' && (
            <section className="wg-panel">
              <div className="wg-panel__head">
                <h2 className="wg-panel__title">05 · Bus Factor &amp; Ownership Distribution</h2>
                <span className={`wg-badge wg-badge--${data.busFactor.score <= 1 ? 'coral' : 'mint'}`}>
                  Score: {data.busFactor.score} ({data.busFactor.riskLabel})
                </span>
              </div>
              <div className={`wg-roast${data.busFactor.score <= 1 ? ' wg-roast--coral' : ''}`}>
                {tone === 'executive'
                  ? `Minimum ${data.busFactor.score} contributor(s) account for at least 50% of the ${data.commitCount} sampled commits (${data.busFactor.riskLabel} concentration).`
                  : data.busFactor.roast}
              </div>
              <div className="wg-rows">
                {data.busFactor.contributors.map((c) => (
                  <a
                    key={c.login}
                    href={`https://github.com/${c.login}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem' }}>
                      <span>@{c.login} ↗</span>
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
                  </a>
                ))}
              </div>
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
              <div className="wg-tarot-grid">
                {data.tarot.map((card, idx) => {
                  const isFlipped = Boolean(flipped[idx]);
                  return (
                    <div
                      key={card.position}
                      className={`wg-tarot-card${isFlipped ? ' wg-tarot-card--flipped' : ''}`}
                      onClick={() => {
                        playTick(560 + idx * 80, 0.05, 0.025);
                        setFlipped((p) => ({ ...p, [idx]: !p[idx] }));
                      }}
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
                          <span className="wg-badge">{card.position}</span>
                          <div style={{ fontSize: '1.8rem', color: 'var(--phosphor)' }}>☽</div>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            Click to reveal omen
                          </span>
                        </div>
                        <div className="wg-tarot-face wg-tarot-front">
                          <div>
                            <span className="wg-badge">{card.position}</span>
                            <h3 style={{ margin: '12px 0 8px', fontSize: '1.3rem' }}>{card.card}</h3>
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
