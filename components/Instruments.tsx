'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { MODULES } from '@/lib/router';
import { readHistory } from '@/lib/history';
import { Moon } from './Moon';

const paths = [
  'M16 3A9 9 0 1 0 21 16 10 10 0 0 1 16 3ZM12 14v3l2 1',
  'M12 3a9 9 0 1 0 .01 0M12 7a5 5 0 1 0 .01 0M12 12l9-9',
  'M3 15Q12 14 12 3Q13 14 21 15Q13 15 12 22Q11 15 3 15ZM4 8h4M6 6v4',
  'M4 4C-3 11 13 26 20 20S10-2 4 4ZM20 4C13-2-3 14 4 20S27 10 20 4Z',
  'M5 16L10 6 19 12 13 20 5 16M5 14a2 2 0 1 0 .01 0M10 4a2 2 0 1 0 .01 0M19 10a2 2 0 1 0 .01 0',
  'M7 3h13v16H7zM4 6v16h12M13 7v8M10 11h6',
  'M2 12Q12 1 22 12Q12 23 2 12ZM12 8a4 4 0 1 0 .01 0M1 8Q12 0 23 8',
  'M2 16Q10 16 17 5l-1 5M3 20Q15 19 22 7M17 5l-5 2',
  'M2 12h5l2-8 4 16 2-11 2 3h5M4 4h2M18 20h2',
  'M12 4a8 8 0 1 0 .01 0M12 1v6M12 17v6M1 12h6M17 12h6M12 11v2',
  'M12 5a8 8 0 1 0 6 3M10 2h4M12 13l5-7M12 12a1 1 0 1 0 .01 0',
];
export function Glyph({ number }: { number: string }) {
  return (
    <svg
      className="instrument-glyph"
      width="23"
      height="23"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={paths[Number(number) - 1]} />
    </svg>
  );
}
export function Modal({
  close,
  label,
  children,
  wide = false,
}: {
  close: () => void;
  label: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      data-lenis-prevent
      className={'obs-modal' + (wide ? ' wide' : '')}
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="obs-sheet">
        <header>
          <span className="obs-label">{label}</span>
          <button className="obs-close" onClick={close} aria-label="Close">
            ×
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function MapButton() {
  const [open, set] = useState(false);
  return (
    <>
      <button className="wg-btn wg-btn--sm" onClick={() => set(true)}>
        ✧ &nbsp; Observatory map
      </button>
      {open && <MapView close={() => set(false)} />}
    </>
  );
}
function MapView({ close }: { close: () => void }) {
  const [current, select] = useState(0);
  const [angle, rotate] = useState(0);
  const drag = useRef<{ x: number; a: number } | null>(null);
  const active = MODULES[current];
  const [history] = useState(() => readHistory());
  return (
    <Modal label="Observatory map · 11 instruments" close={close} wide>
      <div className="star-map">
        <div
          className="star-field"
          onPointerDown={(e) => {
            if ((e.target as Element).closest('button')) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, a: angle };
          }}
          onPointerMove={(e) => {
            if (drag.current) rotate(drag.current.a + (e.clientX - drag.current.x) * 0.008);
          }}
          onLostPointerCapture={() => (drag.current = null)}
        >
          <div className="star-core">
            <Moon variant="full" />
          </div>
          {MODULES.map((m, i) => {
            const t = angle + (i * 2 * Math.PI) / 11 - Math.PI / 2;
            const recent = history.some((h) => h.href.split('?')[0] === m.href.split('?')[0]);
            return (
              <button
                key={m.id}
                title={m.name}
                aria-label={m.name}
                aria-pressed={i === current}
                data-wing={m.wing}
                className={recent ? 'visited' : ''}
                style={{ left: 50 + 40 * Math.cos(t) + '%', top: 50 + 40 * Math.sin(t) + '%' }}
                onFocus={() => select(i)}
                onPointerEnter={() => select(i)}
                onClick={() => select(i)}
              >
                <Glyph number={m.number} />
                <small>{m.number}</small>
              </button>
            );
          })}
        </div>
        <div>
          <span className="obs-label">
            {active.number} / {active.wing}
          </span>
          <h2>{active.name}</h2>
          <p>{active.tagline}</p>
          <Link prefetch={false} className="wg-btn wg-btn--primary" href={active.href} onClick={close}>
            Launch instrument →
          </Link>
          <p className="obs-caption">
            Drag the orbit to rotate. Select a symbol to preview. Dots mark recent visits.
          </p>
        </div>
      </div>
    </Modal>
  );
}
export function reduced() {
  return (
    document.documentElement.dataset.motion === 'reduce' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
export function Count({ value }: { value: number }) {
  const [shown, show] = useState(value);
  const last = useRef(0);
  useEffect(() => {
    const start = performance.now(),
      from = last.current;
    last.current = value;
    if (reduced()) {
      show(value);
      return;
    }
    let frame = 0;
    function tick(t: number) {
      const p = Math.min(1, Math.max(0, (t - start) / 680));
      show(Math.round(from + (value - from) * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span aria-label={value.toLocaleString('en-US')}>{shown.toLocaleString('en-US')}</span>;
}
export function Duel({ a, b, share }: { a: string; b: string; share: number }) {
  const [skip, set] = useState(false);
  return (
    <div className={'obs-duel' + (skip ? ' skip' : '')}>
      <div>
        <Moon variant="full" progress={share} paused={skip} />
        <strong>{a}</strong>
      </div>
      <div className="obs-gravity">
        <i style={{ left: 100 * (1 - share) + '%' }} />
        <button onClick={() => set(!skip)}>{skip ? 'Replay' : 'Skip motion'}</button>
      </div>
      <div>
        <Moon variant="full" progress={1 - share} paused={skip} />
        <strong>{b}</strong>
      </div>
    </div>
  );
}
