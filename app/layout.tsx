import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';

export const metadata = {
  title: 'Wildgate — Orbital Code Forensics',
  description:
    'One moon, eleven developer forensics modules: Night Watch, Blast Radius, Graveyard, Orbit War, Bus Factor, Commit Tarot, Dark Matter, Speed Duel, Blackbox, PR Crime Scene, and Zero-Day Orbit.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
