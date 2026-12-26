import { safeHistoryUrl } from './validation';
// Persistent local-first investigation history & drift snapshots.

export type HistoryKind = 'repo' | 'user' | 'url' | 'war';

export type HistoryEntry = {
  id: string;
  kind: HistoryKind;
  label: string;
  href: string;
  metric?: string;
  numeric?: { busFactor?: number; landmine?: number; gradeScore?: number; totalMs?: number };
  visitedAt: number;
};

const KEY = 'wg:history';
const MAX_ITEMS = 12;

export function readHistory(): HistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(raw) || localStorage.getItem('wg:private') === 'on') return [];
    const cleanRows = raw
      .filter((x) => typeof x?.href === 'string' && /^\/(repo|night-watch|war|dark-matter)[/?]/.test(x.href))
      .map(clean);
    if (JSON.stringify(raw) !== JSON.stringify(cleanRows))
      localStorage.setItem(KEY, JSON.stringify(cleanRows));
    return cleanRows;
  } catch {
    return [];
  }
}

export function recordHistory(entry: Omit<HistoryEntry, 'visitedAt'>): {
  previous: HistoryEntry | null;
} {
  if (typeof window === 'undefined') return { previous: null };
  try {
    if (localStorage.getItem('wg:private') === 'on') return { previous: null };
  } catch {
    return { previous: null };
  }
  entry = clean(entry);
  const list = readHistory();
  const previous = list.find((item) => item.id === entry.id) ?? null;
  const next: HistoryEntry[] = [
    { ...entry, visitedAt: Date.now() },
    ...list.filter((item) => item.id !== entry.id),
  ].slice(0, MAX_ITEMS);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Ignore quota failure
  }
  return { previous };
}

export function clearHistory() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem('wg:snapshots');
    window.dispatchEvent(new Event('wg-history'));
  } catch {
    // Ignore
  }
}

function clean<T extends Omit<HistoryEntry, 'visitedAt'>>(item: T): T {
  if (item.kind !== 'url') return item;
  const url = safeHistoryUrl(item.id.slice(4));
  return { ...item, id: 'url:' + url, label: url, href: '/dark-matter?url=' + encodeURIComponent(url) };
}
