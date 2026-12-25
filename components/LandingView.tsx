'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { detectIntent, MODULES } from '@/lib/router';
import { Moon, MoonStars } from './Moon';
import { ThemeSwitcher } from './ThemeSwitcher';
import { LandingReveal } from './LandingReveal';

const TICKER_TARGETS = [
  { label: 'vercel/next.js', href: '/repo/vercel/next.js?tab=blast' },
  { label: 'oven-sh/bun', href: '/repo/oven-sh/bun?tab=bus' },
  { label: 'torvalds', href: '/night-watch/torvalds' },
  { label: 'facebook/create-react-app', href: '/repo/facebook/create-react-app?tab=graveyard' },
  { label: 'github.com', href: '/dark-matter?url=https%3A%2F%2Fgithub.com' },
  { label: 'raw diff', href: '/crime-scene' },
];

const PILLARS = [
  {
    id: 'github',
    num: '01',
    name: 'GitHub Intelligence',
    summary: 'Chronotypes, landmine churn, autopsies, Bus Factor, rivalries, and commit Tarot.',
    metrics: [
      { label: 'Modules', value: '06' },
      { label: 'Data source', value: 'Live REST' },
      { label: 'Export', value: 'SVG + MD' },
    ],
    exampleLabel: 'Inspect vercel/next.js',
    exampleHref: '/repo/vercel/next.js?tab=blast',
    quote: '“One repository URL exposes who owns most recent commits, which files break together, and its last words before going quiet.”',
    markers: [
      { angle: -0.4, color: '#d8eeff', size: 1.5 },
      { angle: 0.9, color: '#f07167', size: 1.8 },
      { angle: 2.3, color: '#f2cf9c', size: 1.2 },
      { angle: 4.1, color: '#d8eeff', size: 1.1 },
    ],
    liveLabel: 'SAMPLE TELEMETRY · 24H CLOCK',
    liveBars: [18, 32, 64, 88, 52, 24, 14, 10, 22, 36, 48, 42, 60, 74, 82, 96, 68, 44, 58, 72, 66, 42, 28, 22],
  },
  {
    id: 'probe',
    num: '02',
    name: 'Live Web Probes',
    summary: 'SSRF-guarded timing probes, payload audits, security headers, and URL speed races.',
    metrics: [
      { label: 'Modules', value: '02' },
      { label: 'Guard', value: 'SSRF Safe' },
      { label: 'Limit', value: '8s / 512KB' },
    ],
    exampleLabel: 'Run Speed Duel',
    exampleHref: '/speed-duel?a=https%3A%2F%2Fexample.com&b=https%3A%2F%2Fgithub.com',
    quote: '“Race two live endpoints around the moon and expose missing compression or security headers in milliseconds.”',
    markers: [
      { angle: -0.9, color: '#b9e4d3', size: 1.6 },
      { angle: 1.7, color: '#d8eeff', size: 1.4 },
    ],
    liveLabel: 'LIVE SATELLITE RACE PREVIEW',
    liveBars: null,
  },
  {
    id: 'local',
    num: '03',
    name: 'Local Code & Diff Forensics',
    summary: 'Crash-log postmortems and PR diff risk scans executed 100% inside your browser.',
    metrics: [
      { label: 'Modules', value: '02' },
      { label: 'Uploads', value: 'Zero' },
      { label: 'Export', value: 'PR Markdown' },
    ],
    exampleLabel: 'Open PR Crime Scene',
    exampleHref: '/crime-scene',
    quote: '“Paste a raw diff or 2 AM stack trace without risking secret exposure—everything runs client-side.”',
    markers: [
      { angle: -0.2, color: '#f07167', size: 1.7 },
      { angle: 2.8, color: '#f2cf9c', size: 1.3 },
    ],
    liveLabel: 'CLIENT-SIDE DIFF SCANNER',
    liveBars: null,
  },
  {
    id: 'arena',
    num: '04',
    name: 'Zero-Day Orbit Arena',
    summary: 'Spot real production bugs against a ticking 60-second satellite orbit.',
    metrics: [
      { label: 'Incidents', value: '10 Bugs' },
      { label: 'Clock', value: '60s Orbit' },
      { label: 'Focus', value: 'Sec / React' },
    ],
    exampleLabel: 'Launch Arena',
    exampleHref: '/arena',
    quote: '“One broken snippet, one ticking orbit. Identify the offending line before production goes dark.”',
    markers: [
      { angle: 0.2, color: '#b9e4d3', size: 1.6 },
      { angle: 3.14, color: '#f07167', size: 1.1 },
    ],
    liveLabel: 'INCIDENT SIMULATION · 60S ORBIT',
    liveBars: null,
  },
];

