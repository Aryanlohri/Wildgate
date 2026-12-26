'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { detectIntent, MODULES } from '@/lib/router';
import { validPair } from '@/lib/validation';
import { readHistory } from '@/lib/history';
import { useTone } from './ToneContext';
import { Glyph, Modal } from './Instruments';
type Choice = { name: string; href: string; info: string; number?: string; key?: string };
export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open || !document.querySelector('dialog[open]')) onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [open, onOpenChange]);
  return open ? <Picker close={() => onOpenChange(false)} /> : null;
}
function Picker({ close }: { close: () => void }) {
  const { tone, toggleTone } = useTone();
  const [q, set] = useState(''),
    [idx, select] = useState(0);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const [saved] = useState<Choice[]>(() => {
    const rows = readHistory()
      .slice(0, 4)
      .map((h) => ({ name: h.label, info: h.metric || 'Recent investigation', href: h.href }));
    try {
      const pins: string[] = JSON.parse(localStorage.getItem('wg:watchlist') || '[]');
      rows.push(
        ...pins
          .filter(validPair)
          .slice(0, 8)
          .map((name) => ({ name, href: '/repo/' + name, info: 'Pinned repository' })),
      );
    } catch {}
    return rows;
  });
  const term = q.trim().toLowerCase(),
    intent = detectIntent(q);
  const options: Choice[] = [
    ...saved.filter((s) => s.name.toLowerCase().includes(term)),
    ...MODULES.filter((m) =>
      [m.name, m.wing, m.tagline, ...m.keywords].some((x) => x.toLowerCase().includes(term)),
    ).map((m) => ({ name: m.name, number: m.number, info: m.tagline, href: m.href })),
  ];
  if (intent) {
    const direct = { name: intent.label, info: intent.hint, href: intent.href, key: intent.storageKey };
    if (options.length && !intent.storageKey) options.push(direct);
    else options.unshift(direct);
  }
  const active = options[idx];
  function go(item: Choice) {
    if (item.key) {
      try {
        sessionStorage.setItem(item.key, q);
      } catch {
        return;
      }
    }
    close();
    router.push(item.href);
  }
  useEffect(() => {
    ref.current?.children[idx]?.scrollIntoView({ block: 'nearest' });
  }, [idx]);
  return (
    <Modal wide label="Jump to an instrument" close={close}>
      <input
        autoFocus
        aria-label="Search instruments"
        className="wg-cmd__input"
        placeholder="Search or paste a GitHub target, URL, diff or log"
        value={q}
        onChange={(e) => {
          set(e.target.value);
          select(0);
        }}
        onPaste={(e) => {
          const text = e.clipboardData.getData('text');
          if (detectIntent(text)?.storageKey) {
            e.preventDefault();
            set(text);
            select(0);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && active) go(active);
          if (['ArrowUp', 'ArrowDown'].includes(e.key) && options.length) {
            e.preventDefault();
            select((idx + (e.key === 'ArrowUp' ? -1 : 1) + options.length) % options.length);
          }
        }}
      />
      <div className="obs-results">
        <div ref={ref} className="wg-cmd__list">
          {options.map((item, i) => {
            const pos = item.name.toLowerCase().indexOf(term);
            return (
              <button
                className="wg-cmd__item"
                key={i}
                aria-current={i === idx}
                onClick={() => go(item)}
                onFocus={() => select(i)}
                onPointerMove={() => {
                  if (idx !== i) select(i);
                }}
              >
                <span>
                  {term && pos >= 0 ? (
                    <>
                      {item.name.slice(0, pos)}
                      <mark>{item.name.slice(pos, pos + term.length)}</mark>
                      {item.name.slice(pos + term.length)}
                    </>
                  ) : (
                    item.name
                  )}
                </span>
                <small>{item.number || '↗'}</small>
              </button>
            );
          })}
          {!active && <p>No matching instruments</p>}
        </div>
        <section>
          {active?.number && <Glyph number={active.number} />}
          <h2>{active?.name}</h2>
          <p>{active?.info}</p>
          {active && (
            <button className="wg-btn" onClick={() => go(active)}>
              Open ↵
            </button>
          )}
        </section>
      </div>
      <button className="wg-btn wg-btn--sm" onClick={toggleTone}>
        Voice · {tone === 'wit' ? 'Dry Wit' : 'Executive'}
      </button>
    </Modal>
  );
}
