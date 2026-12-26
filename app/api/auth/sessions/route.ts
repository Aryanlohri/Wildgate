import { getSession } from '@/lib/auth';
import { sessions, revoke, SESSION_COOKIE } from '@/lib/sessions';
import { sameOrigin } from '@/lib/policy';
import { NextResponse } from 'next/server';
export async function GET() {
  const current = await getSession();
  if (!current) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  return Response.json(await sessions(current));
}
export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: 'Request denied.' }, { status: 403 });
  const current = await getSession();
  if (!current) return Response.json({ error: 'Sign in required.' }, { status: 401 });
  const id = new URL(req.url).searchParams.get('revoke') || '';
  if (id === 'disconnect') {
    const basic = Buffer.from(process.env.GITHUB_CLIENT_ID + ':' + process.env.GITHUB_CLIENT_SECRET).toString(
      'base64',
    );
    const result = await fetch(
      'https://api.github.com/applications/' + process.env.GITHUB_CLIENT_ID + '/grant',
      {
        method: 'DELETE',
        headers: {
          Authorization: 'Basic ' + basic,
          'Content-Type': 'application/json',
          'User-Agent': 'Vesper',
        },
        body: JSON.stringify({ access_token: current.accessToken }),
        redirect: 'error',
        signal: AbortSignal.timeout(6000),
      },
    ).catch(() => null);
    if (!result?.ok)
      return Response.json(
        { error: 'Could not disconnect GitHub. Try GitHub account settings.' },
        { status: 502 },
      );
  }
  if (!(await revoke(current, id === 'disconnect' ? 'all' : id)))
    return Response.json({ error: 'Unknown session.' }, { status: 404 });
  const res = NextResponse.json({ ok: true });
  if (['all', 'disconnect', current.id].includes(id)) res.cookies.delete(SESSION_COOKIE);
  return res;
}
