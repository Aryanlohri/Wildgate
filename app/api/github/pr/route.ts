import { ghFetchText, GitHubError } from '@/lib/github';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rateLimit';

export async function GET(req: Request) {
  const rl = checkRateLimit(`gh-pr:${getClientIp(req)}`, 20, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const { searchParams } = new URL(req.url);
  const raw = searchParams.get('pr') ?? '';
  const m =
    raw.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)#(\d+)$/) ??
    raw.match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/pull\/(\d+)/i);
  if (!m) {
    return Response.json(
      { error: 'Expected owner/repo#number or a full GitHub PR URL.' },
      { status: 400 },
    );
  }
  const [, owner, repo, num] = m;
  try {
    const diff = await ghFetchText(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls/${num}`,
      'application/vnd.github.v3.diff',
    );
    return Response.json({ pr: `${owner}/${repo}#${num}`, diff: diff.slice(0, 400_000) });
  } catch (err) {
    if (err instanceof GitHubError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json({ error: 'Could not load PR diff.' }, { status: 500 });
  }
}
