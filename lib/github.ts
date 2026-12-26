import {validOwner,validRepo} from './validation';
import {suspended,audit} from './policy';

const pending=new Map<string,Promise<unknown>>();
let failures=0, nextAttempt=0;
async function boundedText(res:Response,limit=3000000){
 if(!res.body)return '';
 const reader=res.body.getReader(),decoder=new TextDecoder();
 let bytes=0,text='';
 try{
 while(true){
 const {value,done}=await reader.read();
 if(done)break;
 bytes+=value.length;
 if(bytes>limit)throw new GitHubError(502,'Response exceeds the safe size limit.');
 text+=decoder.decode(value,{stream:true});
 }
 return text+decoder.decode();
 }finally{await reader.cancel().catch(()=>{})}
}
export async function ghFetch<T>(path:string):Promise<T>{
 if(!path.startsWith('/')||path.startsWith('//')||suspended('github'))throw new GitHubError(503,'GitHub analysis is paused.');
 const inflight=pending.get(path);
 if(inflight)return inflight as Promise<T>;
 if(pending.size>=48||Date.now()<nextAttempt)throw new GitHubError(503,'GitHub is busy. Please retry shortly.');
 const task=load<T>(path).then(v=>{failures=0;return v},err=>{
 if(!(err instanceof GitHubError)||err.status>=500){
 if(++failures>=8){nextAttempt=Date.now()+30000;failures=0;audit('upstream')}
 }
 throw err;
 }).finally(()=>pending.delete(path));
 pending.set(path,task);
 return task;
}
// Cached, rate-limit-aware GitHub REST helpers for Vesper.
// Uses optional process.env.GITHUB_TOKEN for higher limits (5,000 req/hr vs 60 req/hr).

type CacheEntry<T> = { expiresAt: number; fetchedAt: number; data: T };
const memCache = new Map<string, CacheEntry<unknown>>();
const TTL_MS = 10 * 60 * 1000;
let lastRateLimit: { remaining: number; limit: number; resetAt: number } | null = null;

export function getLastRateLimit() {
  return lastRateLimit;
}

