import './globals.css';
import { DM_Sans, Instrument_Serif, IBM_Plex_Mono } from 'next/font/google';
import { SiteHeader } from '@/components/SiteHeader';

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
  title: 'Wildgate — Orbital Engineering Intelligence',
  description:
    'One moon. Eleven precision lenses for code forensics, repository risk, latency probes, diff audits, and incident postmortems.',
};

const themeBootScript = `try{var t=localStorage.getItem('wg:theme');if(t==='eclipse'||t==='paper'||t==='mare'){document.documentElement.setAttribute('data-theme',t)}else{document.documentElement.setAttribute('data-theme','eclipse')}}catch(e){}`;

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
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
