import {Failure} from '@/components/Failure';
import {validOwner} from '@/lib/validation';
import {notFound} from 'next/navigation';
import { ghFetch, GitHubError } from '@/lib/github';
import { OrgMatrixView, type OrgRepoRow } from '@/components/OrgMatrixView';

export const dynamic = 'force-dynamic';

export default async function OrgPage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  if(!validOwner(name.replace(/^@/, "")))notFound();
  const safe = encodeURIComponent(name.replace(/^@/, ''));
  try {
    const rawRepos = await ghFetch<any[]>(`/orgs/${safe}/repos?type=public&sort=pushed&per_page=30`).catch(() =>
      ghFetch<any[]>(`/users/${safe}/repos?type=public&sort=pushed&per_page=30`),
    );
    const rows: OrgRepoRow[] = (Array.isArray(rawRepos) ? rawRepos : []).map((r) => {
      const daysSincePush = Math.max(
        0,
        Math.floor((Date.now() - new Date(r.pushed_at).getTime()) / 86400000),
      );
      const status: OrgRepoRow['status'] = r.archived
        ? 'Archived'
        : daysSincePush >= 90
          ? 'Stale'
          : 'Active';
      const license =
        r.license?.spdx_id && r.license.spdx_id !== 'NOASSERTION' ? String(r.license.spdx_id) : null;
      return {
        full_name: r.full_name,
        name: r.name,
        description: r.description ?? null,
        language: r.language ?? null,
        stargazers_count: Number(r.stargazers_count) || 0,
        forks_count: Number(r.forks_count) || 0,
        open_issues_count: Number(r.open_issues_count) || 0,
        archived: Boolean(r.archived),
        license,
        pushed_at: r.pushed_at ?? '',
        daysSincePush,
        status,
      };
    });
    return <OrgMatrixView org={name} rows={rows} error={null} />;
  } catch (err) {
    if(err instanceof GitHubError&&err.status===404)notFound();
    return <Failure code={err instanceof GitHubError?err.status:502}/>;
  }
}
