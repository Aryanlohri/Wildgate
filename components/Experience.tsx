'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import { playTick } from '@/lib/sound';
import { reduced } from './Instruments';
import 'lenis/dist/lenis.css';

type Note = { message: string; undo?: () => void; id: number };
function Notices() {
  const [notes, set] = useState<Note[]>([]);
  useEffect(() => {
    let id = 0;
    const timers = new Set<number>();
    function add(e: Event) {
      const item = { ...(e as CustomEvent).detail, id: ++id };
      playTick();
      set((n) => [...n.slice(-2), item]);
      const timer = window.setTimeout(() => {
        set((n) => n.filter((t) => t.id !== item.id));
        timers.delete(timer);
      }, 4500);
      timers.add(timer);
    }
    window.addEventListener('wg-notify', add);
    return () => {
      window.removeEventListener('wg-notify', add);
      timers.forEach(clearTimeout);
    };
  }, []);
  return (
    <aside className="obs-notes" aria-live="polite">
      {notes.map((n) => (
        <div key={n.id}>
          <i /> {n.message}{' '}
          {n.undo && (
            <button
              onClick={() => {
                n.undo?.();
                set((ns) => ns.filter((t) => t !== n));
              }}
            >
              Undo
            </button>
          )}
        </div>
      ))}
    </aside>
  );
}

// Capture the real canvas or title before navigation. Animate only after the destination exists.
function transitions() {
  let pending: { node: HTMLElement; rect: DOMRect; selector: string; path: string } | undefined,
    timeout = 0;
  const cleanup = () => {
    pending?.node.remove();
    pending = undefined;
    clearTimeout(timeout);
  };
  function capture(e: MouseEvent) {
    const link = (e.target as Element)?.closest<HTMLAnchorElement>('a[href]');
    if (!link || link.target || e.ctrlKey || e.metaKey || e.shiftKey || e.button || reduced()) return;
    cleanup();
    const isRepo = link.matches('.dash-repo-open');
    const source = isRepo
      ? link.querySelector<HTMLElement>('strong,h3')
      : link.pathname === '/dashboard'
        ? document.querySelector<HTMLCanvasElement>('.wl-hero--landing canvas')
        : null;
    if (!source) return;
    const rect = source.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) return;
    const node = source.cloneNode(true) as HTMLElement;
    if (source instanceof HTMLCanvasElement)
      (node as HTMLCanvasElement).getContext('2d')?.drawImage(source, 0, 0);
    node.removeAttribute('class');
    node.setAttribute('aria-hidden', 'true');
    pending = {
      node,
      rect,
      selector: isRepo ? '.wg-grade-hero h1 a' : '.dash-hero-grid canvas',
      path: link.pathname,
    };
    timeout = window.setTimeout(cleanup, 7000);
  }
  const observe = new MutationObserver(() => {
    if (!pending || location.pathname !== pending.path) return;
    const target = document.querySelector(pending.selector);
    if (!target) return;
    const { rect, node } = pending;
    pending = undefined;
    requestAnimationFrame(() => {
      const end = target.getBoundingClientRect();
      Object.assign(node.style, {
        position: 'fixed',
        top: rect.top + 'px',
        left: rect.left + 'px',
        width: rect.width + 'px',
        height: rect.height + 'px',
        zIndex: 80,
        pointerEvents: 'none',
        transformOrigin: 'top left',
        whiteSpace: 'nowrap',
      });
      document.body.appendChild(node);
      const anim = node.animate(
        [
          { opacity: 0.8 },
          {
            transform:
              'translate(' +
              (end.left - rect.left) +
              'px,' +
              (end.top - rect.top) +
              'px) scale(' +
              end.width / rect.width +
              ',' +
              end.height / rect.height +
              ')',
            opacity: 0,
          },
        ],
        { duration: 570, easing: 'cubic-bezier(.2,.65,.24,1)' },
      );
      anim.onfinish = () => node.remove();
      anim.oncancel = () => node.remove();
    });
  });
  observe.observe(document.body, { childList: true, subtree: true });
  document.addEventListener('click', capture, true);
  return () => {
    cleanup();
    observe.disconnect();
    document.removeEventListener('click', capture, true);
  };
}