export class GitHubError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function load<T>(path: string): Promise<T> {
  const url = `https://api.github.com${path}`;
  const now = Date.now();
  const cached = memCache.get(url);
  if (cached && cached.expiresAt > now) {
    return cached.data as T;
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Vesper-Observatory',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const res = await fetch(url, { headers, signal:AbortSignal.timeout(6500),redirect:'error',cache:'no-store' });

  const rem = res.headers.get('x-ratelimit-remaining');
  const lim = res.headers.get('x-ratelimit-limit');
  const rst = res.headers.get('x-ratelimit-reset');
  if (rem && lim) {
    lastRateLimit = {
      remaining: Number(rem),
      limit: Number(lim),
      resetAt: rst ? Number(rst) * 1000 : Date.now() + 3600_000,
    };
  }

  if (res.status === 404) {
    throw new GitHubError(404, 'GitHub returned 404. Either this target does not exist or it is hiding in a private repo.');
  }
  if (res.status === 403 || res.status === 429) {
    const mins = rst ? Math.max(1, Math.ceil((Number(rst) * 1000 - Date.now()) / 60000)) : 15;
    throw new GitHubError(
      429,
      `GitHub rate-limited this server. Try again in ~${mins} min.`,
    );
  }
  if (!res.ok) {
    throw new GitHubError(res.status, `GitHub API returned HTTP ${res.status}.`);
  }

  const raw=await boundedText(res);
 let parsed=JSON.parse(raw);
 if(parsed?.private===true)throw new GitHubError(404,'Repository unavailable.');
 if(Array.isArray(parsed))parsed=parsed.filter(item=>item?.private!==true);
 const data=parsed as T;
 if(raw.length>150000)return data;
 if(memCache.size>=200)memCache.delete(memCache.keys().next().value!);
  memCache.set(url, { expiresAt: now + TTL_MS, fetchedAt: now, data });
  return data;
}

export async function ghFetchText(path: string, accept: string): Promise<string> {
  if (!path.startsWith('/') || path.startsWith('//') || suspended('github')) {
    throw new GitHubError(503, 'Unavailable.');
  }
  const headers: Record<string, string> = {
    Accept: accept,
    'User-Agent': 'Vesper-Observatory',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const res = await fetch(`https://api.github.com${path}`, {
    headers,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(6500),
  });
  if (!res.ok) {
    throw new GitHubError(res.status, `Failed to fetch PR diff (HTTP ${res.status}).`);
  }
  return boundedText(res, 800000);
}

export type NightWatchReport = {
  user: {
    login: string;
    name: string | null;
    avatar_url: string;
    bio: string | null;
    public_repos: number;
    followers: number;
    created_at: string;
  };
  analyzedCommits: number;
  hoursUtc: number[]; // length 24
  daysUtc: number[]; // length 7 (0=Sun)
  afterMidnightPct: number;
  weekendPct: number;
  peakHour: number;
  peakDay: string;
  archetype: string;
  roast: string;
  topLanguages: Array<{ name: string; count: number }>;
  sampleMessages: string[];
  reposScanned: number;
  totalStars: number;
};

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function classifyChronotype(midnightPct: number, weekendPct: number, peakHour: number) {
  if (midnightPct >= 35) {
    return {
      archetype: 'Certified Vampire',
      roast: `${midnightPct}% of recent commits happened between midnight and 5 AM UTC. Melatonin has formally left the chat.`,
    };
  }
  if (weekendPct >= 42) {
    return {
      archetype: 'Weekend Arsonist',
      roast: `${weekendPct}% of commits land on Saturday or Sunday. Either passion project or deeply concerning calendar hygiene.`,
    };
  }
  if (peakHour >= 21 || peakHour <= 4) {
    return {
      archetype: '3AM Gremlin',
      roast: `Peak commit chaos hits around ${String(peakHour).padStart(2, '0')}:00 UTC. The best bugs are always written past bedtime.`,
    };
  }
  if (peakHour >= 9 && peakHour <= 17 && midnightPct < 10) {
    return {
      archetype: 'Suspiciously Well-Adjusted',
      roast: `Mostly normal daylight hours (${midnightPct}% after midnight). Do you actually drink water?`,
    };
  }
  return {
    archetype: 'Twilight Pragmatist',
    roast: `Balanced orbit between daytime sanity and late-evening “one quick tweak” commits.`,
  };
}

export async function getNightWatch(username: string): Promise<NightWatchReport> {
  if(!validOwner(username.replace(/^@/,'')))throw new GitHubError(400,'Check the GitHub username.');
  const safeUser = encodeURIComponent(username.replace(/^@/, ''));
  const [user, repos, events] = await Promise.all([
    ghFetch<any>(`/users/${safeUser}`),
    ghFetch<any[]>(`/users/${safeUser}/repos?type=public&sort=pushed&per_page=30`),
    ghFetch<any[]>(`/users/${safeUser}/events/public?per_page=100`).catch(() => []),
  ]);

  const hoursUtc = new Array(24).fill(0);
  const daysUtc = new Array(7).fill(0);
  const sampleMessages: string[] = [];
  let analyzedCommits = 0;

  // Prefer PushEvent timestamps + commit messages
  for (const ev of events) {
    if (ev?.type !== 'PushEvent' || !ev?.created_at) continue;
    const d = new Date(ev.created_at);
    const commits = Array.isArray(ev.payload?.commits) ? ev.payload.commits : [];
    const weight = Math.max(1, commits.length);
    hoursUtc[d.getUTCHours()] += weight;
    daysUtc[d.getUTCDay()] += weight;
    analyzedCommits += weight;
    for (const c of commits) {
      if (c?.message && sampleMessages.length < 8) {
        sampleMessages.push(String(c.message).split('\n')[0].slice(0, 90));
      }
    }
  }

  // Fallback to recent repo push timestamps if public events feed is sparse
  if (analyzedCommits < 5 && Array.isArray(repos)) {
    for (const r of repos) {
      if (!r?.pushed_at) continue;
      const d = new Date(r.pushed_at);
      hoursUtc[d.getUTCHours()] += 1;
      daysUtc[d.getUTCDay()] += 1;
      analyzedCommits += 1;
    }
  }

  const nightCount = hoursUtc[0] + hoursUtc[1] + hoursUtc[2] + hoursUtc[3] + hoursUtc[4];
  const afterMidnightPct = analyzedCommits > 0 ? Math.round((nightCount / analyzedCommits) * 100) : 0;
  const weekendCount = daysUtc[0] + daysUtc[6];
  const weekendPct = analyzedCommits > 0 ? Math.round((weekendCount / analyzedCommits) * 100) : 0;

  let peakHour = 0;
  for (let i = 1; i < 24; i++) if (hoursUtc[i] > hoursUtc[peakHour]) peakHour = i;
  let peakDayIdx = 0;
  for (let i = 1; i < 7; i++) if (daysUtc[i] > daysUtc[peakDayIdx]) peakDayIdx = i;

  const langMap = new Map<string, number>();
  let totalStars = 0;
  for (const r of repos) {
    totalStars += Number(r?.stargazers_count) || 0;
    if (r?.language) langMap.set(r.language, (langMap.get(r.language) ?? 0) + 1);
  }
  const topLanguages = [...langMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const { archetype, roast } = classifyChronotype(afterMidnightPct, weekendPct, peakHour);

  return {
    user: {
      login: user.login,
      name: user.name ?? null,
      avatar_url: user.avatar_url,
      bio: user.bio ?? null,
      public_repos: Number(user.public_repos) || 0,
      followers: Number(user.followers) || 0,
      created_at: user.created_at,
    },
    analyzedCommits,
    hoursUtc,
    daysUtc,
    afterMidnightPct,
    weekendPct,
    peakHour,
    peakDay: DAYS[peakDayIdx],
    archetype,
    roast,
    topLanguages,
    sampleMessages,
    reposScanned: repos.length,
    totalStars,
  };
}

export type RepoForensicsReport = {
  repo: {
    full_name: string;
    description: string | null;
    language: string | null;
    stargazers_count: number;
    forks_count: number;
    open_issues_count: number;
    archived: boolean;
    disabled: boolean;
    created_at: string;
    pushed_at: string;
    html_url: string;
    default_branch: string;
  };
  commitCount: number;
  sampledDiffs: number;
  fetchedAt: number;
  rateLimit: { remaining: number; limit: number } | null;
  readiness: {
    score: number;
    grade: 'S' | 'A' | 'B' | 'C' | 'D' | 'F';
    formula: Array<{ factor: string; weight: string; score: number; note: string }>;
  };
  graveyard: {
    status: 'Alive' | 'Comatose' | 'Flatlined' | 'Zombie';
    causeOfDeath: string;
    daysSincePush: number;
    lastWords: string;
    lastAuthor: string;
    revivalOdds: number;
    roast: string;
  };
  busFactor: {
    score: number;
    riskLabel: 'Critical' | 'Fragile' | 'Healthy';
    roast: string;
    contributors: Array<{ login: string; commits: number; sharePct: number; avatar_url: string | null }>;
  };
  blastRadius: {
    landmineScore: number;
    roast: string;
    hotFiles: Array<{ path: string; touches: number; additions: number; deletions: number; lastMessage: string }>;
    coChanges: Array<{ a: string; b: string; together: number }>;
  };
  tarot: Array<{
    position: 'Past' | 'Present' | 'Next Friday 5:59 PM';
    card: string;
    meaning: string;
    evidence: string;
  }>;
  hygiene: {
    hasReadme: boolean;
    hasLicense: boolean;
    licenseName: string | null;
    hasCi: boolean;
    depCount: number | null;
    devDepCount: number | null;
    advisories: Array<{ pkg: string; version: string; id: string; summary: string }>;
  };
  hoursUtc: number[];
  daysUtc: number[];
};

function buildTarot(commits: any[], repoName: string): RepoForensicsReport['tarot'] {
  const msgs = commits
    .map((c) => String(c?.commit?.message ?? '').split('\n')[0].trim())
    .filter(Boolean);
  const fixLike = msgs.filter((m) => /\b(fix|hotfix|patch|oops|typo|revert|wip|temp|hack|broken)\b/i.test(m));
  const refactorLike = msgs.filter((m) => /\b(refactor|rewrite|clean|rename|move|migrate|drop)\b/i.test(m));
  const lateCommits = commits.filter((c) => {
    const dt = c?.commit?.author?.date;
    if (!dt) return false;
    const h = new Date(dt).getUTCHours();
    return h >= 22 || h <= 4;
  });
  const fridayCommits = commits.filter((c) => {
    const dt = c?.commit?.author?.date;
    if (!dt) return false;
    return new Date(dt).getUTCDay() === 5;
  });

  const pastMsg = msgs[msgs.length - 1] ?? `Initial silence in ${repoName}`;
  const presentMsg = fixLike[0] ?? msgs[0] ?? 'Steady commits in the dark.';
  const futureMsg = refactorLike[0] ?? msgs[Math.floor(msgs.length / 2)] ?? presentMsg;

  return [
    {
      position: 'Past',
      card: refactorLike.length >= 4 ? 'The Refactor of Hubris' : 'The First Spark',
      meaning:
        refactorLike.length >= 4
          ? `${refactorLike.length} recent commits tried to reorganize reality. Confidence was high.`
          : `Foundations laid quietly before anyone asked about backwards compatibility.`,
      evidence: pastMsg.slice(0, 100),
    },
    {
      position: 'Present',
      card: fixLike.length >= 8 ? 'The Eternal Hotfix' : lateCommits.length >= 8 ? 'The 2AM Vigil' : 'The Steady Orbit',
      meaning:
        fixLike.length >= 8
          ? `${fixLike.length} of the last ${msgs.length} commits mention fixing, patching, or reverting. Duct tape holds the sky.`
          : lateCommits.length >= 8
            ? `${lateCommits.length} recent commits landed between 22:00 and 04:00 UTC. Ambient bravery.`
            : `Suspiciously composed commit rhythm. Someone is actually reading the diff.`,
      evidence: presentMsg.slice(0, 100),
    },
    {
      position: 'Next Friday 5:59 PM',
      card: fridayCommits.length >= 6 ? 'The Force Push' : 'The Unresolved Merge',
      meaning:
        fridayCommits.length >= 6
          ? `${fridayCommits.length} recent commits landed on Fridays. PagerDuty already drafted a welcome email.`
          : `A harmless “tiny cleanup” PR awaits right before your weekend begins.`,
      evidence: futureMsg.slice(0, 100),
    },
  ];
}

export async function publicRepo(owner:string,repo:string){
 if(!validOwner(owner)||!validRepo(repo))throw new GitHubError(400,'Check the repository name.');
 const path='/repos/'+encodeURIComponent(owner)+'/'+encodeURIComponent(repo);
 const details=await ghFetch<any>(path);
 if(details.private!==false||details.visibility&&details.visibility!=='public')throw new GitHubError(404,'Repository unavailable.');
 return details;
}
export async function getRepoForensics(owner: string, repoName: string): Promise<RepoForensicsReport> {
  if(!validOwner(owner)||!validRepo(repoName))throw new GitHubError(400,'Check the repository name.');
  const o = encodeURIComponent(owner);
  const r = encodeURIComponent(repoName);

  const repo=await publicRepo(owner,repoName);
  const commits=await ghFetch<any[]>('/repos/'+o+'/'+r+'/commits?per_page=80').catch(()=>[]);

  // Fetch detailed stats for up to 12 most recent commits to compute real Blast Radius hotspots
  // without burning the unauthenticated rate limit.
  const sampleCommits = commits.slice(0, 12);
  const detailed = await Promise.all(
    sampleCommits.map((c) =>
      ghFetch<any>(`/repos/${o}/${r}/commits/${c.sha}`).catch(() => null),
    ),
  );

  // Graveyard analysis
  const daysSincePush = Math.max(
    0,
    Math.floor((Date.now() - new Date(repo.pushed_at).getTime()) / 86400000),
  );
  const ageDays = Math.max(
    1,
    Math.floor((Date.now() - new Date(repo.created_at).getTime()) / 86400000),
  );
  const lastCommit = commits[0];
  const lastWords = lastCommit
    ? String(lastCommit.commit?.message ?? '').split('\n')[0].slice(0, 120)
    : 'No commits recorded.';
  const lastAuthor = lastCommit?.author?.login ?? lastCommit?.commit?.author?.name ?? 'unknown';

  let status: RepoForensicsReport['graveyard']['status'] = 'Alive';
  if (repo.archived) status = 'Flatlined';
  else if (daysSincePush > 365 && repo.forks_count > 20) status = 'Zombie';
  else if (daysSincePush > 365) status = 'Flatlined';
  else if (daysSincePush > 90) status = 'Comatose';

  let causeOfDeath = 'Still Breathing';
  if (repo.archived) causeOfDeath = 'Officially Pronounced Dead (Archived)';
  else if (status === 'Alive') causeOfDeath = 'Refuses to Die';
  else if (ageDays < 45 && daysSincePush > 180) causeOfDeath = 'One-Weekend Mirage';
  else if (/refactor|wip|rewrite/i.test(lastWords)) causeOfDeath = 'Abandoned Mid-Refactor';
  else if (repo.open_issues_count > Math.max(15, repo.stargazers_count * 0.08)) causeOfDeath = 'Buried Under Open Issues';
  else causeOfDeath = 'Slow Starvation';

  const revivalOdds = repo.archived
    ? 4
    : Math.max(5, Math.min(98, Math.round(100 - Math.log10(daysSincePush + 1) * 32)));

  const graveyardRoast =
    status === 'Alive'
      ? `Last pulse ${daysSincePush === 0 ? 'today' : `${daysSincePush}d ago`}. Heartbeat nominal—for now.`
      : status === 'Zombie'
        ? `No commits from upstream in ${daysSincePush} days, yet ${repo.forks_count.toLocaleString()} forks keep dragging it around the internet.`
        : status === 'Comatose'
          ? `Silent for ${daysSincePush} days. Either “feature complete” or everyone quietly moved to a rival.`
          : `Flatlined after ${daysSincePush} days of silence. Cause of death: ${causeOfDeath}.`;

  // Lightweight hygiene & manifest inspection (non-fatal if absent)
  const [rootContents, workflowsContents, pkgInfo] = await Promise.all([
    ghFetch<any[]>(`/repos/${o}/${r}/contents`).catch(() => []),
    ghFetch<any[]>(`/repos/${o}/${r}/contents/.github/workflows`).catch(() => []),
    ghFetch<any>(`/repos/${o}/${r}/contents/package.json`).catch(() => null),
  ]);
  const hasReadme =
    Array.isArray(rootContents) &&
    rootContents.some((item) => /^readme/i.test(String(item?.name ?? '')));
  const licenseName = repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION' ? String(repo.license.spdx_id) : repo.license?.name ?? null;
  const hasLicense = Boolean(licenseName);
  const hasCi = Array.isArray(workflowsContents) && workflowsContents.length > 0;
  let depCount: number | null = null;
  let devDepCount: number | null = null;
  const advisories: Array<{ pkg: string; version: string; id: string; summary: string }> = [];
  if (pkgInfo && typeof pkgInfo.content === 'string') {
    try {
      const parsedPkg = JSON.parse(Buffer.from(pkgInfo.content, 'base64').toString('utf8'));
      const depsObj = (parsedPkg.dependencies ?? {}) as Record<string, string>;
      depCount = Object.keys(depsObj).length;
      devDepCount = parsedPkg.devDependencies ? Object.keys(parsedPkg.devDependencies).length : 0;

      // Cross-check pinned runtime npm dependencies against free OSV.dev advisory database
      const queries: Array<{ pkg: string; version: string }> = [];
      for (const [name, rawVer] of Object.entries(depsObj)) {
        const cleaned = String(rawVer).replace(/^[\^~>=<\s]+/, '').split(/\s|\|\|/)[0];
        if (/^\d+\.\d+\.\d+/.test(cleaned)) {
          queries.push({ pkg: name, version: cleaned });
        }
        if (queries.length >= 30) break;
      }
      if (queries.length > 0) {
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), 3500);
        try {
          const osvRes = await fetch('https://api.osv.dev/v1/querybatch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              queries: queries.map((q) => ({
                package: { name: q.pkg, ecosystem: 'npm' },
                version: q.version,
              })),
            }),
            signal: controller.signal,
            cache: 'no-store',
          });
          if (osvRes.ok) {
            const osvData = (JSON.parse(await boundedText(osvRes))) as {
              results?: Array<{ vulns?: Array<{ id: string; summary?: string }> }>;
            };
            (osvData.results ?? []).forEach((resItem, idx) => {
              const vulns = resItem?.vulns ?? [];
              if (vulns.length > 0) {
                const top = vulns[0];
                advisories.push({
                  pkg: queries[idx].pkg,
                  version: queries[idx].version,
                  id: top.id,
                  summary: top.summary ?? `${vulns.length} known advisory(ies) reported on OSV.dev`,
                });
              }
            });
          }
        } catch {
          // Non-fatal: continue gracefully if OSV times out or is unreachable
        } finally {
          clearTimeout(t);
        }
      }
    } catch {
      // Ignore malformed package.json
    }
  }

  // Bus Factor from recent commits
  const authorCounts = new Map<string, { login: string; commits: number; avatar_url: string | null }>();
  const hoursUtc = new Array(24).fill(0);
  const daysUtc = new Array(7).fill(0);
  for (const c of commits) {
    const dt = c?.commit?.author?.date;
    if (dt) {
      const d = new Date(dt);
      hoursUtc[d.getUTCHours()] += 1;
      daysUtc[d.getUTCDay()] += 1;
    }
    const login = c?.author?.login ?? c?.commit?.author?.name ?? 'anonymous';
    const avatar_url = c?.author?.avatar_url ?? null;
    const prev = authorCounts.get(login);
    if (prev) prev.commits += 1;
    else authorCounts.set(login, { login, commits: 1, avatar_url });
  }
  const contributorsRaw = [...authorCounts.values()].sort((a, b) => b.commits - a.commits);
  const totalCommitCount = Math.max(1, commits.length);
  let cumulative = 0;
  let busScore = 0;
  for (const ct of contributorsRaw) {
    cumulative += ct.commits;
    busScore += 1;
    if (cumulative / totalCommitCount >= 0.5) break;
  }
  if (contributorsRaw.length === 0) busScore = 0;
  const riskLabel: RepoForensicsReport['busFactor']['riskLabel'] =
    busScore <= 1 ? 'Critical' : busScore === 2 ? 'Fragile' : 'Healthy';
  const topAuthor = contributorsRaw[0]?.login ?? 'someone';
  const topShare = contributorsRaw[0] ? Math.round((contributorsRaw[0].commits / totalCommitCount) * 100) : 0;
  const busRoast =
    busScore <= 1
      ? `Bus Factor ${busScore}. @${topAuthor} drives ${topShare}% of recent commits—if their laptop takes a swim, this repo enters witness protection.`
      : busScore === 2
        ? `Bus Factor ${busScore}. Two humans carry half the sky. Never let them take the same flight.`
        : `Bus Factor ${busScore}. Ownership is decently spread across ${contributorsRaw.length} recent contributors.`;

  // Blast Radius file churn & co-change pairs
  const fileMap = new Map<string, { path: string; touches: number; additions: number; deletions: number; lastMessage: string }>();
  const pairMap = new Map<string, { a: string; b: string; together: number }>();

  for (const dc of detailed) {
    if (!dc || !Array.isArray(dc.files)) continue;
    const msg = String(dc.commit?.message ?? '').split('\n')[0].slice(0, 80);
    const paths: string[] = [];
    for (const f of dc.files.slice(0, 25)) {
      const p = String(f.filename ?? '');
      if (!p) continue;
      paths.push(p);
      const prev = fileMap.get(p);
      if (prev) {
        prev.touches += 1;
        prev.additions += Number(f.additions) || 0;
        prev.deletions += Number(f.deletions) || 0;
      } else {
        fileMap.set(p, {
          path: p,
          touches: 1,
          additions: Number(f.additions) || 0,
          deletions: Number(f.deletions) || 0,
          lastMessage: msg,
        });
      }
    }
    const unique = [...new Set(paths)].slice(0, 12);
    for (let i = 0; i < unique.length; i++) {
      for (let j = i + 1; j < unique.length; j++) {
        const [a, b] = unique[i] < unique[j] ? [unique[i], unique[j]] : [unique[j], unique[i]];
        const key = `${a}|||${b}`;
        const prev = pairMap.get(key);
        if (prev) prev.together += 1;
        else pairMap.set(key, { a, b, together: 1 });
      }
    }
  }

  const hotFiles = [...fileMap.values()]
    .sort((a, b) => b.touches - a.touches || b.additions + b.deletions - (a.additions + a.deletions))
    .slice(0, 10);
  const coChanges = [...pairMap.values()]
    .filter((p) => p.together >= 2)
    .sort((a, b) => b.together - a.together)
    .slice(0, 8);
  const topTouches = hotFiles[0]?.touches ?? 0;
  const landmineScore = Math.min(100, Math.round(topTouches * 12 + coChanges.length * 8));
  const blastRoast = hotFiles[0]
    ? `\`${hotFiles[0].path}\` showed up in ${hotFiles[0].touches} of the last ${detailed.filter(Boolean).length} sampled commits. Approach with tongs.`
    : 'Not enough file-level diff history available to map blast radius.';

  // Unified transparent Repo Readiness Score (0..100) + formula breakdown
  const freshnessScore = repo.archived ? 10 : Math.max(15, Math.min(100, Math.round(100 - Math.log10(daysSincePush + 1) * 30)));
  const busPts = busScore >= 4 ? 100 : busScore === 3 ? 84 : busScore === 2 ? 62 : busScore === 1 ? 30 : 50;
  const churnPts = Math.max(20, 100 - Math.round(landmineScore * 0.72));
  const issueRatio = repo.open_issues_count / Math.max(10, repo.stargazers_count * 0.02 + 20);
  const issuePts = Math.max(25, Math.min(100, Math.round(100 - issueRatio * 14)));
  const totalReadiness = Math.max(
    0,
    Math.min(100, Math.round(freshnessScore * 0.35 + busPts * 0.3 + churnPts * 0.2 + issuePts * 0.15)),
  );
  const readinessGrade: RepoForensicsReport['readiness']['grade'] =
    totalReadiness >= 90 ? 'S' : totalReadiness >= 80 ? 'A' : totalReadiness >= 70 ? 'B' : totalReadiness >= 56 ? 'C' : totalReadiness >= 42 ? 'D' : 'F';

  return {
    repo: {
      full_name: repo.full_name,
      description: repo.description ?? null,
      language: repo.language ?? null,
      stargazers_count: Number(repo.stargazers_count) || 0,
      forks_count: Number(repo.forks_count) || 0,
      open_issues_count: Number(repo.open_issues_count) || 0,
      archived: Boolean(repo.archived),
      disabled: Boolean(repo.disabled),
      created_at: repo.created_at,
      pushed_at: repo.pushed_at,
      html_url: repo.html_url,
      default_branch: repo.default_branch ?? 'main',
    },
    commitCount: commits.length,
    sampledDiffs: detailed.filter(Boolean).length,
    fetchedAt: Date.now(),
    rateLimit: lastRateLimit ? { remaining: lastRateLimit.remaining, limit: lastRateLimit.limit } : null,
    readiness: {
      score: totalReadiness,
      grade: readinessGrade,
      formula: [
        { factor: 'Pulse Freshness', weight: '35%', score: freshnessScore, note: repo.archived ? 'Archived repository' : `${daysSincePush}d since last push` },
        { factor: 'Bus Factor Resilience', weight: '30%', score: busPts, note: `${busScore} key contributor${busScore === 1 ? '' : 's'} carry ≥50%` },
        { factor: 'Churn Stability', weight: '20%', score: churnPts, note: `Inverse of Landmine Index (${landmineScore}/100)` },
        { factor: 'Issue Hygiene', weight: '15%', score: issuePts, note: `${repo.open_issues_count.toLocaleString('en-US')} open issues vs repo scale` },
      ],
    },
    graveyard: {
      status,
      causeOfDeath,
      daysSincePush,
      lastWords,
      lastAuthor,
      revivalOdds,
      roast: graveyardRoast,
    },
    busFactor: {
      score: busScore,
      riskLabel,
      roast: busRoast,
      contributors: contributorsRaw.slice(0, 10).map((c) => ({
        ...c,
        sharePct: Math.round((c.commits / totalCommitCount) * 100),
      })),
    },
    blastRadius: {
      landmineScore,
      roast: blastRoast,
      hotFiles,
      coChanges,
    },
    tarot: buildTarot(commits, repo.full_name),
    hygiene: {
      hasReadme,
      hasLicense,
      licenseName,
      hasCi,
      depCount,
      devDepCount,
      advisories: advisories.slice(0, 8),
    },
    hoursUtc,
    daysUtc,
  };
}
