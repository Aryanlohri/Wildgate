import { NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/auth';
import { revoke } from '@/lib/sessions';
import { sameOrigin, siteOrigin } from '@/lib/policy';
export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: 'Request denied.' }, { status: 403 });
  const session = await getSession();
  if (session) await revoke(session, session.id);
  const res = NextResponse.redirect(siteOrigin(req) + '/', 303);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
