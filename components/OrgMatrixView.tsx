'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

export type OrgRepoRow = {
  full_name: string;
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  archived: boolean;
  license: string | null;
  pushed_at: string;
  daysSincePush: number;
  status: 'Active' | 'Stale' | 'Archived';
};

type SortKey = 'stars' | 'issues' | 'stale' | 'name';

export function OrgMatrixView({
  org,
  rows,
  error,
}: {
  org: string;
  rows: OrgRepoRow[];
  error: string | null;
}) {
  const router = useRouter();
  const [input, setInput] = useState(org);
  const [sort, setSort] = useState<SortKey>('stars');
  const [toast, setToast] = useState<string | null>(null);

  const sorted = useMemo(() => {
    const copy = [...rows];
    if (sort === 'issues') return copy.sort((a, b) => b.open_issues_count - a.open_issues_count);
    if (sort === 'stale') return copy.sort((a, b) => b.daysSincePush - a.daysSincePush);
    if (sort === 'name') return copy.sort((a, b) => a.name.localeCompare(b.name));
    return copy.sort((a, b) => b.stargazers_count - a.stargazers_count);
  }, [rows, sort]);

  const exportCsv = () => {
    const header = 'repo,language,stars,forks,open_issues,days_since_push,license,status';
    const body = sorted.map(
      (r) =>
        `"${r.full_name}","${r.language ?? ''}",${r.stargazers_count},${r.forks_count},${r.open_issues_count},${r.daysSincePush},"${r.license ?? ''}","${r.status}"`,
    );
    const blob = new Blob([[header, ...body].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wildgate-org-${org}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToast('Organization matrix CSV exported.');
    setTimeout(() => setToast(null), 2300);
  };

  const activeCount = rows.filter((r) => r.status === 'Active').length;
  const staleCount = rows.filter((r) => r.status === 'Stale').length;
  const archivedCount = rows.filter((r) => r.status === 'Archived').length;
  const licensedCount = rows.filter((r) => Boolean(r.license)).length;

  return (
    <main className="wg-page">
      <section className="wg-panel">
        <div className="wg-inline-form">
          <form
            className="wg-inline-form"
            style={{ flex: 1 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (input.trim()) router.push(`/org/${encodeURIComponent(input.trim())}`);
            }}
          >
            <input
              className="wg-input"
              placeholder="GitHub organization (e.g. vercel, oven-sh, facebook)"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="wg-btn wg-btn--primary">
              Audit organization
            </button>
          </form>
          {rows.length > 0 && (
            <button type="button" className="wg-btn wg-btn--sm" onClick={exportCsv}>
              Export CSV
            </button>
          )}
        </div>
      </section>

      {error && <div className="wg-error">{error}</div>}

      {rows.length > 0 && (
        <>
          <section className="wg-panel">
            <span className="lp-kicker">Organization Health Matrix</span>
            <h1 className="wg-page__title" style={{ margin: '6px 0 0' }}>
              {org}
            </h1>
            <p className="wg-page__sub">
              Comparing {rows.length} recently updated public repositories side by side. Click any
              repository to open its full Wildgate Dossier.
            </p>
          </section>

          <section className="wg-stats">
            <div className="wg-stat">
              <span className="wg-stat__label">Active (&lt;90d)</span>
              <span className="wg-stat__value">{activeCount}</span>
            </div>
            <div className="wg-stat">
              <span className="wg-stat__label">Stale (90d+)</span>
              <span className="wg-stat__value">{staleCount}</span>
            </div>
            <div className="wg-stat">
              <span className="wg-stat__label">Archived</span>
              <span className="wg-stat__value">{archivedCount}</span>
            </div>
            <div className="wg-stat">
              <span className="wg-stat__label">Licensed</span>
              <span className="wg-stat__value">
                {licensedCount}/{rows.length}
              </span>
            </div>
          </section>

          <section className="wg-panel">
            <div className="wg-panel__head">
              <h2 className="wg-panel__title">Repository Matrix ({rows.length})</h2>
              <div className="wg-tabs">
                {(['stars', 'issues', 'stale', 'name'] as SortKey[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`wg-tab${sort === k ? ' wg-tab--active' : ''}`}
                    onClick={() => setSort(k)}
                  >
                    {k === 'stars' ? 'Stars' : k === 'issues' ? 'Issues' : k === 'stale' ? 'Stalest' : 'A–Z'}
                  </button>
                ))}
              </div>
            </div>

            <div className="dash-ledger">
              {sorted.map((r) => (
                <Link key={r.full_name} href={`/repo/${r.full_name}`} className="dash-ledger__row" style={{ gridTemplateColumns: 'minmax(0, 1.4fr) 110px 90px 80px 90px 84px' }}>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: '1.08rem', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.name}
                    </strong>
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.license ?? 'No license'} · {r.daysSincePush === 0 ? 'Today' : `${r.daysSincePush}d ago`}
                    </span>
                  </div>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {r.language ?? '—'}
                  </span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '0.78rem' }}>
                    ★ {r.stargazers_count.toLocaleString('en-US')}
                  </span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {r.open_issues_count} iss
                  </span>
                  <span className={`wg-badge wg-badge--${r.status === 'Active' ? 'mint' : r.status === 'Stale' ? 'amber' : 'coral'}`} style={{ justifyContent: 'center' }}>
                    {r.status}
                  </span>
                  <span style={{ textAlign: 'right', color: 'var(--phosphor)', fontSize: '0.78rem' }}>
                    Audit &rarr;
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}

      {toast && <div className="wg-toast">{toast}</div>}
    </main>
  );
}
