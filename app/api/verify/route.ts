import { sameOrigin, clientId, siteOrigin } from '@/lib/policy';
import { randomId, options } from '@/lib/sessions';
import { put } from '@/lib/store';
import { NextResponse } from 'next/server';
export async function POST(req: Request) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const denied = () => NextResponse.json({ error: 'Verification failed.' }, { status: 403 });
  if (!secret || !sameOrigin(req) || Number(req.headers.get('content-length') || Infinity) > 4096)
    return denied();
  const response = (await req.formData()).get('cf-turnstile-response');
  if (typeof response !== 'string' || response.length > 2048) return denied();
  const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response }),
    signal: AbortSignal.timeout(4500),
  })
    .then((r) => r.json())
    .catch(() => null);
  if (
    !result?.success ||
    result.hostname !== new URL(siteOrigin(req)).hostname ||
    result.action !== 'vesper'
  )
    return denied();
  const ticket = randomId();
  await put('verified:' + ticket, clientId(req), 600);
  const res = NextResponse.redirect(siteOrigin(req) + '/dashboard', 303);
  res.cookies.set('wg_verified', ticket, { ...options, maxAge: 600 });
  return res;
}
