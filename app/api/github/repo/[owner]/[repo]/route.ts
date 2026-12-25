import { getRepoForensics, GitHubError } from '@/lib/github';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rateLimit';

export async function GET(
  req: Request,
  context: { params: Promise<{ owner: string; repo: string }> },
) {
  const rl = checkRateLimit(`gh:${getClientIp(req)}`, 30, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const { owner, repo } = await context.params;
  try {
    const report = await getRepoForensics(owner, repo);
    return Response.json(report);
  } catch (err) {
    if (err instanceof GitHubError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json({ error: 'Unexpected GitHub repo error.' }, { status: 500 });
  }
}
