import { getNightWatch, GitHubError } from '@/lib/github';
import { NightWatchView } from '@/components/NightWatchView';

export const dynamic = 'force-dynamic';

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
    const msg =
      err instanceof GitHubError ? err.message : 'Unable to reach GitHub right now.';
    return <NightWatchView initialUser={user} data={null} error={msg} />;
  }
}
