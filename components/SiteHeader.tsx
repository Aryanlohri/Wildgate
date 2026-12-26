'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CommandPalette } from './CommandPalette';
import { ThemeSwitcher } from './ThemeSwitcher';
import { isSoundEnabled, playTick, setSoundEnabled } from '@/lib/sound';

const NAV = [
  { href: '/dashboard', label: 'Dashboard', match: '/dashboard' },
  { href: '/night-watch/torvalds', label: 'Night Watch', match: '/night-watch' },
  { href: '/dark-matter', label: 'Dark Matter', match: '/dark-matter' },
  { href: '/crime-scene', label: 'Crime Scene', match: '/crime-scene' },
  { href: '/arena', label: 'Arena', match: '/arena' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const isHome = pathname === '/';

  useEffect(() => {
    const sync=()=>setSoundOn(isSoundEnabled());sync();window.addEventListener('wg-sound',sync);
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {window.removeEventListener('scroll', onScroll);window.removeEventListener('wg-sound',sync)};
  }, []);

  // Fluid sliding active pill indicator inside the floating nav dock
  useLayoutEffect(() => {
    const navEl = navRef.current;
    const pillEl = pillRef.current;
    if (!navEl || !pillEl) return;
    const active = navEl.querySelector<HTMLAnchorElement>('.wg-nav__link--active');
    if (!active) {
      pillEl.style.opacity = '0';
      return;
    }
    pillEl.style.opacity = '1';
    pillEl.style.width = `${active.offsetWidth}px`;
    pillEl.style.transform = `translateX(${active.offsetLeft}px)`;
  }, [pathname]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playTick(740, 0.06, 0.032);
  };

  return (
    <>
      <div className={`wg-nav-shell${isHome && !scrolled ? ' is-top-home' : ''}${scrolled ? ' is-scrolled' : ''}`}>
        <header className="wg-nav-dock">
          <Link prefetch={false}
            href="/"
            className="wg-nav__brand"
            onClick={() => playTick(520, 0.03, 0.02)}
          >
            <span className="wg-nav__dot" aria-hidden="true" />
            <span className="wg-display">Vesper</span>
          </Link>

          <nav ref={navRef} className="wg-nav-pills" aria-label="Primary">
            <span ref={pillRef} className="wg-nav-pill-slider" aria-hidden="true" />
            {NAV.map((item) => (
              <Link prefetch={false}
                key={item.match}
                href={item.href}
                onClick={() => playTick(620, 0.03, 0.02)}
                className={`wg-nav__link${pathname.startsWith(item.match) ? ' wg-nav__link--active' : ''}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="wg-nav-actions">
            <button
              type="button"
              className={`wg-icon-btn${soundOn ? ' is-on' : ''}`}
              onClick={toggleSound}
              aria-label={soundOn ? 'Mute observatory audio' : 'Enable subtle observatory audio'}
              title={soundOn ? 'Sound on' : 'Sound muted'}
            >
              {soundOn ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              )}
            </button>

            <ThemeSwitcher />

            <button
              type="button"
              className="wg-kbd-btn"
              onClick={() => {
                playTick(680, 0.03, 0.02);
                setOpen(true);
              }}
              aria-label="Open command palette"
            >
              <span>Jump</span>
              <span className="wg-kbd">⌘K</span>
            </button>

            <Link prefetch={false} href="/login" className="wg-btn wg-btn--sm wg-btn--primary wg-nav-signin">
              Sign in
            </Link>
          </div>
        </header>
      </div>

      <nav className="wg-mobile-dock" aria-label="Mobile navigation">
        <Link prefetch={false} href="/" className={`wg-mobile-dock__item${pathname === '/' ? ' is-active' : ''}`}>
          Home
        </Link>
        <Link prefetch={false} href="/dashboard" className={`wg-mobile-dock__item${pathname.startsWith('/dashboard') ? ' is-active' : ''}`}>
          Dash
        </Link>
        <Link prefetch={false} href="/night-watch/torvalds" className={`wg-mobile-dock__item${pathname.startsWith('/night-watch') ? ' is-active' : ''}`}>
          Watch
        </Link>
        <Link prefetch={false} href="/dark-matter" className={`wg-mobile-dock__item${pathname.startsWith('/dark-matter') ? ' is-active' : ''}`}>
          Probe
        </Link>
        <Link prefetch={false} href="/arena" className={`wg-mobile-dock__item${pathname.startsWith('/arena') ? ' is-active' : ''}`}>
          Arena
        </Link>
      </nav>

      <CommandPalette open={open} onOpenChange={setOpen} />
    </>
  );
}
