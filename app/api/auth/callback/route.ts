import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { encodeSession, SESSION_COOKIE, STATE_COOKIE } from '@/lib/auth';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = url.origin;
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const jar = await cookies();
  const expectedState = jar.get(STATE_COOKIE)?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${origin}/login?error=state`);
  }

  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${origin}/api/auth/callback`,
    }),
  });
  const tokenJson = (await tokenRes.json().catch(() => ({}))) as { access_token?: string };
  if (!tokenJson.access_token) {
    return NextResponse.redirect(`${origin}/login?error=token`);
  }

  const userRes = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${tokenJson.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Wildgate-Observatory',
    },
  });
  if (!userRes.ok) {
    return NextResponse.redirect(`${origin}/login?error=profile`);
  }
  const user = (await userRes.json()) as {
    login: string;
    name?: string | null;
    avatar_url: string;
  };

  const sessionToken = encodeSession({
    login: user.login,
    name: user.name ?? null,
    avatar_url: user.avatar_url,
    accessToken: tokenJson.access_token,
  });

  const res = NextResponse.redirect(`${origin}/dashboard`);
  res.cookies.delete(STATE_COOKIE);
  res.cookies.set(SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
  return res;
}
