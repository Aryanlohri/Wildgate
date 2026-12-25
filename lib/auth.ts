import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export type WildgateSession = {
  login: string;
  name: string | null;
  avatar_url: string;
  accessToken: string;
  exp: number;
};

export const SESSION_COOKIE = 'wg_session';
export const STATE_COOKIE = 'wg_oauth_state';

function getSecret(): string {
  // Always configure AUTH_SECRET in production deployments.
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET;
  }
  return crypto
    .createHash('sha256')
    .update(process.env.GITHUB_CLIENT_SECRET || 'wildgate-local-dev-secret-change-me')
    .digest('hex');
}

export function isGitHubOAuthConfigured(): boolean {
  return Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
}

function sign(payloadB64: string): string {
  return crypto.createHmac('sha256', getSecret()).update(payloadB64).digest('base64url');
}

export function encodeSession(session: Omit<WildgateSession, 'exp'>): string {
  const full: WildgateSession = {
    ...session,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const payload = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = sign(payload);
  return `${payload}.${sig}`;
}

export function decodeSession(raw: string | undefined): WildgateSession | null {
  if (!raw || !raw.includes('.')) return null;
  const [payload, sig] = raw.split('.');
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as WildgateSession;
    if (!parsed?.login || !parsed?.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<WildgateSession | null> {
  const jar = await cookies();
  return decodeSession(jar.get(SESSION_COOKIE)?.value);
}
