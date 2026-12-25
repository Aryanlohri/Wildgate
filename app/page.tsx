import { getSession } from '@/lib/auth';
import { LandingView } from '@/components/LandingView';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const session = await getSession();
  return <LandingView signedIn={Boolean(session)} />;
}
