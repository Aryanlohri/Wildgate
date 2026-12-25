import Link from 'next/link';
import { Moon } from '@/components/Moon';

export default function NotFound() {
  return (
    <main className="wl-notfound">
      <div className="wl-notfound__code" aria-label="404">
        <span>4</span>
        <div className="wl-notfound__moon">
          <Moon variant="full" interactive={true} />
        </div>
        <span>4</span>
      </div>
      <p className="wl-hero__eyebrow">Coordinate lost in orbit</p>
      <p style={{ margin: 0, maxWidth: '44ch', color: 'var(--text-muted)', lineHeight: 1.6 }}>
        That route drifted past the terminator line. Double-check the repo name, or head back to
        the moon.
      </p>
      <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
        <Link href="/" className="wg-btn wg-btn--primary">
          Return to Wildgate
        </Link>
        <Link href="/arena" className="wg-btn">
          Play Zero-Day Orbit
        </Link>
      </div>
    </main>
  );
}
