import { getNightWatch, GitHubError } from '@/lib/github';

export async function GET(
  _req: Request,
  context: { params: Promise<{ username: string }> },
) {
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
