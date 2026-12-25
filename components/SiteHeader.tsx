'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CommandPalette } from './CommandPalette';
import { ThemeSwitcher } from './ThemeSwitcher';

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
  const isHome = pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navClass = [
    'wg-nav',
    isHome && !scrolled ? 'wg-nav--transparent' : '',
    scrolled ? 'wg-nav--scrolled' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <header className={navClass}>
        <Link href="/" className="wg-nav__brand">
          <span className="wg-nav__dot" aria-hidden="true" />
          <span className="wg-display">Wildgate</span>
        </Link>

        <nav className="wg-nav__links" aria-label="Primary">
          {NAV.map((item) => (
            <Link
              key={item.match}
              href={item.href}
              className={`wg-nav__link${pathname.startsWith(item.match) ? ' wg-nav__link--active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ThemeSwitcher />
          <button
            type="button"
            className="wg-kbd-btn"
            onClick={() => setOpen(true)}
            aria-label="Open command palette"
          >
            <span>Jump…</span>
            <span className="wg-kbd">⌘K</span>
          </button>
          <Link href="/login" className="wg-btn wg-btn--sm wg-btn--primary">
            Sign in
          </Link>
        </div>
      </header>

      <CommandPalette open={open} onOpenChange={setOpen} />
    </>
  );
}
