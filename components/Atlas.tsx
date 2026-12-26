'use client';
import { useState, useEffect, useRef } from 'react';
import type { RepoForensicsReport, NightWatchReport } from '@/lib/github';
import { ActivityStrip } from './ActivityStrip';
import { Modal, Count } from './Instruments';
import { notify } from '@/lib/feedback';

type Snapshot = {
  name: string;
  time: number;
  score: number;
  grade: string;
  bus: number;
  activity: number[];
  share: number;
};
export function Timeline({ data }: { data: RepoForensicsReport }) {
  const [items, set] = useState<Snapshot[]>([]),
    [idx, select] = useState(0);
  useEffect(() => {
    const clear = () => set([]);
    window.addEventListener('wg-history', clear);
    try {
      if (localStorage.getItem('wg:private') !== 'on') {
        const name = data.repo.full_name;
        const sample: Snapshot = {
          name,
          time: data.fetchedAt,
          score: data.readiness.score,
          grade: data.readiness.grade,
          bus: data.busFactor.score,
          activity: data.hoursUtc,
          share: data.busFactor.contributors[0]?.sharePct ?? 0,
        };
        const saved: Snapshot[] = JSON.parse(localStorage.getItem('wg:snapshots') || '[]');
        const next = [...saved.filter((x) => x.name !== name || x.time !== sample.time), sample].slice(-96);
        localStorage.setItem('wg:snapshots', JSON.stringify(next));
        const mine = next.filter((x) => x.name === name);
        set(mine);
        select(mine.length - 1);
      }
    } catch {
      set([]);
    }
    return () => window.removeEventListener('wg-history', clear);
  }, [data]);
  const s = items[idx];
  if (!s) return null;
  const change = s.score - items[0].score;
  return (
    <details className="wg-panel atlas-time">
      <summary>
        Investigation timeline · {items.length} local {items.length === 1 ? 'snapshot' : 'snapshots'}
      </summary>
      <div className="atlas-line">
        <div
          className="atlas-phase"
          style={{
            background:
              'linear-gradient(100deg,var(--phosphor) ' + s.score + '%,var(--border) ' + s.score + '%)',
          }}
        />
        <div>
          <strong>
            {s.grade} · <Count value={s.score} />
            /100
          </strong>{' '}
          · {change > 0 ? '+' : ''}
          {change} since first snapshot
          <p>
            Bus factor {s.bus} · Top contributor {s.share}% · {new Date(s.time).toLocaleString()}
          </p>
        </div>
      </div>
      {items.length > 1 ? (
        <input
          aria-label="Select saved scan"
          type="range"
          min="0"
          max={items.length - 1}
          value={idx}
          onChange={(e) => select(+e.target.value)}
        />
      ) : (
        <p>Inspect again later to compare changes on this device.</p>
      )}
      <ActivityStrip key={s.time} hoursUtc={s.activity} label="Snapshot activity · UTC" />
    </details>
  );
}

export function Atlas({ data }: { data: RepoForensicsReport | NightWatchReport }) {
  const [open, set] = useState(false),
    ref = useRef<SVGSVGElement>(null);
  const repo = 'repo' in data;
  const name = repo ? data.repo.full_name : '@' + data.user.login;
  const stars = repo
    ? data.busFactor.contributors.map((c) => ({ name: c.login, count: c.commits }))
    : data.topLanguages;
  const activity = repo ? data.commitCount : data.analyzedCommits;
  const created = repo ? data.repo.created_at : data.user.created_at;
  const seed = Array.from(name + created).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
  function save() {
    if (!ref.current) return;
    const svg = ref.current.cloneNode(true) as SVGSVGElement;
    svg.removeAttribute('class');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }),
    );
    a.download = name.replace('/', '-') + '-constellation.svg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1200);
    notify('Constellation exported');
  }
  return (
    <>
      <button className="wg-btn wg-btn--sm no-print" onClick={() => set(true)}>
        ✧ Constellation
      </button>
      {open && (
        <Modal label="Personal constellation" close={() => set(false)} wide>
          <svg
            ref={ref}
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 800 440"
            className="obs-chart"
            role="img"
            aria-label={name + ' constellation'}
          >
            <rect width="800" height="440" fill="#0b0908" />
            {Array.from({ length: 140 }, (_, i) => (
              <circle
                key={i}
                cx={400 + 395 * Math.sin(seed + i * 2.1)}
                cy={220 + 210 * Math.cos(seed + i * 13.2)}
                r={i % 4 === 0 ? 1 : 0.5}
                fill="#eed8bb"
                opacity=".48"
              />
            ))}
            <g stroke="#e3ceb0" fill="none">
              <ellipse cx="400" cy="214" rx="252" ry="135" transform="rotate(-9 400 214)" opacity=".32" />
              {stars.slice(0, 10).map((p, i) => {
                const t = (i * 2 * Math.PI) / Math.min(10, stars.length) + (seed % 6);
                const x = 400 + 248 * Math.cos(t),
                  y = 214 + 132 * Math.sin(t) - 38 * Math.cos(t);
                return (
                  <g key={i}>
                    <line x1="400" y1="214" x2={x} y2={y} opacity=".29" />
                    <circle cx={x} cy={y} r={3 + Math.sqrt(p.count)} fill="#d3bd9e" />
                    <text
                      x={x}
                      y={y + 30}
                      textAnchor="middle"
                      stroke="none"
                      fill="#fff7e8"
                      fontSize="14"
                      fontFamily="monospace"
                    >
                      {p.name.slice(0, 22)} · {p.count}
                    </text>
                  </g>
                );
              })}
            </g>
            <circle cx="400" cy="214" r="63" fill="#0b0908" />
            <g
              style={{
                transformOrigin: '400px 214px',
                animationDuration: Math.max(18, 90 - activity / 2) + 's',
              }}
              className="atlas-spin"
            >
              {Array.from({ length: 360 }, (_, i) => {
                const t = i * 2.39996 + seed,
                  r = Math.sqrt(i / 360) * 60;
                return (
                  <circle
                    key={i}
                    cx={400 + Math.cos(t) * r}
                    cy={214 + Math.sin(t) * r}
                    r={1 + (i % 3) * 0.3}
                    fill="#f1e1ca"
                    opacity={0.45 + Math.cos(t) * 0.24 + Math.min(activity, 100) * 0.002}
                  />
                );
              })}
            </g>
            <text x="26" y="42" fontFamily="Georgia" fontSize="24" fill="#f1e1ca">
              {name}
            </text>
            <text x="26" y="415" fontSize="14" fontFamily="monospace" fill="#b7a78e">
              VESPER / {repo ? 'CONTRIBUTORS · COMMITS' : 'LANGUAGES · REPOSITORIES'} / {activity} SAMPLED
              COMMITS
            </text>
          </svg>
          <p>
            {stars.length
              ? repo
                ? 'Up to ten contributors, sized by commits in the sample.'
                : 'Each satellite shows a language and its public repository count.'
              : 'No satellite data in this sample.'}
          </p>
          <ul className="atlas-key">
            {stars.slice(0, 10).map((p, i) => (
              <li key={i}>
                {p.name} · {p.count}
              </li>
            ))}
          </ul>
          <button className="wg-btn" onClick={save}>
            Export SVG ↓
          </button>
        </Modal>
      )}
    </>
  );
}
