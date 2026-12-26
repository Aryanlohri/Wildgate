import { getRepoForensics } from '@/lib/github';

function esc(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function GET(req: Request, context: { params: Promise<{ owner: string; repo: string }> }) {
  const { owner, repo } = await context.params;
  const { searchParams } = new URL(req.url);
  const metric = searchParams.get('metric') || 'grade';
  const paper = searchParams.get('theme') === 'paper';

  if (
    !['grade', 'bus', 'pulse'].includes(metric) ||
    !['paper', 'horizon'].includes(searchParams.get('theme') || 'horizon')
  )
    return Response.json({ error: 'Unknown badge option.' }, { status: 400 });
  let left = 'vesper';
  let right = 'unavailable';
  let dot = '#8f8b84';

  try {
    const data = await getRepoForensics(owner, repo);
    if (metric === 'bus') {
      left = 'bus factor';
      right = `${data.busFactor.score} (${data.busFactor.riskLabel})`;
      dot = data.busFactor.score <= 1 ? '#e57a6e' : data.busFactor.score === 2 ? '#e6dfd5' : '#c2d4c4';
    } else if (metric === 'pulse') {
      left = 'repo pulse';
      right = `${data.graveyard.status} · ${data.graveyard.daysSincePush}d`;
      dot = data.graveyard.status === 'Alive' ? '#c2d4c4' : '#e57a6e';
    } else {
      left = 'vesper grade';
      right = `${data.readiness.grade} (${data.readiness.score}/100)`;
      dot = data.readiness.score >= 80 ? '#c2d4c4' : data.readiness.score >= 60 ? '#e6dfd5' : '#e57a6e';
    }
  } catch {
    // Graceful unavailable badge
  }

  const lw = Math.max(82, left.length * 7.6 + 22);
  const rw = Math.max(84, right.length * 7.2 + 28);
  const w = Math.round(lw + rw);
  const bgL = paper ? '#f5f3ee' : '#0b0b0d';
  const bgR = paper ? '#ffffff' : '#161619';
  const fgL = paper ? '#5c5f66' : '#a8a49c';
  const fgR = paper ? '#121417' : '#f4f2ee';
  const stroke = paper ? 'rgba(18,20,23,0.18)' : 'rgba(242,238,232,0.18)';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="24" viewBox="0 0 ${w} 24" role="img" aria-label="${esc(left)}: ${esc(right)}">
  <rect x="0.5" y="0.5" width="${w - 1}" height="23" rx="6" fill="${bgL}" stroke="${stroke}"/>
  <rect x="${lw}" y="1" width="${rw - 1}" height="22" rx="5" fill="${bgR}"/>
  <circle cx="11" cy="12" r="3" fill="${dot}"/>
  <text x="20" y="16" fill="${fgL}" font-family="ui-monospace, monospace" font-size="11" letter-spacing="0.5">${esc(left)}</text>
  <text x="${lw + rw / 2}" y="16" text-anchor="middle" fill="${fgR}" font-family="ui-monospace, monospace" font-size="11" font-weight="600">${esc(right)}</text>
</svg>`;

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=600, s-maxage=600',
    },
  });
}