function setSpotlight(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

export function LandingView({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const [activeId, setActiveId] = useState('github');
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickVal, setQuickVal] = useState('');
  const [whisper, setWhisper] = useState<string | null>(null);
  const [surge, setSurge] = useState(false);
  const [utcClock, setUtcClock] = useState<string>('');
  const [hideCue, setHideCue] = useState(false);
  const moonHaloRef = useRef<HTMLDivElement>(null);
  const heroCopyRef = useRef<HTMLDivElement>(null);
  const starsRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLAnchorElement>(null);

  const active = PILLARS.find((p) => p.id === activeId) ?? PILLARS[0];
  const quickIntent = useMemo(() => detectIntent(quickVal), [quickVal]);

  useEffect(() => {
    const tick = () => setUtcClock(new Date().toISOString().slice(11, 19) + ' UTC');
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const y = window.scrollY;
      if (y > 40) setHideCue(true);
      const t = Math.min(1, y / 680);
      if (moonHaloRef.current) {
        moonHaloRef.current.style.transform = `translate3d(-50%, ${(t * 54).toFixed(2)}px, 0) scale(${(1 - t * 0.14).toFixed(4)})`;
      }
      if (heroCopyRef.current) {
        const copyT = Math.min(1, y / 380);
        heroCopyRef.current.style.opacity = String((1 - copyT * 0.92).toFixed(3));
        heroCopyRef.current.style.transform = `translate3d(0, ${(-copyT * 26).toFixed(2)}px, 0)`;
      }
      if (starsRef.current) {
        starsRef.current.style.transform = `translate3d(0, ${(y * 0.14).toFixed(2)}px, 0)`;
      }
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>('.lp-reveal');
    if (nodes.length === 0) return;
    const revealAllAbove = () => {
      const vh = window.innerHeight || 900;
      nodes.forEach((n) => {
        if (n.classList.contains('is-visible')) return;
        const rect = n.getBoundingClientRect();
        if (rect.top < vh * 1.04) n.classList.add('is-visible');
      });
    };
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -3% 0px' },
    );
    nodes.forEach((n) => io.observe(n));
    window.addEventListener('scroll', revealAllAbove, { passive: true });
    revealAllAbove();
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', revealAllAbove);
    };
  }, []);

  const handlePoke = () => {
    setWhisper('Nice reflex. Ready to connect GitHub and see the dashboard?');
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

  return (
    <>
      <LandingReveal />

      {/* 1. Centered Monumental Hero — tightened copy, generous breathing room, soft mist */}
      <header className="wl-hero wl-hero--landing">
        <div className="lp-hud lp-hud--tl" aria-hidden="true">
          <span className="lp-hud__dot" />
          <span>WILDGATE · OBS-01</span>
        </div>
        {utcClock && (
          <div className="lp-hud lp-hud--tr" aria-hidden="true">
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
          <div className="lp-moon-wash lp-corona-breathe" aria-hidden="true" />
          {/* Whisper-faint Leica-style astronomical coordinate reticle flanking the moon */}
          <svg className="lp-astro-reticle" viewBox="0 0 1440 760" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <line x1="120" y1="300" x2="210" y2="300" stroke="currentColor" strokeWidth="0.8" />
            <line x1="165" y1="292" x2="165" y2="308" stroke="currentColor" strokeWidth="0.8" />
            <text x="120" y="284" fill="currentColor" fontSize="10" letterSpacing="2">00°</text>
            <line x1="1230" y1="300" x2="1320" y2="300" stroke="currentColor" strokeWidth="0.8" />
            <line x1="1275" y1="292" x2="1275" y2="308" stroke="currentColor" strokeWidth="0.8" />
            <text x="1230" y="284" fill="currentColor" fontSize="10" letterSpacing="2">+18° INCL.</text>
            <line x1="720" y1="34" x2="720" y2="56" stroke="currentColor" strokeWidth="0.8" />
            <text x="720" y="26" textAnchor="middle" fill="currentColor" fontSize="9.5" letterSpacing="2.4">90°</text>
          </svg>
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
          <div className="lp-hero-mist" aria-hidden="true" />
        </div>

        <div ref={heroCopyRef} className="wl-hero__copy lp-hero-copy-parallax">
          <h1 className="wl-hero__title lp-hero-title lp-enter lp-enter--1">
            Engineering intelligence,
            <br />
            <span className="lp-gradient-word">in orbit.</span>
          </h1>
          <p className="wl-hero__desc lp-enter lp-enter--2" style={{ maxWidth: '46ch' }}>
            Eleven precision instruments for repo risk, commit forensics, latency probes, and
            local diff audits.
          </p>

          <div className="lp-hero-ctas lp-enter lp-enter--3">
            <Link
              ref={ctaRef}
              href={signedIn ? '/dashboard' : '/login'}
              className="wg-btn wg-btn--primary lp-hero-btn lp-sheen-btn"
              onMouseMove={handleMagnet}
              onMouseEnter={() => setSurge(true)}
              onMouseLeave={() => {
                if (ctaRef.current) ctaRef.current.style.transform = '';
                setSurge(false);
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.02 1.75 2.68 1.24 3.33.95.1-.74.4-1.24.72-1.52-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.95 10.95 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
              <span>{signedIn ? 'Open Dashboard' : 'Continue with GitHub'}</span>
            </Link>
            <Link href="/dashboard" className="wg-btn lp-hero-btn">
              Explore workspace &rarr;
            </Link>
          </div>

          <div className="lp-enter lp-enter--4" style={{ marginTop: 6, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            {!quickOpen ? (
              <button
                type="button"
                className="lp-quick-trigger"
                onClick={() => setQuickOpen(true)}
              >
                Quick inspect a repo, user, URL, or diff &darr;
              </button>
            ) : (
              <form
                className="wg-omni__box"
                style={{ width: '100%', maxWidth: 520 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!quickIntent) return;
                  if (quickIntent.storageKey) {
                    try {
                      sessionStorage.setItem(quickIntent.storageKey, quickVal);
                    } catch {
                      // Ignore
                    }
                  }
                  router.push(quickIntent.href);
                }}
              >
                <input
                  autoFocus
                  className="wg-omni__input"
                  placeholder="vercel/next.js, torvalds, https://..."
                  value={quickVal}
                  onChange={(e) => setQuickVal(e.target.value)}
                />
                <button type="submit" className="wg-btn wg-btn--sm wg-btn--primary" disabled={!quickIntent}>
                  {quickIntent ? quickIntent.label : 'Go'}
                </button>
              </form>
            )}
          </div>
        </div>
      </header>

      {/* Quiet Live Clickable Target Strip */}
      <div className="lp-ticker" aria-label="Live example targets">
        <div className="lp-ticker__inner">
          <span style={{ opacity: 0.7 }}>INSPECT LIVE</span>
          {TICKER_TARGETS.map((t) => (
            <Link key={t.label} href={t.href} className="lp-ticker__link">
              {t.label}
            </Link>
          ))}
        </div>
      </div>

      <main>
        {/* 2. Left-aligned editorial statement + open top-rule 3-column flow (no boxed cards) */}
        <section className="lp-section lp-reveal">
          <span className="lp-kicker"><span className="lp-chapter">I.</span> The Flow</span>
          <h2 className="lp-h2" style={{ maxWidth: '18ch' }}>
            From sign-in to real signal in seconds.
          </h2>
          <p className="lp-lead">
            Connect GitHub once for full repository context and headroom—or step straight into
            Explorer Mode with zero friction.
          </p>

          <div className="lp-flow lp-flow--open">
            <div className="lp-step lp-step--open">
              <span className="lp-step__num">01</span>
              <h3 className="lp-step__title">Connect with GitHub</h3>
              <p className="lp-step__desc">
                One read-only OAuth handshake loads your real repositories and raises API limits to
                5,000 req/hr.
              </p>
            </div>
            <div className="lp-step lp-step--open">
              <span className="lp-step__num">02</span>
              <h3 className="lp-step__title">Inspect from one command center</h3>
              <p className="lp-step__desc">
                Route usernames, repos, PRs, URLs, diffs, or stack traces directly from the
                universal bar or ⌘K.
              </p>
            </div>
            <div className="lp-step lp-step--open">
              <span className="lp-step__num">03</span>
              <h3 className="lp-step__title">Diagnose, export, share</h3>
              <p className="lp-step__desc">
                Turn raw engineering telemetry into downloadable SVG cards and review-ready
                Markdown reports.
              </p>
            </div>
          </div>
        </section>

        {/* 3. Full-width Swiss hairline Module Index */}
        <section className="lp-section lp-hairline-top lp-reveal">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <span className="lp-kicker"><span className="lp-chapter">II.</span> Module Index</span>
              <h2 className="lp-h2" style={{ marginBottom: 6 }}>Eleven instruments, zero clutter.</h2>
              <p className="lp-lead">
                Launch any lens directly below, or press <code>⌘K</code> anywhere.
              </p>
            </div>
            <Link href="/dashboard" className="wg-btn wg-btn--sm">
              Open dashboard &rarr;
            </Link>
          </div>

          <div className="lp-index" role="list">
            {MODULES.map((m) => (
              <Link key={m.id} href={m.href} className="lp-index__row" role="listitem">
                <span className="lp-index__num">{m.number}</span>
                <span className="lp-index__name">{m.name}</span>
                <span className="lp-index__desc">{m.tagline}</span>
                <span className="lp-index__wing">{m.wing}</span>
                <span className="lp-index__arrow" aria-hidden="true">&rarr;</span>
              </Link>
            ))}
          </div>
        </section>

        {/* 4. Asymmetric Four Wings Showcase (38% / 62%) */}
        <section className="lp-section lp-hairline-top lp-reveal">
          <span className="lp-kicker"><span className="lp-chapter">III.</span> Four Orbital Wings</span>
          <h2 className="lp-h2">One calm visual grammar.</h2>

          <div className="lp-showcase lp-showcase--asym">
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
                  <span className="wg-mono-tag">
                    <span className="wg-mono-tag__dot" aria-hidden="true" />
                    <span>Wing {active.num}</span>
                  </span>
                  <h3 style={{ margin: '14px 0 8px', fontSize: '1.7rem', letterSpacing: '-0.03em' }}>
                    {active.name}
                  </h3>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem', lineHeight: 1.62 }}>
                    {active.quote}
                  </p>
                </div>
                <div className="wl-moon-inline">
                  <Moon variant="full" markers={active.markers} />
                </div>
              </div>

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

        {/* 5. Centered horizon-glow CTA */}
        <section className="lp-section lp-reveal">
          <div className="lp-cta-banner wg-glass wg-spotlight" onMouseMove={setSpotlight}>
            <span className="lp-kicker"><span className="lp-chapter">IV.</span> Ready for Orbit</span>
            <h2 className="lp-h2" style={{ margin: 0 }}>
              Open your engineering observatory.
            </h2>
            <p className="lp-lead" style={{ textAlign: 'center' }}>
              Continue with GitHub to load your repositories directly into the dashboard, or jump
              straight into Explorer Mode.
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
        <ThemeSwitcher />
        <Link href="/privacy" style={{ color: 'var(--text-muted)' }}>
          Privacy &amp; Methodology
        </Link>
      </footer>
    </>
  );
}
