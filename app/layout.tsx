import './globals.css';
import { SiteFooter } from '@/components/SiteFooter';
import { Experience } from '@/components/Experience';
import './experience.css';

import { headers } from 'next/headers';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/dm-sans/latin-700.css';
import localFont from 'next/font/local';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import { SiteHeader } from '@/components/SiteHeader';
import { ToneProvider } from '@/components/ToneContext';

const display = localFont({
  src: [
    {
      path: '../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2',
      weight: '400',
      style: 'italic',
    },
  ],
  variable: '--vesper-serif',
  preload: true,
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
});

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: 'Vesper — Orbital Engineering Intelligence',
  description:
    'One moon. Eleven precision lenses for code forensics, repository risk, latency probes, diff audits, and incident postmortems.',
};

// Decide before the first paint so returning visitors never see a flash of the loader.
const themeBootScript = `
  (function () {
    var root = document.documentElement;
    try {
      var theme = localStorage.getItem('wg:theme');
      root.dataset.motion = localStorage.getItem('wg:motion') || 'auto';
      if (theme === 'paper' || (theme === 'system' && matchMedia('(prefers-color-scheme:light)').matches)) {
        root.dataset.theme = 'paper';
      }
    } catch {}
    root.dataset.intro = location.hash ? 'seen' : 'play';
    try {
      if (sessionStorage.getItem('wg:intro-seen-v2') === '1') root.dataset.intro = 'seen';
    } catch {}
    // Keep the server-rendered page usable even if the app bundle never arrives.
    if (location.pathname === '/' && root.dataset.intro === 'play') {
      setTimeout(function () {
        if (root.dataset.intro === 'play') root.dataset.intro = 'seen';
      }, 6000);
    }
  })();
`;

export default async function Layout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html
      lang="en"
      className={display.variable}
      data-theme="eclipse"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <ToneProvider>
          <SiteHeader />
          <Experience />
          {children}
          <SiteFooter />
        </ToneProvider>
      </body>
    </html>
  );
}
