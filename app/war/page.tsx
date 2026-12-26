import { getNightWatch, getRepoForensics, GitHubError } from '@/lib/github';
import { OrbitWarView, type WarSide } from '@/components/OrbitWarView';

export const dynamic = 'force-dynamic';

async function loadSide(raw: string): Promise<WarSide> {
  const clean = raw.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/^@/, '');
  if(clean.split('/').length>2)throw new GitHubError(400,'Use a username or owner/repository.');
  if (clean.includes('/')) {
    const [owner, repo] = clean.split('/');
    const r = await getRepoForensics(owner, repo);
    const freshness = Math.max(0, 365 - Math.min(365, r.graveyard.daysSincePush));
    return {
      label: r.repo.full_name,
      kind: 'repo',
      metrics: [
        { name: 'Stars', value: r.repo.stargazers_count, display: r.repo.stargazers_count.toLocaleString('en-US') },
        { name: 'Forks', value: r.repo.forks_count, display: r.repo.forks_count.toLocaleString('en-US') },
        { name: 'Bus Factor', value: r.busFactor.score, display: String(r.busFactor.score) },
        { name: 'Freshness Score', value: freshness, display: `${r.graveyard.daysSincePush}d ago` },
        { name: 'Recent Commits', value: r.commitCount, display: String(r.commitCount) },
      ],
    };
  }
  const u = await getNightWatch(clean);
  return {
    label: `@${u.user.login}`,
    kind: 'user',
    metrics: [
      { name: 'Followers', value: u.user.followers, display: u.user.followers.toLocaleString('en-US') },
      { name: 'Public Repos', value: u.user.public_repos, display: u.user.public_repos.toLocaleString('en-US') },
      { name: 'Scanned Stars', value: u.totalStars, display: u.totalStars.toLocaleString('en-US') },
      { name: 'Midnight Commits %', value: u.afterMidnightPct, display: `${u.afterMidnightPct}%` },
      { name: 'Top Languages', value: u.topLanguages.length, display: String(u.topLanguages.length) },
    ],
  };
}

export default async function OrbitWarPage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const sp = await searchParams;
  const rawA = sp.a?.trim() || 'oven-sh/bun';
  const rawB = sp.b?.trim() || 'denoland/deno';

  try {
    const [sideA, sideB] = await Promise.all([loadSide(rawA), loadSide(rawB)]);
    if(sideA.kind!==sideB.kind)throw new GitHubError(400,'Compare two users or two repositories.');
    return <OrbitWarView initialA={rawA} initialB={rawB} sideA={sideA} sideB={sideB} error={null} />;
  } catch (err) {
    const msg =
      err instanceof GitHubError ? err.message : 'Failed to load contenders from GitHub.';
    return <OrbitWarView initialA={rawA} initialB={rawB} sideA={null} sideB={null} error={msg} />;
  }
}
