'use client';

import Link from 'next/link';
import { Moon, type MoonMarker } from './Moon';

const ORBIT_NODES: MoonMarker[] = [
  { angle: -0.45, color: '#cfeaff', size: 1.5 },
  { angle: 1.1, color: '#9ee5c3', size: 1.2 },
  { angle: 2.6, color: '#ffd27d', size: 1.4 },
  { angle: 4.3, color: '#ff8b7b', size: 1.3 },
];

export function LoginView({
  oauthReady,
  error,
}: {
  oauthReady: boolean;
  error: string | null;
}) {
  const errorMsg =
    error === 'unconfigured'
      ? 'GitHub OAuth keys are not set in .env.local yet. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to enable real OAuth—or enter Explorer Mode right now.'
      : error === 'state'
        ? 'OAuth security state expired. Please try signing in again.'
        : error
          ? 'GitHub sign-in could not be completed. Please try again.'
          : null;

  return (
    <main className="auth-shell">
      <section className="auth-visual auth-bookplate">
        <div className="auth-reticle-meta">
          <span>Wildgate · Identity</span>
          <span>Scope: read:user</span>
        </div>

        <div className="auth-visual__moon">
          <Moon variant="full" markers={ORBIT_NODES} pointerLight={true} introAssemble={true} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="auth-reticle-meta" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
            <span>Lat 00.0°</span>
            <span>Mode: Readonly</span>
            <span>Obs-01</span>
          </div>
          <h2 style={{ margin: '4px 0 0', fontSize: '1.65rem', fontWeight: 400, letterSpacing: '-0.02em' }}>
            One calm workspace for all eleven forensic lenses.
          </h2>
          <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.6, color: 'var(--text-muted)' }}>
            Inspect your commit chronotype, map high-churn landmines, audit latency, scan raw diffs
            locally, and export review-ready reports in seconds.
          </p>
        </div>
      </section>

      <section className="auth-card-wrap lp-enter lp-enter--2">
        <div className="auth-card wg-glass">
          <div>
            <span className="lp-kicker">Sign in</span>
            <h1 style={{ margin: '10px 0 8px', fontSize: '1.9rem', letterSpacing: '-0.035em' }}>
              Continue to Wildgate
            </h1>
            <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.55, color: 'var(--text-muted)' }}>
              Connect your GitHub account to load your repositories directly into the orbital
              dashboard.
            </p>
          </div>

          {errorMsg && (
            <div className="wg-roast wg-roast--amber" style={{ fontSize: '0.82rem' }}>
              {errorMsg}
            </div>
          )}

          <a href="/api/auth/github" className="auth-github-btn lp-sheen-btn">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.02 1.75 2.68 1.24 3.33.95.1-.74.4-1.24.72-1.52-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.95 10.95 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
            </svg>
            <span>Continue with GitHub</span>
          </a>

          {!oauthReady && !error && (
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              Local setup: add <code>GITHUB_CLIENT_ID</code>, <code>GITHUB_CLIENT_SECRET</code>, and{' '}
              <code>AUTH_SECRET</code> to <code>.env.local</code> for live GitHub OAuth (callback:{' '}
              <code>/api/auth/callback</code>).
            </div>
          )}

          <div className="auth-divider">or</div>

          <Link href="/dashboard" className="wg-btn" style={{ width: '100%', height: 44 }}>
            Enter Dashboard in Explorer Mode &rarr;
          </Link>

          <div className="auth-perks">
            <span>✓ Read-only <code>read:user</code> scope — never writes to your repos</span>
            <span>✓ Raw diffs &amp; crash logs stay strictly in your browser</span>
            <span>✓ Signed <code>HttpOnly</code> session cookie, one-click sign out</span>
          </div>

          <Link href="/" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
            &larr; Back to landing page
          </Link>
        </div>
      </section>
    </main>
  );
}
