import { siteOrigin } from '@/lib/policy';
import { put } from '@/lib/store';
import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { isGitHubOAuthConfigured, STATE_COOKIE } from '@/lib/auth';

export async function GET(req: Request) {
  const origin = siteOrigin(req);
  if (!origin) return Response.json({ error: 'Sign-in unavailable.' }, { status: 503 });
  if (!isGitHubOAuthConfigured()) {
    return NextResponse.redirect(`${origin}/login?error=unconfigured`);
  }

  const state = crypto.randomBytes(16).toString('hex');
  const verifier = crypto.randomBytes(32).toString('base64url');
  await put('oauth:' + state, verifier, 600);
  const redirectUri = `${origin}/api/auth/callback`;
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID!,
    redirect_uri: redirectUri,
    code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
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
