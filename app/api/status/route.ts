import { suspended } from '@/lib/policy';
import { configured } from '@/lib/sessions';
import { get } from '@/lib/store';
export async function GET() {
  const store = await get('check').then(
    () => true,
    () => false,
  );
  let upstream = 'Enabled';
  if (store && !suspended('github') && process.env.CHECK_GITHUB_STATUS === '1') {
    const check = await fetch('https://www.githubstatus.com/api/v2/status.json', {
      next: { revalidate: 120 },
      signal: AbortSignal.timeout(2500),
      redirect: 'error',
    })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    upstream = !check?.status?.indicator
      ? 'Unknown'
      : check.status.indicator === 'none'
        ? 'Operational'
        : 'Degraded';
  }
  const github = suspended('github') ? 'Suspended' : !store ? 'Unavailable' : upstream;
  return Response.json({
    'GitHub intelligence': github,
    'Website probes': suspended('probe') ? 'Suspended' : store ? 'Enabled' : 'Unavailable',
    'GitHub sign-in': configured() ? (store ? 'Enabled' : 'Unavailable') : 'Off',
    'Local analysis': 'Available',
  });
}
