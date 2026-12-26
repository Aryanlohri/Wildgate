'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { detectIntent } from '@/lib/router';
import { isSoundEnabled, setSoundEnabled, playTick } from '@/lib/sound';
import { clearHistory } from '@/lib/history';
import { notify } from '@/lib/feedback';
import { Modal, reduced } from './Instruments';
import { Moon, MoonStars } from './Moon';
import { useTone } from './ToneContext';
import { ThemeSwitcher } from './ThemeSwitcher';
import './footer.css';

const project = 'https://github.com/Aryanlohri/Wildgate';
const groups = [
  [
    'Observatory',
    ['Dashboard', '/dashboard'],
    ['Module index', '#instruments'],
    ['Orbit War', '/war'],
    ['Organizations', '/org/vercel'],
    ['Arena', '/arena'],
  ],
  [
    'Instruments',
    ['Night Watch', '/night-watch/torvalds'],
    ['Repository dossier', '/repo/oven-sh/bun'],
    ['Dark Matter', '/dark-matter'],
    ['Crime Scene', '/crime-scene'],
    ['Blackbox', '/blackbox'],
  ],
  [
    'Resources',
    ['Methodology', '/privacy#method'],
    ['Documentation', project + '#readme'],
    ['Privacy', '/privacy'],
    ['Security', '/privacy#security'],
    ['Service status', 'Status'],
  ],
  [
    'Vesper',
    ['About', project + '#why-vesper'],
    ['GitHub', project],
    ['Changelog', 'Changelog'],
    ['Report an issue', project + '/issues'],
    ['Credits', 'Credits'],
  ],
] as const;
type Panel = 'Status' | 'Appearance' | 'Changelog' | 'Credits' | 'Deep space' | 'Lunar calendar';
function Appearance() {
  const { tone, setTone } = useTone();
  const [sound, setSound] = useState(isSoundEnabled);
  const [motion, setMotion] = useState(() => localStorage.getItem('wg:motion') || 'auto');
  const [theme, setTheme] = useState(() => localStorage.getItem('wg:theme') || 'eclipse');
  const [privateMode, setPrivate] = useState(() => localStorage.getItem('wg:private') === 'on');
  return (
    <div className="obs-options">
      <label>
        Theme
        <select
          aria-label="Theme"
          value={theme}
          onChange={(e) => {
            const t = e.target.value;
            setTheme(t);
            localStorage.setItem('wg:theme', t);
            document.documentElement.dataset.theme =
              t === 'system' ? (matchMedia('(prefers-color-scheme:light)').matches ? 'paper' : 'eclipse') : t;
          }}
        >
          <option value="eclipse">Horizon</option>
          <option value="paper">Paper</option>
          <option value="system">System</option>
        </select>
      </label>
      <label>
        Motion
        <select
          value={motion}
          onChange={(e) => {
            const m = e.target.value;
            setMotion(m);
            localStorage.setItem('wg:motion', m);
            document.documentElement.dataset.motion = m;
            window.dispatchEvent(new Event('wg-motion'));
          }}
        >
          <option value="auto">System</option>
          <option value="reduce">Reduced</option>
        </select>
      </label>
      <label>
        Voice
        <select value={tone} onChange={() => setTone(tone === 'wit' ? 'executive' : 'wit')}>
          <option value="executive">Executive</option>
          <option value="wit">Dry Wit</option>
        </select>
      </label>
      <label>
        Observatory sound
        <input
          type="checkbox"
          checked={sound}
          onChange={() => {
            setSoundEnabled(!sound);
            setSound(!sound);
            playTick();
          }}
        />
      </label>
      <label>
        Private investigations
        <input
          type="checkbox"
          checked={privateMode}
          onChange={() => {
            localStorage.setItem('wg:private', privateMode ? 'off' : 'on');
            setPrivate(!privateMode);
            window.dispatchEvent(new Event('wg-history'));
          }}
        />
      </label>
      <p>Private mode pauses local history and snapshots. URLs can still appear in browser history.</p>
      <button
        className="wg-btn"
        onClick={() => {
          if (confirm('Clear all investigation history and saved snapshots on this device?')) {
            clearHistory();
            notify('Investigation history cleared');
          }
        }}
      >
        Clear investigation history
      </button>
    </div>
  );
}
function StatusButton({ open }: { open: () => void }) {
  const [live, change] = useState<boolean | null>(null);
  useEffect(() => {
    const check = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch('/api/status', { cache: 'no-store' });
        const data = await res.json();
        change(
          res.ok &&
            !Object.values(data).includes('Unavailable') &&
            !Object.values(data).some((v) => ['Suspended', 'Degraded', 'Unknown'].includes(String(v))),
        );
      } catch {
        change(false);
      }
    };
    void check();
    const timer = setInterval(check, 120000);
    return () => clearInterval(timer);
  }, []);
  return (
    <button onClick={open}>
      <span
        aria-hidden
        style={{ color: live === null ? 'var(--text-muted)' : live ? 'var(--mint)' : 'var(--coral)' }}
      >
        ●
      </span>{' '}
      Service status
    </button>
  );
}
function Status() {
  const [services, set] = useState<Record<string, string>>({});
  const [checked, time] = useState('');
  useEffect(() => {
    async function load() {
      try {
        const r = await fetch('/api/status', { cache: 'no-store' });
        if (!r.ok) throw Error();
        set(await r.json());
        time(new Date().toLocaleTimeString());
      } catch {
        set({});
        time('unknown');
      }
    }
    void load();
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, []);
  return (
    <div className="obs-options">
      {Object.entries(services).map(([k, v]) => (
        <label key={k}>
          {k}
          <span>{v}</span>
        </label>
      ))}
      <p>
        {checked === 'unknown'
          ? 'Status unavailable'
          : checked
            ? 'Checked at ' +
              checked +
              '. Enabled indicates configuration only. Operational reflects GitHub’s status feed.'
            : 'Checking configuration…'}
      </p>
    </div>
  );
}
function Clock() {
  const [date, set] = useState<Date>();
  const [local, change] = useState(false);
  useEffect(() => {
    set(new Date());
    const t = setInterval(() => set(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <button onClick={() => change(!local)} title="Switch between local time and UTC" className="obs-label">
      {date?.toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZone: local ? undefined : 'UTC',
      })}{' '}
      {local ? 'Local' : 'UTC'}
    </button>
  );
}
type Lunar = { name: string; light: string; full: string; next: string; phase: number };
function useMoonCalendar(home: boolean) {
  const [lunar, set] = useState<Lunar>();
  useEffect(() => {
    if (!home) return;
    async function calc() {
      const { MoonPhase, Illumination, Body, SearchMoonPhase } = await import('astronomy-engine');
      const now = new Date(),
        phase = MoonPhase(now);
      const next = (angle: number) => SearchMoonPhase(angle, now, 32)?.date.toUTCString() || 'Unknown';
      set({
        phase,
        name: [
          'New moon',
          'Waxing crescent',
          'First quarter',
          'Waxing gibbous',
          'Full moon',
          'Waning gibbous',
          'Last quarter',
          'Waning crescent',
        ][Math.round(phase / 45) % 8],
        light: (Illumination(Body.Moon, now).phase_fraction * 100).toFixed(1) + '%',
        full: next(180),
        next: next(0),
      });
    }
    const load = () => void calc().catch(() => set(undefined));
    load();
    const timer = setInterval(load, 3600000);
    return () => clearInterval(timer);
  }, [home]);
  return lunar;
}
function Inspect() {
  const [q, set] = useState('');
  const router = useRouter();
  const intent = detectIntent(q);
  return (
    <form
      className="foot-inspect"
      onSubmit={(e) => {
        e.preventDefault();
        if (!intent) return;
        if (intent.storageKey) {
          try {
            sessionStorage.setItem(intent.storageKey, q);
          } catch {
            notify('Open the local tool and paste there.');
            return;
          }
        }
        router.push(intent.href);
      }}
    >
      <input
        aria-label="Inspect from footer"
        placeholder="Inspect a repo, user or URL"
        value={q}
        onChange={(e) => set(e.target.value)}
        onPaste={(e) => {
          const raw = e.clipboardData.getData('text');
          if (detectIntent(raw)?.storageKey) {
            e.preventDefault();
            set(raw);
          }
        }}
      />
      <button disabled={!intent} aria-label={intent?.label || 'Inspect'}>
        {intent ? intent.label + ' →' : '↗'}
      </button>
    </form>
  );
}
function Top() {
  const ref = useRef<SVGCircleElement>(null);
  useEffect(() => {
    const update = () => {
      if (ref.current)
        ref.current.style.strokeDashoffset = String(
          100 - (100 * scrollY) / Math.max(1, document.documentElement.scrollHeight - innerHeight),
        );
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => removeEventListener('scroll', update);
  }, []);
  return (
    <button
      className="orbit-top"
      aria-label="Back to top"
      onClick={() => {
        playTick();
        scrollTo({ top: 0, behavior: reduced() ? 'instant' : 'smooth' });
        document.querySelector<HTMLElement>('.wg-nav-shell a')?.focus({ preventScroll: true });
      }}
    >
      <svg viewBox="0 0 64 64">
        <circle
          ref={ref}
          cx="32"
          cy="32"
          r="30"
          fill="none"
          stroke="currentColor"
          pathLength="100"
          strokeDasharray="100"
        />
      </svg>
      <span>↑</span>
    </button>
  );
}
function Wordmark() {
  const ref = useRef<HTMLDivElement>(null);
  function scatter(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || reduced() || innerWidth < 900) return;
    const host = ref.current!,
      r = host.getBoundingClientRect();
    const x = e.clientX - r.left,
      y = e.clientY - r.top;
    host.style.setProperty('--beam', x + 'px');
    if (host.childElementCount > 30) return;
    const dot = document.createElement('i');
    dot.style.left = x + 'px';
    dot.style.top = y + 'px';
    host.append(dot);
    const dx = Math.random() * 75 - 38;
    dot
      .animate(
        [
          { transform: 'translate(0,0)', opacity: 0.3 },
          { transform: 'translate(' + dx + 'px,-38px)', opacity: 1 },
          { transform: 'translate(0,0)', opacity: 0 },
        ],
        { duration: 780, easing: 'ease-out' },
      )
      .finished.then(() => dot.remove());
  }
  return (
    <div className="foot-type" ref={ref} onPointerMove={scatter}>
      <svg viewBox="0 0 1020 313" role="img" aria-label="Vesper">
        <defs>
          <linearGradient id="word-ink" x2="0" y2="1">
            <stop stopColor="currentColor" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".34" />
          </linearGradient>
        </defs>
        <text x="4" y="241" textLength="1006" lengthAdjust="spacingAndGlyphs" fill="url(#word-ink)">
          Vesper
        </text>
      </svg>
    </div>
  );
}
export function SiteFooter() {
  const path = usePathname(),
    home = path === '/';
  const [panel, show] = useState<Panel>();
  const [column, highlight] = useState(-1);
  const clicks = useRef(0);
  const lunar = useMoonCalendar(home);
  useEffect(() => {
    show(undefined);
  }, [path]);
  const close = () => show(undefined);
  const modal = panel && (
    <Modal label={panel} close={close} wide={panel === 'Deep space'}>
      {panel === 'Appearance' && <Appearance />}
      {panel === 'Status' && <Status />}
      {panel === 'Changelog' && (
        <>
          <h2>Project history</h2>
          <p className="obs-label">25 Dec 2026 · Repository commits</p>
          {[
            ['97f26f3', 'Opening eclipse and scroll motion'],
            ['d4c064f', 'Organization matrix and advisory checks'],
            ['10b86b9', 'Unit tests and continuous integration'],
          ].map(([id, title]) => (
            <p key={id}>
              <a href={project + '/commit/' + id}>{title} ↗</a>
            </p>
          ))}
          <a href={project + '/releases'}>Published releases ↗</a>
        </>
      )}
      {panel === 'Credits' && (
        <>
          <h2>Vesper</h2>
          <p>
            Design and engineering by <a href="https://github.com/Aryanlohri">Aryan Lohri ↗</a>
          </p>
          <p>Instrument Serif · DM Sans · IBM Plex Mono</p>
          <p>Lunar calculations by Astronomy Engine.</p>
        </>
      )}
      {panel === 'Lunar calendar' && lunar && (
        <>
          <h2>{lunar.name}</h2>
          <p>{lunar.light} illuminated</p>
          <p>
            Next full moon
            <br />
            {lunar.full}
          </p>
          <p>
            Next new moon
            <br />
            {lunar.next}
          </p>
        </>
      )}
      {panel === 'Deep space' && (
        <div className="deep-sky">
          <MoonStars />
          <Moon variant="full" interactive pointerLight />
          <h2>Somewhere between code and cosmos.</h2>
        </div>
      )}
    </Modal>
  );
  const utilities = (
    <>
      <StatusButton open={() => show('Status')} />
      <button onClick={() => show('Appearance')}>Preferences</button>
    </>
  );
  if (!home)
    return (
      <footer className="mini-foot">
        <Link prefetch={false} href="/">
          Vesper
        </Link>
        {utilities}
        <Link prefetch={false} href="/privacy">
          Privacy
        </Link>
        <a href={project}>GitHub ↗</a>
        <Top />
        {modal}
      </footer>
    );
  return (
    <footer
      className="obs-foot"
      onPointerMove={(e) => {
        if (!reduced()) {
          const r = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty(
            '--spot',
            e.clientX - r.left + 'px ' + (e.clientY - r.top) + 'px',
          );
        }
      }}
    >
      <div className="foot-sky">
        <div>
          <Moon variant="full" />
        </div>
      </div>
      <div className="foot-line">
        <i />
      </div>
      <div className="foot-wrap">
        <section className="foot-cta">
          <div>
            <span className="obs-label">IV. &nbsp; Ready for orbit</span>
            <h2>
              Every codebase has
              <br />
              <em>a universe within.</em>
            </h2>
            <Link prefetch={false} className="wg-btn wg-btn--primary" href="/dashboard">
              Explore the observatory →
            </Link>
          </div>
          <Inspect />
          <Top />
        </section>
        <nav
          aria-label="Footer"
          className="foot-links"
          onMouseLeave={() => highlight(-1)}
          onBlur={() => highlight(-1)}
        >
          {column >= 0 && (
            <svg viewBox="0 0 1000 50" preserveAspectRatio="none" aria-hidden>
              <path key={column} d={'M500 0 Q 500 25 ' + (column * 250 + 5) + ' 49'} />
            </svg>
          )}
          {groups.map(([title, ...links], i) => (
            <div key={title} onMouseEnter={() => highlight(i)} onFocus={() => highlight(i)}>
              <h3 className="obs-label">{title}</h3>
              <details>
                <summary className="obs-label">{title}</summary>
              </details>
              <div>
                {links.map(([label, to]) => {
                  const text = label + (to.startsWith('https') ? ' ↗' : '');
                  const inner = <span data-label={text}>{text}</span>;
                  return to.startsWith('/') || to.startsWith('#') ? (
                    <Link prefetch={false} key={label} href={to}>
                      {inner}
                    </Link>
                  ) : to.startsWith('https') ? (
                    <a key={label} href={to}>
                      {inner}
                    </a>
                  ) : (
                    <button key={label} onClick={() => show(to as Panel)}>
                      {inner}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="foot-tools">
          {utilities}
          <Clock />
          <div className="foot-phase">
            <button
              aria-label="Lunar symbol"
              onClick={() => {
                if (++clicks.current === 5) {
                  clicks.current = 0;
                  show('Deep space');
                }
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <circle cx="12" cy="12" r="10" />
                {lunar && (
                  <path
                    fill="currentColor"
                    d={
                      'M12 2 A10 10 0 0 ' +
                      (lunar.phase < 180 ? 1 : 0) +
                      ' 12 22 A' +
                      Math.abs(10 * Math.cos((lunar.phase * Math.PI) / 180)) +
                      ' 10 0 0 ' +
                      (Math.cos((lunar.phase * Math.PI) / 180) > 0
                        ? lunar.phase < 180
                          ? 0
                          : 1
                        : lunar.phase < 180
                          ? 1
                          : 0) +
                      ' 12 2'
                    }
                  />
                )}
              </svg>
            </button>
            <button onClick={() => show('Lunar calendar')} disabled={!lunar}>
              {lunar ? lunar.name + ' · ' + lunar.light : 'Lunar calendar'}
            </button>
          </div>
          <ThemeSwitcher />
        </div>
        <Wordmark />
        <div className="foot-credit">
          <span>© {new Date().getFullYear()} Vesper</span>
          <button onClick={() => show('Changelog')}>Build history ↗</button>
          <a href="https://github.com/Aryanlohri">Designed &amp; engineered by Aryan Lohri ↗</a>
        </div>
      </div>
      {modal}
    </footer>
  );
}
