import { getRepoForensics, GitHubError } from '@/lib/github';

export async function GET(
  _req: Request,
  context: { params: Promise<{ owner: string; repo: string }> },
) {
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
