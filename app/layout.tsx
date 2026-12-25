import './globals.css';
import { Inter, Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import { SiteHeader } from '@/components/SiteHeader';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const display = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const mono = JetBrains_Mono({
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
      className={`${inter.variable} ${display.variable} ${mono.variable}`}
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
