import './globals.css';
import { Experience } from '@/components/Experience';
import './experience.css';
import { DM_Sans, Instrument_Serif, IBM_Plex_Mono } from 'next/font/google';
import { SiteHeader } from '@/components/SiteHeader';
import { ToneProvider } from '@/components/ToneContext';

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-inter',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500', '600'],
  display: 'swap',
});

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: 'Vesper — Orbital Engineering Intelligence',
  description:
    'One moon. Eleven precision lenses for code forensics, repository risk, latency probes, diff audits, and incident postmortems.',
};

const themeBootScript = `try{var t=localStorage.getItem('wg:theme');document.documentElement.setAttribute('data-theme',t==='paper'?'paper':'eclipse')}catch(e){}`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="eclipse"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${dmSans.variable} ${instrumentSerif.variable} ${plexMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <ToneProvider>
          <SiteHeader />
          <Experience />
          {children}
        </ToneProvider>
      </body>
    </html>
  );
}
