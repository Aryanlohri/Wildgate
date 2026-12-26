'use client';
import {SecurityPanel} from './SecurityPanel';
import {Glyph,MapButton} from './Instruments';
import {validPair} from '@/lib/validation';
import {notify,copy} from '@/lib/feedback';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { detectIntent, MODULES } from '@/lib/router';
import { clearHistory, readHistory, type HistoryEntry } from '@/lib/history';
import { useTone } from './ToneContext';
import { Moon } from './Moon';

export type DashboardRepo = {
  full_name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  pushed_at: string;
};

const WINGS = [
  'GitHub Intelligence',
  'Live Web Probe',
  'Code & Diff',
  'Arena',
] as const;

export function DashboardView({
  user,
  repos,
  rateLimit,
}: {
  user: { login: string; name: string | null; avatar_url: string } | null;
  repos: DashboardRepo[];
  rateLimit: { remaining: number; limit: number } | null;
}) {
  const router = useRouter();
  const { tone, setTone } = useTone();
  const [query, setQuery] = useState('');
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [watchInput, setWatchInput] = useState('');

  const copyWeeklyDigest = async () => {
    const items = history.length > 0 ? history.slice(0, 6) : repos.slice(0, 6).map((r) => ({
      label: r.full_name,
      metric: `★ ${r.stargazers_count.toLocaleString('en-US')}`,
      href: `/repo/${r.full_name}`,
    }));
    const lines = [
      `*Vesper — Weekly Repo Pulse Digest*`,
      ``,
      ...items.map((it) => `• *${it.label}* — ${it.metric ?? 'Checked'} (${window.location.origin}${it.href})`),
      ``,
      watchlist.length ? `Pinned watchlist: ${watchlist.join(', ')}` : '',
    ].filter(Boolean);
    if(!await copy(lines.join('\n')))return;
    notify('Repository digest copied.');
  };

  useEffect(() => {
    try {
      const savedWatch = JSON.parse(localStorage.getItem('wg:watchlist') || '[]');
      if (Array.isArray(savedWatch)) {
        setWatchlist(
          savedWatch.filter((w): w is string => typeof w === 'string' && validPair(w)).slice(0, 8),
        );
      }
    } catch {
      // Ignore storage failure
    }
    const sync=()=>setHistory(readHistory());sync();window.addEventListener("wg-history",sync);return()=>window.removeEventListener("wg-history",sync);
  }, []);

  const toggleTone = (next: 'executive' | 'wit') => setTone(next);

  const addWatch = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = watchInput.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '');
    if(!validPair(clean)){notify('Use owner/repository to pin a project.');return}
    const next = [clean, ...watchlist.filter((w) => w !== clean)].slice(0, 8);
    setWatchlist(next);
    setWatchInput('');notify('Repository pinned');
    try {
      localStorage.setItem('wg:watchlist', JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const removeWatch = (item: string) => {
    const next = watchlist.filter((w) => w !== item);
    notify('Pin removed',()=>setWatchlist(list=>{const restored=[item,...list.filter(w=>w!==item)].slice(0,8);localStorage.setItem('wg:watchlist',JSON.stringify(restored));return restored}));
    setWatchlist(next);
    try {
      localStorage.setItem('wg:watchlist', JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const intent = useMemo(() => detectIntent(query), [query]);

  const handleOmni = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intent) return;
    if (intent.storageKey) {
      try {
        sessionStorage.setItem(intent.storageKey, query);
      } catch {
        // Ignore
      }
    }
    router.push(intent.href);
  };

  return (
    <main className="dash-shell">
      {/* Workspace Header */}
      <header className="dash-header">
        <div className="dash-user">
          {user ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.avatar_url} alt={user.login} className="dash-avatar" />
          ) : (
            <div className="dash-avatar" aria-hidden="true">V</div>
          )}
          <div>
            <h1 style={{ margin: 0, fontSize: '1.35rem', letterSpacing: '-0.025em' }}>
              {user ? `Welcome back, @${user.login}` : 'Explorer Dashboard'}
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {user
                ? tone === 'executive'
                  ? 'Authenticated GitHub session active. Select a repository or launch a diagnostic.'
                  : 'GitHub connected. Let’s see which repo has been living dangerously.'
                : tone === 'executive'
                  ? 'Explore public projects or sign in to see your recent repositories.'
                  : 'Running in Explorer Mode—all 11 lenses unlocked, zero excuses.'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="wg-btn wg-btn--sm" onClick={copyWeeklyDigest}>
            Copy Slack Digest
          </button>
          {rateLimit && (
            <span className="wg-badge wg-badge--phosphor" style={{ fontFamily: 'var(--mono)' }}>
              GitHub API {rateLimit.remaining}/{rateLimit.limit}
            </span>
          )}

          <div className="wg-tabs" role="group" aria-label="Voice mode">
            <button
              type="button"
              className={`wg-tab${tone === 'executive' ? ' wg-tab--active' : ''}`}
              onClick={() => toggleTone('executive')}
            >
              Executive
            </button>
            <button
              type="button"
              className={`wg-tab${tone === 'wit' ? ' wg-tab--active' : ''}`}
              onClick={() => toggleTone('wit')}
            >
              Dry Wit
            </button>
          </div>

          {user&&<SecurityPanel/>}
          {user ? (
            <form method="post" action="/api/auth/logout"><button type="submit" className="wg-btn wg-btn--sm wg-btn--ghost">
              Sign out
            </button></form>
          ) : (
            <Link prefetch={false} href="/login" className="wg-btn wg-btn--sm wg-btn--primary">
              Sign in with GitHub
            </Link>
          )}
        </div>
      </header>

      {/* Command Bar + Orbital Status */}
      <section className="dash-hero-grid">
        <div className="wg-panel" style={{ justifyContent: 'space-between' }}>
          <div>
            <span className="lp-kicker">Universal Diagnostic Bar</span>
            <h2 style={{ margin: '8px 0 6px', fontSize: '1.3rem', letterSpacing: '-0.02em' }}>
              Launch any investigation
            </h2>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Paste a GitHub username, <code>owner/repo</code>, <code>a vs b</code>, URL, PR link,
              raw <code>git diff</code>, or stack trace.
            </p>
          </div>

          <form onSubmit={handleOmni} className="wg-inline-form">
            <input
              className="wg-input"
              placeholder="e.g. vercel/next.js, torvalds, https://github.com, bun vs deno..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onPaste={(event) => {
                const raw=event.clipboardData.getData('text');
                if(detectIntent(raw)?.storageKey){event.preventDefault();setQuery(raw)}
              }}
            />
            <button type="submit" className="wg-btn wg-btn--primary" disabled={!intent}>
              {intent ? `Open ${intent.label}` : 'Launch'}
            </button>
          </form>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            {intent ? (
              <>
                <span className="wg-badge wg-badge--phosphor">{intent.wing}</span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{intent.hint}</span>
              </>
            ) : (
              <>
                <Link prefetch={false} href="/night-watch/torvalds" className="wg-chip">Night Watch: @torvalds</Link>
                <Link prefetch={false} href="/org/vercel" className="wg-chip">Org Matrix: vercel</Link>
                <Link prefetch={false} href="/war?a=oven-sh/bun&b=denoland/deno" className="wg-chip">bun vs deno</Link>
                <Link prefetch={false} href="/dark-matter?url=https%3A%2F%2Fgithub.com" className="wg-chip">Probe github.com</Link>
                <Link prefetch={false} href="/arena" className="wg-chip">Play Zero-Day Orbit</Link>
              </>
            )}
          </div>
        </div>

        <div className="wg-panel" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <div style={{ width: 150 }} className="wl-moon-inline">
            <Moon variant="full" pointerLight={true} />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: '0.72rem', color: 'var(--phosphor)', letterSpacing: '0.14em' }}>
              <MapButton/>
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
              11 instruments · Ctrl / ⌘ K
            </div>
          </div>
        </div>
      </section>

      {/* Repositories & Saved Watchlist */}
      <section className="wg-panel">
        <div className="wg-panel__head">
          <h2 className="wg-panel__title">
            {user ? 'Your Recent Repositories' : 'Featured Repositories & Watchlist'}
          </h2>
          <form onSubmit={addWatch} style={{ display: 'flex', gap: 8 }}>
            <input
              className="wg-input"
              style={{ width: 210, padding: '6px 10px', fontSize: '0.8rem' }}
              placeholder="Pin owner/repo..."
              value={watchInput}
              onChange={(e) => setWatchInput(e.target.value)}
            />
            <button type="submit" className="wg-btn wg-btn--sm">
              Pin
            </button>
          </form>
        </div>

        {watchlist.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {watchlist.map((w) => {
              const [owner, repo] = w.split('/');
              return (
              <span key={w} className="wg-chip">
                <Link prefetch={false} href={`/repo/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`}>{w}</Link>
                <button
                  type="button"
                  onClick={() => removeWatch(w)}
                  style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
                  aria-label={`Remove ${w}`}
                >
                  ×
                </button>
              </span>
              );
            })}
          </div>
        )}

        <div className="dash-repo-grid">
          {repos.map((r) => (
            <Link prefetch={false} key={r.full_name} href={`/repo/${r.full_name}`} className="dash-repo-open">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                  <strong style={{ fontSize: '1.05rem', color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {r.full_name}
                  </strong>
                  {r.language && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontFamily: 'var(--mono)', color: 'var(--text-muted)' }}>
                      <span className="dash-lang-dot" aria-hidden="true" />
                      {r.language}
                    </span>
                  )}
                </div>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {r.description?.slice(0, 92) || 'No description provided.'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-quiet)', fontFamily: 'var(--mono)' }}>
                <span>★ {r.stargazers_count.toLocaleString('en-US')}</span>
                <span style={{ color: 'var(--phosphor)' }}>Inspect &rarr;</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Investigations History */}
      {history.length > 0 && (
        <section className="wg-panel">
          <div className="wg-panel__head">
            <h2 className="wg-panel__title">Recent Investigations</h2>
            <button
              type="button"
              className="wg-btn wg-btn--sm wg-btn--ghost"
              onClick={() => {
                clearHistory();
                setHistory([]);
              }}
            >
              Clear history
            </button>
          </div>
          <div className="dash-ledger">
            {history.slice(0, 6).map((h) => (
              <Link prefetch={false} key={h.id} href={h.href} className="dash-ledger__row">
                <strong style={{ fontFamily: 'var(--font-heading)', fontWeight: 400, fontSize: '1.08rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {h.label}
                </strong>
                <span className="dash-ledger__metric" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>
                  {h.metric ?? 'Checked'}
                </span>
                <span className="wg-badge" style={{ justifyContent: 'center' }}>{h.kind}</span>
                <span style={{ color: 'var(--phosphor)', textAlign: 'right' }}>&rarr;</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Complete 11-Module Directory */}
      {WINGS.map((wing) => {
        const items = MODULES.filter((m) => m.wing === wing);
        return (
          <section key={wing} className="wg-wing" style={{ marginBottom: 16 }}>
            <div className="wg-wing__head">
              <h2 className="wg-wing__title">{wing}</h2>
              <span className="wg-wing__count">{String(items.length).padStart(2, '0')} modules</span>
            </div>
            <div className={`wg-grid${items.length <= 2 ? ' wg-grid--2' : ''}`}>
              {items.map((m) => (
                <Link prefetch={false} key={m.id} href={m.href} className="wg-module-card">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="wg-module-card__top">
                      <Glyph number={m.number}/><span className="wg-module-card__num">{m.number}</span>
                      <span className={`wg-badge wg-badge--${m.accent}`}>{m.sampleLabel}</span>
                    </div>
                    <h3 className="wg-module-card__name">{m.name}</h3>
                    <p className="wg-module-card__desc">{m.tagline}</p>
                  </div>
                  <div className="wg-module-card__foot">
                    <span>Launch</span>
                    <span>&rarr;</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
