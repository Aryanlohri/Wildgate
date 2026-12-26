import {Failure} from '@/components/Failure';
import {notFound} from 'next/navigation';
import type { Metadata } from 'next';
import { getNightWatch, GitHubError } from '@/lib/github';
import { NightWatchView } from '@/components/NightWatchView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ user: string }>;
}): Promise<Metadata> {
  const { user } = await params;
  const og = `/api/og?eyebrow=${encodeURIComponent('Night Watch')}&title=${encodeURIComponent(`@${user}`)}&stat=${encodeURIComponent('Commit Clock')}&subtitle=${encodeURIComponent('24-hour GitHub chronotype & sleep schedule analysis')}`;
  return {
    title: `@${user} — Night Watch · Vesper`,
    openGraph: {
      title: `@${user} — Night Watch · Vesper`,
      images: [og],
    },
  };
}

export default async function NightWatchPage({
  params,
}: {
  params: Promise<{ user: string }>;
}) {
  const { user } = await params;
  try {
    const data = await getNightWatch(user);
    return <NightWatchView initialUser={user} data={data} error={null} />;
  } catch (err) {
    if(err instanceof GitHubError&&err.status===404)notFound();
    return <Failure code={err instanceof GitHubError?err.status:502}/>;
  }
}
