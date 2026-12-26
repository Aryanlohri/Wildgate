import { createHmac, randomBytes } from 'node:crypto';
import { get, put, erase, shared } from './store.ts';
import { suspended } from './policy.ts';
export const SESSION_COOKIE = process.env.NODE_ENV === 'production' ? '__Host-wg_session' : 'wg_session';
export const STATE_COOKIE =
  process.env.NODE_ENV === 'production' ? '__Host-wg_oauth_state' : 'wg_oauth_state';
export const options = {
  secure: process.env.NODE_ENV === 'production',
  httpOnly: true,
  path: '/',
  sameSite: 'lax' as const,
};
export const lifetime = 7 * 86400;
type Identity = {
  githubId: number;
  login: string;
  name: string | null;
  avatar_url: string;
  accessToken: string;
};
type Session = Identity & { id: string; device: string; created: number; last: number; epoch: string };
export function configured() {
  const { AUTH_SECRET: s, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, NEXT_PUBLIC_SITE_URL } = process.env;
  if (
    suspended('auth') ||
    !GITHUB_CLIENT_ID ||
    !GITHUB_CLIENT_SECRET ||
    !s ||
    s.length < 32 ||
    /replace-with|change-me/i.test(s)
  )
    return false;
  if (process.env.NODE_ENV !== 'production') return true;
  try {
    return (
      shared &&
      !!NEXT_PUBLIC_SITE_URL &&
      new URL(NEXT_PUBLIC_SITE_URL).origin === NEXT_PUBLIC_SITE_URL &&
      NEXT_PUBLIC_SITE_URL.startsWith('https://')
    );
  } catch {
    return false;
  }
}
export const randomId = () => randomBytes(32).toString('base64url');
const digest = (s: string) => createHmac('sha256', process.env.AUTH_SECRET!).update(s).digest('hex');
function account(githubId: number) {
  return 'user:' + digest(String(githubId));
}
function browser(ua: string) {
  const os = /Android|iPhone|iPad|Windows|Macintosh|Linux/.exec(ua)?.[0] || 'Device';
  const agent = /Edg\//.test(ua) ? 'Edge' : /Firefox|Chrome|Safari/.exec(ua)?.[0] || 'Browser';
  return os + ' · ' + agent;
}
export async function createSession(data: Identity, ua: string) {
  if (!configured() || !Number.isSafeInteger(data.githubId) || data.githubId < 1)
    throw new Error('Authentication disabled');
  const raw = randomId(),
    id = digest(raw),
    key = account(data.githubId);
  const epoch = (await get<string>(key + ':epoch')) || 'initial';
  const now = Date.now();
  const row: Session = { ...data, id, device: browser(ua), created: now, last: now, epoch };
  const ids = (await get<string[]>(key)) || [];
  await put('session:' + id, row, lifetime);
  await put(key, [id, ...ids.slice(0, 9)], lifetime);
  await Promise.all(ids.slice(9).map((old) => erase('session:' + old)));
  return raw;
}
export async function lookup(raw?: string) {
  if (!configured() || !raw || !/^[\w-]{43}$/.test(raw)) return null;
  const id = digest(raw);
  const row = await get<Session>('session:' + id);
  if (!row) return null;
  const key = account(row.githubId);
  const [ids, epoch, seen] = await Promise.all([
    get<string[]>(key),
    get<string>(key + ':epoch'),
    get<number>('seen:' + id),
  ]);
  row.last = seen || row.created;
  if (
    !ids?.includes(id) ||
    row.epoch !== (epoch || 'initial') ||
    Date.now() - row.last > 86400000 ||
    Date.now() - row.created >= lifetime * 1000
  ) {
    await erase('session:' + id);
    return null;
  }
  if (Date.now() - row.last > 60000) await put('seen:' + id, Date.now(), lifetime);
  return row;
}
export async function sessions(current: Session) {
  const ids = (await get<string[]>(account(current.githubId))) || [];
  const rows = await Promise.all(
    ids.map(async (id) => {
      const row = await get<Session>('session:' + id);
      if (row?.githubId !== current.githubId || row.epoch !== current.epoch) return;
      const last = (await get<number>('seen:' + id)) || row.created;
      if (Date.now() - last > 86400000) return;
      return { id, device: row.device, created: row.created, last, current: id === current.id };
    }),
  );
  return rows.filter(Boolean);
}
export async function revoke(current: Session, id: string) {
  const key = account(current.githubId);
  if (id === 'all') {
    await put(key + ':epoch', randomId(), lifetime);
    const ids = (await get<string[]>(key)) || [];
    await Promise.all(ids.map((k) => erase('session:' + k)));
  } else {
    if (!/^[a-f0-9]{64}$/.test(id)) return false;
    const row = await get<Session>('session:' + id);
    if (row?.githubId !== current.githubId) return false;
    await erase('session:' + id);
  }
  return true;
}
