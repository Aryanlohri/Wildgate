import {suspended} from '@/lib/policy';
import { getSession } from '@/lib/auth';
import { DashboardView, type DashboardRepo } from '@/components/DashboardView';

export const dynamic = 'force-dynamic';

const FEATURED_REPOS: DashboardRepo[] = [
  {
    full_name: 'vercel/next.js',
    description: 'The React Framework for the Web — high-churn monorepo ideal for Blast Radius.',
    language: 'JavaScript',
    stargazers_count: 130000,
    pushed_at: new Date().toISOString(),
  },
  {
    full_name: 'oven-sh/bun',
    description: 'Incredibly fast JavaScript runtime, bundler, test runner, and package manager.',
    language: 'Zig',
    stargazers_count: 76000,
    pushed_at: new Date().toISOString(),
  },
  {
    full_name: 'facebook/create-react-app',
    description: 'Classic archived legend — prime specimen for the Graveyard autopsy module.',
    language: 'JavaScript',
    stargazers_count: 103000,
    pushed_at: '2025-02-14T00:00:00Z',
  },
];

export default async function DashboardPage() {
  const session = await getSession();
  let repos: DashboardRepo[] = FEATURED_REPOS;
  let rateLimit: { remaining: number; limit: number } | null = null;

  if(suspended('github')){rateLimit=null} else if (session) {
    try {
      const headers = {
        Authorization: `Bearer ${session.accessToken}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Vesper-Observatory',
      };
      const res = await fetch('https://api.github.com/user/repos?sort=pushed&per_page=6', {
        headers,
        cache: 'no-store', redirect:'error',signal:AbortSignal.timeout(4500),
      });
      const rem = res.headers.get('x-ratelimit-remaining');
      const lim = res.headers.get('x-ratelimit-limit');
      if (rem && lim) rateLimit = { remaining: Number(rem), limit: Number(lim) };
      if (res.ok) {
        const list = (await res.json()) as any[];
        if (Array.isArray(list) && list.length > 0) {
          repos = list.map((r) => ({
            full_name: r.full_name,
            description: r.description ?? null,
            language: r.language ?? null,
            stargazers_count: Number(r.stargazers_count) || 0,
            pushed_at: r.pushed_at ?? '',
          }));
        }
      }
    } catch {
      // Fall back gracefully to featured repos
    }
  } else {
    try {
      const res = await fetch('https://api.github.com/rate_limit', {
        headers: { 'User-Agent': 'Vesper-Observatory' },
        cache: 'no-store', redirect:'error',signal:AbortSignal.timeout(4500),
      });
      if (res.ok) {
        const data = (await res.json()) as any;
        const core = data?.resources?.core;
        if (core) rateLimit = { remaining: Number(core.remaining), limit: Number(core.limit) };
      }
    } catch {
      // Ignore
    }
  }

  return (
    <DashboardView
      user={
        session
          ? { login: session.login, name: session.name, avatar_url: session.avatar_url }
          : null
      }
      repos={repos}
      rateLimit={rateLimit}
    />
  );
}
