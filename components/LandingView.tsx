'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { MODULES } from '@/lib/router';
import { Moon, MoonStars } from './Moon';

const PILLARS = [
  {
    id: 'github',
    num: '01',
    name: 'GitHub Intelligence',
    summary: 'Chronotypes, landmine churn, repo autopsies, Bus Factor, head-to-head wars, and commit Tarot.',
    metrics: [
      { label: 'Modules', value: '06' },
      { label: 'Data source', value: 'Live REST' },
      { label: 'Share cards', value: 'SVG + MD' },
    ],
    exampleLabel: 'Inspect vercel/next.js',
    exampleHref: '/repo/vercel/next.js?tab=blast',
    quote: '“One repo URL exposes who owns 68% of recent commits, which files break together, and the exact commit message it may die on.”',
    markers: [
      { angle: -0.4, color: '#cfeaff', size: 1.5 },
      { angle: 0.9, color: '#ff8b7b', size: 1.8 },
      { angle: 2.3, color: '#ffd27d', size: 1.2 },
      { angle: 4.1, color: '#cfeaff', size: 1.1 },
    ],
    liveLabel: 'SAMPLE TELEMETRY · 24H CLOCK',
    liveBars: [18, 32, 64, 88, 52, 24, 14, 10, 22, 36, 48, 42, 60, 74, 82, 96, 68, 44, 58, 72, 66, 42, 28, 22],
  },
  {
    id: 'probe',
    num: '02',
    name: 'Live Web Probes',
    summary: 'SSRF-guarded server timing probes, payload bloat checks, security header audits, and URL races.',
    metrics: [
      { label: 'Modules', value: '02' },
      { label: 'Safety', value: 'SSRF Guard' },
      { label: 'Timeout', value: '8s / 512KB' },
    ],
    exampleLabel: 'Run Speed Duel',
    exampleHref: '/speed-duel?a=https%3A%2F%2Fexample.com&b=https%3A%2F%2Fgithub.com',
    quote: '“Stop guessing why a page feels sluggish. Race two URLs around the moon and expose missing compression or security headers instantly.”',
    markers: [
      { angle: -0.9, color: '#9ee5c3', size: 1.6 },
      { angle: 1.7, color: '#cfeaff', size: 1.4 },
    ],
    liveLabel: 'LIVE SATELLITE RACE PREVIEW',
    liveBars: null,
  },
  {
    id: 'local',
    num: '03',
    name: 'Local Code & Diff Forensics',
    summary: 'Crash-log NASA postmortems and PR diff risk scans executed 100% inside your browser.',
    metrics: [
      { label: 'Modules', value: '02' },
      { label: 'Uploads', value: 'Zero' },
      { label: 'Export', value: 'PR Markdown' },
    ],
    exampleLabel: 'Open PR Crime Scene',
    exampleHref: '/crime-scene',
    quote: '“Paste a raw git diff or 2 AM stack trace with zero fear of leaking secrets—everything parses locally before producing review-ready Markdown.”',
    markers: [
      { angle: -0.2, color: '#ff8b7b', size: 1.7 },
      { angle: 2.8, color: '#ffd27d', size: 1.3 },
    ],
    liveLabel: 'CLIENT-SIDE DIFF SCANNER',
    liveBars: null,
  },
  {
    id: 'arena',
    num: '04',
    name: 'Zero-Day Orbit Arena',
    summary: 'Sharpen your incident instincts against 10 real-world production bugs before the orbit completes.',
    metrics: [
      { label: 'Incidents', value: '10 Bugs' },
      { label: 'Clock', value: '60s Orbit' },
      { label: 'Domains', value: 'Sec / React' },
    ],
    exampleLabel: 'Launch Arena',
    exampleHref: '/arena',
    quote: '“One ticking satellite, one broken production snippet. Spot the exact offending line before your sprint catches fire.”',
    markers: [
      { angle: 0.2, color: '#9ee5c3', size: 1.6 },
      { angle: 3.14, color: '#ff8b7b', size: 1.1 },
    ],
    liveLabel: 'INCIDENT SIMULATION · 60S ORBIT',
    liveBars: null,
  },
];

// Orbital positions for the 11-node constellation diagram (percent of square stage)
const CONSTELLATION_POS = MODULES.map((m, idx) => {
  const total = MODULES.length;
  const angle = (idx / total) * Math.PI * 2 - Math.PI * 0.5;
  const rx = idx % 2 === 0 ? 41 : 34;
  const ry = idx % 2 === 0 ? 39 : 30;
  return {
    module: m,
    x: 50 + Math.cos(angle) * rx,
    y: 50 + Math.sin(angle) * ry,
  };
});

