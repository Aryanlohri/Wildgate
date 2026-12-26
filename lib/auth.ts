import { cookies } from 'next/headers';
import { lookup, SESSION_COOKIE } from './sessions';
import { audit } from './policy';
export { configured as isGitHubOAuthConfigured, SESSION_COOKIE, STATE_COOKIE } from './sessions';
export async function getSession() {
  const jar = await cookies();
  return lookup(jar.get(SESSION_COOKIE)?.value).catch(() => {
    audit('unavailable');
    return null;
  });
}
