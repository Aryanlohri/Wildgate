import type { Metadata } from 'next';
import { getRepoForensics, GitHubError } from '@/lib/github';
import { RepoForensicsView } from '@/components/RepoForensicsView';

export const dynamic = 'force-dynamic';

type Tab = 'blast' | 'graveyard' | 'bus' | 'tarot';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ owner: string; repo: string }>;
}): Promise<Metadata> {
  const { owner, repo } = await params;
  const slug = `${owner}/${repo}`;
  const og = `/api/og?eyebrow=${encodeURIComponent('Repository Dossier')}&title=${encodeURIComponent(slug)}&stat=${encodeURIComponent('Live X-Ray')}&subtitle=${encodeURIComponent('Health Grade · Blast Radius · Bus Factor · Graveyard')}`;
  return {
    title: `${slug} — Wildgate Dossier`,
    openGraph: {
      title: `${slug} — Wildgate Dossier`,
      images: [og],
    },
  };
}

export default async function RepoPage({
  params,
  searchParams,
}: {
  params: Promise<{ owner: string; repo: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { owner, repo } = await params;
  const sp = await searchParams;
  const tab: Tab =
    sp.tab === 'graveyard' || sp.tab === 'bus' || sp.tab === 'tarot' ? sp.tab : 'blast';
  const slug = `${owner}/${repo}`;

  try {
    const data = await getRepoForensics(owner, repo);
    return <RepoForensicsView initialTab={tab} initialSlug={slug} data={data} error={null} />;
  } catch (err) {
    const msg =
      err instanceof GitHubError ? err.message : 'Unable to reach GitHub right now.';
    return <RepoForensicsView initialTab={tab} initialSlug={slug} data={null} error={msg} />;
  }
}
