import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { isGitHubOAuthConfigured, STATE_COOKIE } from '@/lib/auth';

export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  if (!isGitHubOAuthConfigured()) {
    return NextResponse.redirect(`${origin}/login?error=unconfigured`);
  }

  const state = crypto.randomBytes(16).toString('hex');
  const redirectUri = `${origin}/api/auth/callback`;
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID!,
    redirect_uri: redirectUri,
    scope: 'read:user',
    state,
  });

  const res = NextResponse.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
  res.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 600,
  });
  return res;
}
