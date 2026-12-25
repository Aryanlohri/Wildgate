import { getNightWatch, GitHubError } from '@/lib/github';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rateLimit';

export async function GET(
  req: Request,
  context: { params: Promise<{ username: string }> },
) {
  const rl = checkRateLimit(`gh:${getClientIp(req)}`, 30, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const { username } = await context.params;
  try {
    const report = await getNightWatch(username);
    return Response.json(report);
  } catch (err) {
    if (err instanceof GitHubError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json({ error: 'Unexpected GitHub lookup error.' }, { status: 500 });
  }
}
