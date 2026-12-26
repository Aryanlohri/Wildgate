import Link from 'next/link';

export const metadata = {
  title: 'Privacy & Methodology — Vesper',
  description: 'How Vesper handles local parsing, GitHub OAuth scopes, SSRF protection, and scoring.',
};

export default function PrivacyPage() {
  return (
    <main className="wg-page" style={{ maxWidth: 820 }}>
      <section className="wg-panel" style={{ gap: 16 }}>
        <span className="lp-kicker">Transparency &amp; Security</span>
        <h1 className="wg-page__title" style={{ margin: 0 }}>
          Privacy &amp; Methodology
        </h1>
        <p className="wg-page__sub">
          Vesper is designed so sensitive code, credentials, and logs stay strictly on your
          machine whenever possible.
        </p>
      </section>

      <section className="wg-panel">
        <h2 className="wg-panel__title">1. What Stays 100% Local in Your Browser</h2>
        <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.65, color: 'var(--text-secondary)' }}>
          Raw <code>git diff</code> text pasted into <strong>PR Crime Scene</strong> and crash logs
          or stack traces pasted into <strong>Blackbox</strong> are parsed exclusively inside your
          browser. They are never transmitted to Vesper servers or stored remotely. Matched secret
          patterns (e.g. <code>sk-…</code>, <code>AKIA…</code>, <code>ghp_…</code>) are
          automatically redacted in rendered evidence, Markdown exports, and SARIF reports. Check exports before sharing. Private mode stops new investigation history and snapshots. URLs may still appear in your browser history.
        </p>
      </section>

      <section className="wg-panel">
        <h2 id="security" className="wg-panel__title">2. GitHub OAuth &amp; Session Cookies</h2>
        <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.65, color: 'var(--text-secondary)' }}>
          Sign-in uses standard CSRF-protected GitHub OAuth with the minimal read-only{' '}
          <code>read:user</code> scope. PKCE protects the authorization code. GitHub tokens stay on the server.
          An opaque HttpOnly cookie identifies a session. Sign out to revoke it, or use account security to disconnect GitHub.
          Sessions expire after 24 hours of inactivity or seven days in total.
        </p>
      </section>

      <section className="wg-panel">
        <h2 className="wg-panel__title">3. SSRF Guard &amp; Outbound Probes</h2>
        <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.65, color: 'var(--text-secondary)' }}>
          <code>/api/probe</code> only accepts <code>http://</code> and <code>https://</code> public
          hosts. Loopback (<code>127.0.0.1</code>, <code>::1</code>), RFC1918 private networks,
          link-local cloud metadata ranges, and internal domains are blocked after DNS resolution.
          Redirects are checked individually. Responses are capped at 512 KB and time out after 8 seconds.
        </p>
      </section>

      <section className="wg-panel">
        <h2 id="method" className="wg-panel__title">4. Scoring Methodology &amp; Sample Windows</h2>
        <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.65, color: 'var(--text-secondary)' }}>
          Repository Readiness Grades (<code>S</code>–<code>F</code>) combine four transparent
          weights: <strong>Pulse Freshness (35%)</strong>,{' '}
          <strong>Bus Factor Resilience (30%)</strong>, <strong>Churn Stability (20%)</strong>, and{' '}
          <strong>Issue Hygiene (15%)</strong>. Sample sizes are displayed explicitly on every
          dossier so engineering teams know exact data coverage.
        </p>
      </section>

      <div style={{ display: 'flex', gap: 10 }}>
        <Link href="/dashboard" className="wg-btn wg-btn--primary wg-btn--sm">
          Return to Dashboard
        </Link>
        <Link href="/" className="wg-btn wg-btn--sm">
          Home
        </Link>
      </div>
    </main>
  );
}
