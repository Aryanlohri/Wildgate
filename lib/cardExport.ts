import {redactSecrets} from './diffScan';
export function downloadSvgCard({
  filename,
  title,
  eyebrow,
  stat,
  subtitle,
  quote,
  accent = '#cfeaff',
}: {
  filename: string;
  title: string;
  eyebrow: string;
  stat: string;
  subtitle: string;
  quote: string;
  accent?: string;
}) {
  const esc = (s: string) =>
    redactSecrets(s).text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const wrapQuote = quote.length > 74 ? `${quote.slice(0, 74)}…` : quote;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="500" viewBox="0 0 960 500">
  <defs>
    <radialGradient id="glow" cx="78%" cy="46%" r="48%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#0b0b0b" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="orb" cx="35%" cy="32%" r="70%">
      <stop offset="0%" stop-color="#e8f6ff"/>
      <stop offset="48%" stop-color="${accent}" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#0e141f"/>
    </radialGradient>
  </defs>
  <rect width="960" height="500" rx="28" fill="#0b0b0b"/>
  <rect width="960" height="500" rx="28" fill="url(#glow)"/>
  <rect x="2" y="2" width="956" height="496" rx="26" fill="none" stroke="rgba(255,255,255,0.12)"/>
  <ellipse cx="740" cy="248" rx="168" ry="44" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.5" transform="rotate(-18 740 248)"/>
  <circle cx="740" cy="244" r="108" fill="url(#orb)"/>
  <circle cx="708" cy="222" r="16" fill="#0f172a" fill-opacity="0.42"/>
  <circle cx="752" cy="204" r="10" fill="#0f172a" fill-opacity="0.34"/>
  <circle cx="732" cy="272" r="13" fill="#0f172a" fill-opacity="0.3"/>
  <text x="64" y="92" fill="${accent}" font-family="ui-monospace, monospace" font-size="14" letter-spacing="3">${esc(eyebrow.toUpperCase())}</text>
  <text x="64" y="156" fill="#fafafa" font-family="Inter, system-ui, sans-serif" font-size="44" font-weight="600">${esc(title)}</text>
  <text x="64" y="228" fill="${accent}" font-family="Inter, system-ui, sans-serif" font-size="54" font-weight="700">${esc(stat)}</text>
  <text x="64" y="274" fill="#d3d6dc" font-family="Inter, system-ui, sans-serif" font-size="20">${esc(subtitle)}</text>
  <text x="64" y="362" fill="#9297a0" font-family="ui-monospace, monospace" font-size="15">${esc(wrapQuote)}</text>
  <text x="64" y="438" fill="#6d7480" font-family="ui-monospace, monospace" font-size="13">VESPER · ORBITAL CODE FORENSICS</text>
</svg>`;

  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
