export function validOwner(s: string) {
  return /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(s);
}
export function validRepo(s: string) {
  return /^[a-z\d_.-]{1,100}$/i.test(s) && s !== '.' && s !== '..';
}
export function validPair(s: string) {
  const parts = s.split('/');
  return parts.length === 2 && validOwner(parts[0]) && validRepo(parts[1]);
}
export function parsePR(s: string) {
  const m =
    /^(?:https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/pull\/([1-9]\d{0,9})\/?|([^/]+)\/([^/#]+)#([1-9]\d{0,9}))$/i.exec(
      s.trim(),
    );
  if (!m) return;
  const [owner, repo, num] = m.slice(m[1] ? 1 : 4);
  if (validOwner(owner) && validRepo(repo)) return { owner, repo, num };
}
export function safeHistoryUrl(raw: string) {
  try {
    const u = new URL(raw);
    if (['http:', 'https:'].includes(u.protocol)) return u.origin + u.pathname;
  } catch {}
  return '';
}
