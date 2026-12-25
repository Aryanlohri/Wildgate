'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { detectIntent, MODULES } from '@/lib/router';
import { readHistory, type HistoryEntry } from '@/lib/history';
import { useTone } from './ToneContext';

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
}) {
  const router = useRouter();
  const { tone, toggleTone } = useTone();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const [recents, setRecents] = useState<HistoryEntry[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQ('');
      setIdx(0);
      setRecents(readHistory().slice(0, 4));
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const intent = useMemo(() => (q.trim() ? detectIntent(q) : null), [q]);

  const matches = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return MODULES;
    return MODULES.filter(
      (m) =>
        m.name.toLowerCase().includes(term) ||
        m.wing.toLowerCase().includes(term) ||
        m.tagline.toLowerCase().includes(term) ||
        m.keywords.some((k) => k.includes(term)),
    );
  }, [q]);

  const go = (href: string, storageKey?: 'wg:raw-diff' | 'wg:raw-log', raw?: string) => {
    if (storageKey && raw) {
      try {
        sessionStorage.setItem(storageKey, raw);
      } catch {
        // Ignore storage errors
      }
    }
    onOpenChange(false);
    router.push(href);
  };

  if (!open) return null;

  return (
    <div
      className="wg-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Wildgate Command Palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onOpenChange(false);
      }}
    >
      <div className="wg-cmd">
        <input
          ref={inputRef}
          className="wg-cmd__input"
          placeholder="Type a module, GitHub user, owner/repo, URL, or user vs user..."
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setIdx(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setIdx((v) => Math.min(matches.length - 1, v + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setIdx((v) => Math.max(0, v - 1));
            } else if (e.key === 'Enter') {
              e.preventDefault();
              if (intent && matches.length === 0) {
                go(intent.href, intent.storageKey, q);
              } else if (matches[idx]) {
                go(matches[idx].href);
              } else if (intent) {
                go(intent.href, intent.storageKey, q);
              }
            }
          }}
        />
        <div className="wg-cmd__list">
          {!q.trim() && recents.length > 0 && (
            <div style={{ padding: '6px 12px 4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--mono)', fontSize: '0.64rem', letterSpacing: '0.14em', color: 'var(--text-quiet)', textTransform: 'uppercase' }}>
                Recent Investigations
              </span>
              <button
                type="button"
                className="wg-btn wg-btn--sm wg-btn--ghost"
                style={{ height: 22, padding: '0 8px', fontSize: '0.68rem' }}
                onClick={toggleTone}
              >
                Tone: {tone === 'executive' ? 'Executive' : 'Dry Wit'}
              </button>
            </div>
          )}
          {!q.trim() &&
            recents.map((r) => (
              <button
                key={r.id}
                type="button"
                className="wg-cmd__item"
                onClick={() => go(r.href)}
              >
                <div>
                  <div style={{ fontWeight: 500, fontSize: '0.86rem' }}>{r.label}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>
                    {r.metric ?? r.kind}
                  </div>
                </div>
                <span className="wg-badge">{r.kind}</span>
              </button>
            ))}

          {intent && (
            <button
              type="button"
              className="wg-cmd__item wg-cmd__item--active"
              onClick={() => go(intent.href, intent.storageKey, q)}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.88rem', color: '#cfeaff' }}>
                  Route to {intent.label}
                </div>
                <div style={{ fontSize: '0.76rem', color: '#9297a0' }}>{intent.hint}</div>
              </div>
              <span className="wg-kbd">↵</span>
            </button>
          )}

          {matches.map((m, i) => (
            <button
              key={m.id}
              type="button"
              className={`wg-cmd__item${!intent && i === idx ? ' wg-cmd__item--active' : ''}`}
              onClick={() => go(m.href)}
            >
              <div>
                <div style={{ fontWeight: 500, fontSize: '0.88rem' }}>
                  <span style={{ color: '#9297a0', fontFamily: 'var(--mono)', marginRight: 8 }}>
                    {m.number}
                  </span>
                  {m.name}
                </div>
                <div style={{ fontSize: '0.76rem', color: '#9297a0' }}>{m.tagline}</div>
              </div>
              <span className={`wg-badge wg-badge--${m.accent}`}>{m.wing}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
