'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { CommandPalette } from './CommandPalette';

const NAV = [
  { href: '/night-watch/torvalds', label: 'Night Watch', match: '/night-watch' },
  { href: '/war?a=oven-sh/bun&b=denoland/deno', label: 'Orbit War', match: '/war' },
  { href: '/dark-matter', label: 'Dark Matter', match: '/dark-matter' },
  { href: '/crime-scene', label: 'Crime Scene', match: '/crime-scene' },
  { href: '/blackbox', label: 'Blackbox', match: '/blackbox' },
  { href: '/arena', label: 'Arena', match: '/arena' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="wg-nav">
        <Link href="/" className="wg-nav__brand">
          <span className="wg-nav__dot" aria-hidden="true" />
          <span>Wildgate</span>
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

        <button
          type="button"
          className="wg-kbd-btn"
          onClick={() => setOpen(true)}
          aria-label="Open command palette"
        >
          <span>Jump or paste…</span>
          <span className="wg-kbd">⌘K</span>
        </button>
      </header>

      <CommandPalette open={open} onOpenChange={setOpen} />
    </>
  );
}
