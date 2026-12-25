import { redirect } from 'next/navigation';
import { getSession, isGitHubOAuthConfigured } from '@/lib/auth';
import { LoginView } from '@/components/LoginView';

export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (session) redirect('/dashboard');

  const sp = await searchParams;
  return <LoginView oauthReady={isGitHubOAuthConfigured()} error={sp.error ?? null} />;
}