export function Experience() {
  const path = usePathname(),
    [focus, setFocus] = useState(false);
  const cursor = useRef<HTMLSpanElement>(null);
  const workspace =
    /^\/(dashboard|repo|night-watch|war|blackbox|arena|crime-scene|speed-duel|org|dark-matter)(\/|$)/.test(
      path,
    );
  useEffect(transitions, []);
  useEffect(() => {
    const scheme = matchMedia('(prefers-color-scheme:light)');
    function sync() {
      if (localStorage.getItem('wg:theme') === 'system')
        document.documentElement.dataset.theme = scheme.matches ? 'paper' : 'eclipse';
    }
    scheme.addEventListener('change', sync);
    return () => scheme.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    setFocus(false);
    function key(e: KeyboardEvent) {
      if (
        !workspace ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat ||
        document.querySelector('dialog[open]') ||
        (e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]')
      )
        return;
      if (e.key === 'Escape') setFocus(false);
      if (e.key.toLowerCase() === 'f') setFocus((f) => !f);
    }
    window.addEventListener('keydown', key);
    let stop = () => {},
      generation = 0;
    async function setup() {
      stop();
      const version = ++generation;
      if (path !== '/' || reduced() || !matchMedia('(pointer:fine)').matches) return;
      const { default: Lenis } = await import('lenis');
      if (version !== generation) return;
      const scroll = new Lenis({
        autoRaf: true,
        lerp: 0.16,
        smoothWheel: true,
        allowNestedScroll: true,
        anchors: true,
        prevent: () => !!document.querySelector('dialog[open]'),
      });
      stop = () => scroll.destroy();
    }
    const motion = matchMedia('(prefers-reduced-motion:reduce)');
    motion.addEventListener('change', setup);
    window.addEventListener('wg-motion', setup);
    void setup();
    return () => {
      generation++;
      stop();
      motion.removeEventListener('change', setup);
      window.removeEventListener('wg-motion', setup);
      window.removeEventListener('keydown', key);
    };
  }, [path, workspace]);
  useEffect(() => {
    document.body.classList.toggle('obs-focus', focus);
    return () => document.body.classList.remove('obs-focus');
  }, [focus]);
  useEffect(() => {
    if (!matchMedia('(pointer:fine)').matches) return;
    let magnet: HTMLElement | null = null;
    function move(e: PointerEvent) {
      const target = e.target as HTMLElement,
        el = cursor.current;
      if (!el) return;
      if (reduced()) {
        el.hidden = true;
        return;
      }
      const action = target.closest('.wl-moon__grab,.lp-index__row,.dash-repo-open,.wg-module-card');
      el.hidden = !action;
      if (action) {
        el.textContent = action.matches('.wl-moon__grab')
          ? '＋ DRAG'
          : action.matches('.dash-repo-open')
            ? 'INSPECT'
            : 'OPEN';
        el.style.transform =
          'translate3d(' +
          Math.min(innerWidth - 82, e.clientX + 15) +
          'px,' +
          Math.min(innerHeight - 38, e.clientY + 16) +
          'px,0)';
      }
      const next = target.closest<HTMLElement>('.wg-btn--primary,.orbit-top');
      if (magnet && magnet !== next) magnet.style.translate = '';
      magnet = next;
      if (next) {
        const rect = next.getBoundingClientRect();
        next.style.translate =
          ((e.clientX - rect.left) / rect.width - 0.5) * 8 +
          'px ' +
          ((e.clientY - rect.top) / rect.height - 0.5) * 6 +
          'px';
      }
    }
    document.addEventListener('pointermove', move);
    return () => document.removeEventListener('pointermove', move);
  }, []);
  return (
    <>
      <div className="obs-air" aria-hidden />
      <span className="obs-cursor" hidden ref={cursor} aria-hidden />
      <Notices />
      {workspace && (
        <button
          className="obs-focus-btn"
          aria-pressed={focus}
          onClick={() => setFocus(!focus)}
          title="Toggle focus mode (F)"
        >
          {focus ? 'Exit focus · Esc' : '⛶  Focus'}
        </button>
      )}
    </>
  );
}
