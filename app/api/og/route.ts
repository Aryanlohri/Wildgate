function esc(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const title = (searchParams.get('title') ?? 'Wildgate').slice(0, 64);
  const eyebrow = (searchParams.get('eyebrow') ?? 'Orbital Engineering Intelligence').slice(0, 48);
  const stat = (searchParams.get('stat') ?? '11 Lenses').slice(0, 28);
  const subtitle = (searchParams.get('subtitle') ?? 'Repo risk, commit forensics, latency probes & local diff audits').slice(0, 90);
  const paper = searchParams.get('theme') === 'paper';

  const bg = paper ? '#f5f3ee' : '#070708';
  const fg = paper ? '#121417' : '#f4f2ee';
  const muted = paper ? '#5c5f66' : '#8f8b84';
  const accent = paper ? '#121417' : '#ece8e1';
  const line = paper ? 'rgba(18,20,23,0.14)' : 'rgba(242,238,232,0.14)';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="corona" cx="79%" cy="49%" r="40%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="${paper ? '0.06' : '0.16'}"/>
      <stop offset="100%" stop-color="${bg}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="orb" cx="35%" cy="32%" r="72%">
      <stop offset="0%" stop-color="${paper ? '#45484f' : '#f4f2ee'}"/>
      <stop offset="52%" stop-color="${paper ? '#1d2026' : '#585550'}"/>
      <stop offset="100%" stop-color="${paper ? '#0b0c0e' : '#0a0a0c'}"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="${bg}"/>
  <rect width="1200" height="630" fill="url(#corona)"/>
  <rect x="34" y="34" width="1132" height="562" rx="22" fill="none" stroke="${line}"/>
  <ellipse cx="945" cy="316" rx="210" ry="54" fill="none" stroke="${accent}" stroke-opacity="0.32" stroke-width="1.4" transform="rotate(-18 945 316)"/>
  <circle cx="945" cy="312" r="134" fill="url(#orb)"/>
  <circle cx="902" cy="282" r="20" fill="${bg}" fill-opacity="0.38"/>
  <circle cx="964" cy="264" r="12" fill="${bg}" fill-opacity="0.28"/>
  <circle cx="934" cy="350" r="15" fill="${bg}" fill-opacity="0.32"/>
  <text x="86" y="132" fill="${muted}" font-family="ui-monospace, monospace" font-size="16" letter-spacing="3.5">${esc(eyebrow.toUpperCase())}</text>
  <text x="86" y="232" fill="${fg}" font-family="Georgia, serif" font-size="68">${esc(title)}</text>
  <text x="86" y="342" fill="${accent}" font-family="Georgia, serif" font-style="italic" font-size="82">${esc(stat)}</text>
  <text x="86" y="408" fill="${muted}" font-family="system-ui, sans-serif" font-size="24">${esc(subtitle)}</text>
  <line x1="86" y1="504" x2="660" y2="504" stroke="${line}"/>
  <text x="86" y="544" fill="${muted}" font-family="ui-monospace, monospace" font-size="15" letter-spacing="2">WILDGATE · OBS-01</text>
</svg>`;

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
