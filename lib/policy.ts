import { createHash } from 'node:crypto';
export type Service = 'github' | 'probe' | 'auth';
export function suspended(s: Service) {
  return process.env['DISABLE_' + s.toUpperCase()] === '1' || process.env.LOCKDOWN === '1';
}
export function siteOrigin(req: Request) {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) return new URL(site).origin;
  if (process.env.NODE_ENV === 'production') return '';
  return new URL(req.url).origin;
}
export function sameOrigin(req: Request) {
  const origin = siteOrigin(req);
  return (
    !!origin &&
    req.headers.get('origin') === origin &&
    ['same-origin', 'none', null].includes(req.headers.get('sec-fetch-site'))
  );
}
export function clientId(req: Request) {
  // Only accept a header explicitly overwritten by the trusted ingress.
  const name = process.env.TRUSTED_IP_HEADER || (process.env.VERCEL === '1' ? 'x-vercel-forwarded-for' : '');
  const ip = (name && req.headers.get(name)?.split(',')[0]?.trim()) || 'local';
  return createHash('sha256').update(ip).digest('hex').slice(0, 24);
}
export function limits(path: string): [string, number, Service?] | undefined {
  if (path === '/api/probe') return ['probe', 10, 'probe'];
  if (path === '/api/auth/github' || path === '/api/auth/callback') return [path, 5, 'auth'];
  if (path.startsWith('/api/auth/')) return ['account', 30];
  if (path.startsWith('/api/badge/')) return ['badge', 30, 'github'];
  if (path === '/api/og' || path === '/api/status' || path === '/api/csp') return [path, 30];
  if (path === '/api/verify') return ['verify', 5];
  if (path === '/api/github/pr') return ['pr', 10, 'github'];
  if (/^\/(api\/github\/user|night-watch|org)\//.test(path)) return ['profile', 20, 'github'];
  if (/^\/(api\/github\/repo\/|repo\/|war$)/.test(path)) return ['repo', 15, 'github'];
  if (path === '/dashboard') return ['dashboard', 30];
}
export function audit(
  event:
    | 'blocked-target'
    | 'rate-limit'
    | 'login-failed'
    | 'login'
    | 'csp'
    | 'unavailable'
    | 'upstream'
    | 'app-error'
    | 'challenge',
) {
  const record = { event, at: new Date().toISOString() };
  console.warn('[Vesper]', JSON.stringify(record));
  const endpoint = process.env.SECURITY_WEBHOOK;
  if (endpoint?.startsWith('https://') && Date.now() - lastAlert > 60000) {
    lastAlert = Date.now();
    return fetch(endpoint, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
      signal: AbortSignal.timeout(2000),
    }).catch(() => {});
  }
}
let lastAlert = 0;
