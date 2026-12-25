import Link from 'next/link';
import { MODULES } from '@/lib/router';
import { UniversalHero } from '@/components/UniversalInput';

const WINGS = [
  { name: 'GitHub Intelligence', desc: 'Real public commit histories, ownership gravity, rivalries, and autopsies.' },
  { name: 'Live Web Probe', desc: 'SSRF-guarded latency timing, header audits, and satellite speed races.' },
  { name: 'Code & Diff', desc: '100% local stack-trace postmortems and reckless PR diff interrogation.' },
  { name: 'Arena', desc: 'Beat-the-orbit production bug hunt against a ticking phosphor satellite.' },
] as const;

export default function HomePage() {
  return (
    <>
      <UniversalHero />

      <main className="wg-main">
        {WINGS.map((wing) => {
          const items = MODULES.filter((m) => m.wing === wing.name);
          return (
            <section key={wing.name} className="wg-wing">
              <div className="wg-wing__head">
                <div>
                  <h2 className="wg-wing__title">{wing.name}</h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    {wing.desc}
                  </p>
                </div>
                <span className="wg-wing__count">{String(items.length).padStart(2, '0')} modules</span>
              </div>

              <div className={`wg-grid${items.length <= 2 ? ' wg-grid--2' : ''}`}>
                {items.map((m) => (
                  <Link key={m.id} href={m.href} className="wg-module-card">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div className="wg-module-card__top">
                        <span className="wg-module-card__num">{m.number}</span>
                        <span className={`wg-badge wg-badge--${m.accent}`}>{m.sampleLabel}</span>
                      </div>
                      <h3 className="wg-module-card__name">{m.name}</h3>
                      <p className="wg-module-card__desc">{m.tagline}</p>
                    </div>
                    <div className="wg-module-card__foot">
                      <span>Open module</span>
                      <span>&rarr;</span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </main>

      <footer className="wg-footer">
        <span>Wildgate &middot; 11 orbital developer forensics tools</span>
        <span>Raw diffs &amp; crash logs never leave your browser &middot; Optional GITHUB_TOKEN</span>
      </footer>
    </>
  );
}