function setSpotlight(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

export function LandingView({ signedIn }: { signedIn: boolean }) {
  const [activeId, setActiveId] = useState('github');
  const [hoverNode, setHoverNode] = useState<string | null>(null);
  const [whisper, setWhisper] = useState<string | null>(null);
  const [surge, setSurge] = useState(false);
  const [utcClock, setUtcClock] = useState<string>('');
  const [hideCue, setHideCue] = useState(false);
  const moonHaloRef = useRef<HTMLDivElement>(null);
  const starsRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLAnchorElement>(null);

  const active = PILLARS.find((p) => p.id === activeId) ?? PILLARS[0];
  const focusedModule =
    CONSTELLATION_POS.find((n) => n.module.id === hoverNode)?.module ?? MODULES[0];

  // Live UTC clock (client-only to avoid SSR hydration mismatch)
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setUtcClock(now.toISOString().slice(11, 19) + ' UTC');
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Scroll-driven moon eclipse depth & starfield parallax
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y > 40) setHideCue(true);
      const t = Math.min(1, y / 680);
      if (moonHaloRef.current) {
        const scale = 1 - t * 0.14;
        const shiftY = t * 54;
        moonHaloRef.current.style.transform = `translate(-50%, ${shiftY.toFixed(1)}px) scale(${scale.toFixed(3)})`;
      }
      if (starsRef.current) {
        starsRef.current.style.transform = `translate3d(0, ${(y * 0.18).toFixed(1)}px, 0)`;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Subtle intersection-observer scroll reveals
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>('.lp-reveal');
    if (nodes.length === 0) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  const handlePoke = () => {
    setWhisper('Nice reflex. Ready to connect GitHub and see the real dashboard?');
    setSurge(true);
    setTimeout(() => setSurge(false), 1100);
    setTimeout(() => setWhisper(null), 3000);
  };

  const handleMagnet = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = ctaRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
    const dy = (e.clientY - (r.top + r.height / 2)) * 0.18;
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const resetMagnet = () => {
    if (ctaRef.current) ctaRef.current.style.transform = '';
  };

  return (
    <>
      <header className="wl-hero wl-hero--landing">
        {/* Whisper-quiet observatory HUD corners */}
        <div className="lp-hud lp-hud--tl" aria-hidden="true">
          <span className="lp-hud__dot" />
          <span>WILDGATE · OBS-01</span>
        </div>
        {utcClock && (
          <div className="lp-hud lp-hud--bl" aria-hidden="true">
            {utcClock}
          </div>
        )}
        <div className={`lp-hud lp-hud--br${hideCue ? ' lp-hud--hidden' : ''}`} aria-hidden="true">
          DRAG MOON &middot; SCROLL &darr;
        </div>

        {whisper && (
          <div className="wl-whisper" role="status" aria-live="polite">
            {whisper}
          </div>
        )}

        <div className="wl-moon-stage">
          <div className="lp-moon-wash" aria-hidden="true" />
          <div ref={starsRef} style={{ position: 'absolute', inset: 0 }}>
            <MoonStars />
          </div>
          <div ref={moonHaloRef} className="wl-moon-halo lp-moon-parallax">
            <Moon
              variant="hero"
              alert={surge}
              pointerLight={true}
              introAssemble={true}
              onPoke={handlePoke}
            />
          </div>
        </div>

        <div className="wl-hero__copy">
          <p className="wl-hero__eyebrow lp-enter lp-enter--1">Orbital Engineering Intelligence</p>
          <h1 className="wl-hero__title lp-hero-title lp-enter lp-enter--2">
            See how your code actually{' '}
            <span className="lp-gradient-word">sleeps, breaks, and ships.</span>
          </h1>
          <p className="wl-hero__desc lp-enter lp-enter--3">
            Wildgate unifies eleven sharp developer forensics tools around one interactive
            observatory—from repository risk and commit autopsies to live latency races and local
            diff scans.
          </p>

          <div className="lp-hero-ctas lp-enter lp-enter--4">
            <Link
              ref={ctaRef}
              href={signedIn ? '/dashboard' : '/login'}
              className="wg-btn wg-btn--primary lp-hero-btn lp-sheen-btn"
              onMouseMove={handleMagnet}
              onMouseEnter={() => setSurge(true)}
              onMouseLeave={() => {
                resetMagnet();
                setSurge(false);
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.02 1.75 2.68 1.24 3.33.95.1-.74.4-1.24.72-1.52-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.95 10.95 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
              <span>{signedIn ? 'Open Dashboard' : 'Continue with GitHub'}</span>
            </Link>
            <Link href="/dashboard" className="wg-btn lp-hero-btn">
              Explore workspace &rarr;
            </Link>
          </div>

          <div className="lp-hero-trust lp-enter lp-enter--5">
            <span>Read-only GitHub access</span>
            <span>&middot;</span>
            <span>Diffs &amp; logs stay 100% local</span>
            <span>&middot;</span>
            <span>No credit card or clutter</span>
          </div>
        </div>
      </header>

      <main>
        {/* How the flow works — open hairline editorial band */}
        <section className="lp-section lp-hairline-top lp-reveal">
          <span className="lp-kicker">The Flow</span>
          <h2 className="lp-h2">From sign-in to real signal in under ten seconds.</h2>
          <p className="lp-lead">
            No cluttered configuration wizards or bloated analytics SDKs. Connect GitHub once,
            land in your orbital command center, and inspect what matters.
          </p>

          <div className="lp-flow">
            <div className="lp-step wg-glass wg-spotlight" onMouseMove={setSpotlight}>
              <span className="lp-step__num">STEP 01</span>
              <h3 className="lp-step__title">Connect with GitHub</h3>
              <p className="lp-step__desc">
                One clean OAuth handshake unlocks your real repositories, private rate-limit
                headroom (5,000 req/hr), and personalized watchlist—or explore as a guest anytime.
              </p>
            </div>
            <div className="lp-step wg-glass wg-spotlight" onMouseMove={setSpotlight}>
              <span className="lp-step__num">STEP 02</span>
              <h3 className="lp-step__title">Enter your command center</h3>
              <p className="lp-step__desc">
                Your dashboard surfaces recent repositories, saved investigations, live API budget,
                and a universal input bar that auto-routes usernames, repos, PRs, URLs, or logs.
              </p>
            </div>
            <div className="lp-step wg-glass wg-spotlight" onMouseMove={setSpotlight}>
              <span className="lp-step__num">STEP 03</span>
              <h3 className="lp-step__title">Diagnose, export, share</h3>
              <p className="lp-step__desc">
                Every lens outputs crisp evidence-backed metrics, downloadable SVG cards, and
                copyable Markdown reports ready for PR reviews, Slack, or postmortems.
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Orbital Constellation Map of all 11 modules */}
        <section className="lp-section lp-hairline-top lp-reveal">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <span className="lp-kicker">Constellation</span>
              <h2 className="lp-h2" style={{ marginBottom: 6 }}>Eleven modules in one orbit.</h2>
              <p className="lp-lead">
                Hover any node to illuminate its orbital arc and jump directly into the instrument.
              </p>
            </div>
            <Link href={focusedModule.href} className="wg-btn wg-btn--sm wg-btn--primary">
              Open {focusedModule.name} &rarr;
            </Link>
          </div>

          <div className="lp-constellation">
            <div className="lp-constellation__stage">
              <svg className="lp-constellation__svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(207,234,255,0.08)" strokeWidth="0.25" strokeDasharray="1.2 1.6" />
                <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(207,234,255,0.12)" strokeWidth="0.25" />
                {CONSTELLATION_POS.map((n) => {
                  const isFocused = focusedModule.id === n.module.id;
                  return (
                    <line
                      key={n.module.id}
                      x1="50"
                      y1="50"
                      x2={n.x}
                      y2={n.y}
                      stroke={isFocused ? 'rgba(207,234,255,0.55)' : 'rgba(207,234,255,0.07)'}
                      strokeWidth={isFocused ? '0.45' : '0.2'}
                      style={{ transition: 'stroke 240ms ease, stroke-width 240ms ease' }}
                    />
                  );
                })}
              </svg>

              <div className="lp-constellation__moon">
                <Moon variant="full" interactive={false} />
              </div>

              {CONSTELLATION_POS.map((n) => {
                const isFocused = focusedModule.id === n.module.id;
                return (
                  <Link
                    key={n.module.id}
                    href={n.module.href}
                    className={`lp-node${isFocused ? ' lp-node--active' : ''}`}
                    style={{ left: `${n.x}%`, top: `${n.y}%` }}
                    onMouseEnter={() => setHoverNode(n.module.id)}
                    onFocus={() => setHoverNode(n.module.id)}
                  >
                    <span className="lp-node__dot" />
                    <span className="lp-node__num">{n.module.number}</span>
                    <span className="lp-node__name">{n.module.name}</span>
                  </Link>
                );
              })}
            </div>

            <div className="lp-constellation__caption wg-glass">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span className={`wg-badge wg-badge--${focusedModule.accent}`}>
                  {focusedModule.number} · {focusedModule.wing}
                </span>
                <strong style={{ fontSize: '1.15rem', letterSpacing: '-0.02em' }}>
                  {focusedModule.name}
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
                {focusedModule.tagline}
              </p>
              <Link href={focusedModule.href} className="wg-btn wg-btn--sm" style={{ width: 'fit-content' }}>
                Launch {focusedModule.sampleLabel} &rarr;
              </Link>
            </div>
          </div>
        </section>

        {/* Interactive 4-wing showcase with live animated mini-preview */}
        <section className="lp-section lp-hairline-top lp-reveal">
          <span className="lp-kicker">Four Orbital Wings</span>
          <h2 className="lp-h2">Eleven focused instruments. One visual grammar.</h2>
          <p className="lp-lead">
            Every module shares the same obsidian precision, keyboard-first navigation (⌘K), and
            honest, data-backed commentary.
          </p>

          <div className="lp-showcase">
            <div className="lp-showcase__nav" role="tablist" aria-label="Wildgate wings">
              {PILLARS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={active.id === p.id}
                  className={`lp-pillar wg-spotlight${active.id === p.id ? ' lp-pillar--active' : ''}`}
                  onMouseMove={setSpotlight}
                  onClick={() => setActiveId(p.id)}
                >
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '0.7rem', color: 'var(--phosphor)' }}>
                    {p.num} &middot; {p.name}
                  </span>
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                    {p.summary}
                  </span>
                </button>
              ))}
            </div>

            <div className="lp-pillar__stage wg-glass">
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 170px', gap: 20, alignItems: 'center' }}>
                <div>
                  <span className="wg-badge wg-badge--phosphor">Wing {active.num}</span>
                  <h3 style={{ margin: '12px 0 8px', fontSize: '1.65rem', letterSpacing: '-0.03em' }}>
                    {active.name}
                  </h3>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem', lineHeight: 1.6 }}>
                    {active.quote}
                  </p>
                </div>
                <div className="wl-moon-inline">
                  <Moon variant="full" markers={active.markers} />
                </div>
              </div>

              {/* Animated mini-preview strip unique to each wing */}
              <div className="lp-live-strip">
                <span className="lp-live-strip__label">{active.liveLabel}</span>
                {active.id === 'github' && active.liveBars && (
                  <div className="lp-mini-bars" aria-hidden="true">
                    {active.liveBars.map((h, i) => (
                      <span
                        key={i}
                        className={`lp-mini-bar${i < 5 ? ' lp-mini-bar--night' : ''}`}
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                )}
                {active.id === 'probe' && (
                  <div className="lp-race-tracks" aria-hidden="true">
                    <div className="lp-race-track">
                      <span className="lp-race-dot lp-race-dot--a" />
                    </div>
                    <div className="lp-race-track">
                      <span className="lp-race-dot lp-race-dot--b" />
                    </div>
                  </div>
                )}
                {active.id === 'local' && (
                  <div className="lp-scan-preview" aria-hidden="true">
                    <div className="lp-scan-beam" />
                    <code>+ const key = &quot;sk-live-••••&quot;   // flagged locally</code>
                    <code>+ return eval(payload.fallback)   // high severity</code>
                  </div>
                )}
                {active.id === 'arena' && (
                  <div className="lp-scan-preview" aria-hidden="true">
                    <code>03 | const receipt = chargeCard(order);   ← unawaited promise</code>
                    <div className="lp-orbit-timer"><span /></div>
                  </div>
                )}
              </div>

              <div className="lp-preview-grid">
                {active.metrics.map((m) => (
                  <div key={m.label} className="lp-preview-metric">
                    <span className="wg-stat__label">{m.label}</span>
                    <strong style={{ fontFamily: 'var(--mono)', fontSize: '1.15rem', color: 'var(--phosphor)' }}>
                      {m.value}
                    </strong>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <Link href={active.exampleHref} className="wg-btn wg-btn--primary wg-btn--sm lp-sheen-btn">
                  {active.exampleLabel} &rarr;
                </Link>
                <Link href="/login" style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Sign in for full dashboard &rarr;
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="lp-section lp-reveal">
          <div className="lp-cta-banner wg-glass wg-spotlight" onMouseMove={setSpotlight}>
            <span className="lp-kicker">Ready for Orbit</span>
            <h2 className="lp-h2" style={{ margin: 0 }}>
              Open your engineering observatory.
            </h2>
            <p className="lp-lead" style={{ textAlign: 'center' }}>
              Continue with GitHub to load your real repositories directly into the dashboard, or
              jump straight into guest mode.
            </p>
            <div className="lp-hero-ctas" style={{ marginTop: 8 }}>
              <Link href={signedIn ? '/dashboard' : '/login'} className="wg-btn wg-btn--primary lp-hero-btn lp-sheen-btn">
                {signedIn ? 'Go to Dashboard' : 'Continue with GitHub'}
              </Link>
              <Link href="/arena" className="wg-btn lp-hero-btn">
                Try Zero-Day Orbit
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="wg-footer">
        <span>Wildgate &middot; Orbital Engineering Intelligence</span>
        <span>Privacy-first &middot; Local diff &amp; log parsing &middot; Open architecture</span>
      </footer>
    </>
  );
}
