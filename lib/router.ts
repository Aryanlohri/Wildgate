export type RouteIntent = {
  href: string;
  label: string;
  wing: string;
  hint: string;
  storageKey?: 'wg:raw-diff' | 'wg:raw-log';
};

export function parseGitHubRepo(input: string): { owner: string; repo: string } | null {
  const cleaned = input.trim().replace(/\.git$/i, '').replace(/\/+$/, '');
  // Full URL: https://github.com/owner/repo(/...)
  const urlMatch = cleaned.match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/i);
  if (urlMatch) {
    return { owner: urlMatch[1], repo: urlMatch[2] };
  }
  // Shorthand: owner/repo
  const shortMatch = cleaned.match(/^([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9_.-]+)$/);
  if (shortMatch) {
    return { owner: shortMatch[1], repo: shortMatch[2] };
  }
  return null;
}

export function parseGitHubPR(input: string): { owner: string; repo: string; number: number } | null {
  const m = input
    .trim()
    .match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/pull\/(\d+)/i);
  if (!m) return null;
  return { owner: m[1], repo: m[2], number: Number(m[3]) };
}

export function isGitHubUsername(input: string): boolean {
  const trimmed = input.trim().replace(/^@/, '');
  return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(trimmed);
}

export function isDiffText(input: string): boolean {
  return (
    /(^|\n)diff --git /.test(input) ||
    /(^|\n)@@ -\d+(?:,\d+)? \+\d+(?:,\d+)? @@/.test(input) ||
    /(^|\n)\+\+\+ b\//.test(input)
  );
}

export function isStackTrace(input: string): boolean {
  return (
    /^\s*at\s+.+\(.+:\d+:\d+\)/m.test(input) ||
    /\b(TypeError|ReferenceError|SyntaxError|RangeError|UnhandledPromiseRejection|ECONNREFUSED|ETIMEDOUT|CORS|Hydration|Traceback \(most recent call last\)|ERROR|FATAL|Exception)\b/.test(
      input,
    )
  );
}

export function detectIntent(raw: string): RouteIntent | null {
  const input = raw.trim();
  if (!input) return null;

  // 1. Diff pasted locally -> PR Crime Scene
  if (isDiffText(input)) {
    return {
      href: '/crime-scene?source=paste',
      label: 'PR Crime Scene',
      wing: 'Code & Diff',
      hint: 'Scan raw diff locally (never leaves your browser)',
      storageKey: 'wg:raw-diff',
    };
  }

  // 2. GitHub PR URL -> PR Crime Scene
  const pr = parseGitHubPR(input);
  if (pr) {
    return {
      href: `/crime-scene?pr=${encodeURIComponent(`${pr.owner}/${pr.repo}#${pr.number}`)}`,
      label: 'PR Crime Scene',
      wing: 'Code & Diff',
      hint: `Interrogate ${pr.owner}/${pr.repo}#${pr.number}`,
    };
  }

  // 3. Stack trace / error log -> Blackbox
  if (input.includes('\n') && isStackTrace(input)) {
    return {
      href: '/blackbox?source=paste',
      label: 'Blackbox',
      wing: 'Code & Diff',
      hint: 'Generate NASA-style postmortem locally (never uploaded)',
      storageKey: 'wg:raw-log',
    };
  }

  // 4. Arena shortcut keywords
  if (/^(arena|game|bug|zero-?day|play)$/i.test(input)) {
    return {
      href: '/arena',
      label: 'Zero-Day Orbit',
      wing: 'Arena',
      hint: 'Beat the 60s orbit hunting real production bugs',
    };
  }

  // 5. Comparison: "a vs b"
  const vsMatch = input.match(/^(\S+)\s+vs\.?\s+(\S+)$/i);
  if (vsMatch) {
    const [, a, b] = vsMatch;
    const isUrls = /^https?:\/\//i.test(a) || /^https?:\/\//i.test(b) || (a.includes('.') && b.includes('.') && !a.includes('/') && !b.includes('/'));
    if (isUrls) {
      const ua = /^https?:\/\//i.test(a) ? a : `https://${a}`;
      const ub = /^https?:\/\//i.test(b) ? b : `https://${b}`;
      return {
        href: `/speed-duel?a=${encodeURIComponent(ua)}&b=${encodeURIComponent(ub)}`,
        label: 'Speed Duel',
        wing: 'Live Web Probe',
        hint: `Race ${a} against ${b} around the orbit`,
      };
    }
    return {
      href: `/war?a=${encodeURIComponent(a.replace(/^@/, ''))}&b=${encodeURIComponent(b.replace(/^@/, ''))}`,
      label: 'Orbit War',
      wing: 'GitHub Intelligence',
      hint: `Head-to-head showdown: ${a} vs ${b}`,
    };
  }

  // 6. GitHub repo URL or owner/repo shorthand
  const ghRepo = parseGitHubRepo(input);
  if (ghRepo) {
    return {
      href: `/repo/${encodeURIComponent(ghRepo.owner)}/${encodeURIComponent(ghRepo.repo)}`,
      label: 'Repo Forensics Hub',
      wing: 'GitHub Intelligence',
      hint: `Blast Radius · Graveyard · Bus Factor · Commit Tarot`,
    };
  }

  // 7. GitHub user profile URL
  const ghUserUrl = input.match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9-]+)\/?$/i);
  if (ghUserUrl) {
    return {
      href: `/night-watch/${encodeURIComponent(ghUserUrl[1])}`,
      label: 'Night Watch',
      wing: 'GitHub Intelligence',
      hint: `Chronotype & midnight commit roast for @${ghUserUrl[1]}`,
    };
  }

  // 8. Live URL / domain
  if (/^https?:\/\//i.test(input) || /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(input)) {
    const normalized = /^https?:\/\//i.test(input) ? input : `https://${input}`;
    return {
      href: `/dark-matter?url=${encodeURIComponent(normalized)}`,
      label: 'Dark Matter',
      wing: 'Live Web Probe',
      hint: `Measure latency, bloat & security headers for ${normalized}`,
    };
  }

  // 9. GitHub username
  if (isGitHubUsername(input)) {
    const user = input.replace(/^@/, '');
    return {
      href: `/night-watch/${encodeURIComponent(user)}`,
      label: 'Night Watch',
      wing: 'GitHub Intelligence',
      hint: `Chronotype & midnight commit roast for @${user}`,
    };
  }

  // Fallback: treat text as crash log for Blackbox
  if (isStackTrace(input)) {
    return {
      href: '/blackbox?source=paste',
      label: 'Blackbox',
      wing: 'Code & Diff',
      hint: 'Parse error trace locally',
      storageKey: 'wg:raw-log',
    };
  }

  return null;
}

export type ModuleEntry = {
  id: string;
  number: string;
  name: string;
  wing: 'GitHub Intelligence' | 'Live Web Probe' | 'Code & Diff' | 'Arena';
  tagline: string;
  href: string;
  sampleLabel: string;
  sampleHref: string;
  accent: 'phosphor' | 'amber' | 'coral' | 'mint';
  keywords: string[];
};

export const MODULES: ModuleEntry[] = [
  {
    id: 'night-watch',
    number: '01',
    name: 'Night Watch',
    wing: 'GitHub Intelligence',
    tagline: '24-hour GitHub commit clock & brutally honest sleep-schedule roast.',
    href: '/night-watch/torvalds',
    sampleLabel: '@torvalds',
    sampleHref: '/night-watch/torvalds',
    accent: 'phosphor',
    keywords: ['github', 'user', 'chronotype', 'midnight', 'roast', 'sleep', 'commits'],
  },
  {
    id: 'blast-radius',
    number: '02',
    name: 'Blast Radius',
    wing: 'GitHub Intelligence',
    tagline: 'Orbital churn map exposing landmine files and co-change traps.',
    href: '/repo/vercel/next.js?tab=blast',
    sampleLabel: 'vercel/next.js',
    sampleHref: '/repo/vercel/next.js?tab=blast',
    accent: 'coral',
    keywords: ['repo', 'churn', 'files', 'landmine', 'hotspots', 'co-change'],
  },
  {
    id: 'graveyard',
    number: '03',
    name: 'Graveyard',
    wing: 'GitHub Intelligence',
    tagline: 'Forensic autopsy, cause of death & literal last words of any repo.',
    href: '/repo/facebook/create-react-app?tab=graveyard',
    sampleLabel: 'create-react-app',
    sampleHref: '/repo/facebook/create-react-app?tab=graveyard',
    accent: 'amber',
    keywords: ['dead', 'abandoned', 'autopsy', 'tombstone', 'last words'],
  },
  {
    id: 'orbit-war',
    number: '04',
    name: 'Orbit War',
    wing: 'GitHub Intelligence',
    tagline: 'Head-to-head GitHub showdown between two users or two repos.',
    href: '/war?a=oven-sh/bun&b=denoland/deno',
    sampleLabel: 'bun vs deno',
    sampleHref: '/war?a=oven-sh/bun&b=denoland/deno',
    accent: 'amber',
    keywords: ['compare', 'battle', 'versus', 'vs', 'duel', 'github'],
  },
  {
    id: 'bus-factor',
    number: '05',
    name: 'Bus Factor',
    wing: 'GitHub Intelligence',
    tagline: 'Contributor gravity wells revealing who holds a repo hostage.',
    href: '/repo/sindresorhus/ky?tab=bus',
    sampleLabel: 'sindresorhus/ky',
    sampleHref: '/repo/sindresorhus/ky?tab=bus',
    accent: 'coral',
    keywords: ['contributors', 'risk', 'hostage', 'ownership', 'team'],
  },
  {
    id: 'commit-tarot',
    number: '06',
    name: 'Commit Tarot',
    wing: 'GitHub Intelligence',
    tagline: '3-card phosphor Tarot spread backed by real embarrassing commits.',
    href: '/repo/tailwindlabs/tailwindcss?tab=tarot',
    sampleLabel: 'tailwindcss',
    sampleHref: '/repo/tailwindlabs/tailwindcss?tab=tarot',
    accent: 'phosphor',
    keywords: ['fortune', 'cards', 'tarot', 'messages', 'funny', 'spread'],
  },
  {
    id: 'dark-matter',
    number: '07',
    name: 'Dark Matter',
    wing: 'Live Web Probe',
    tagline: 'Live SSRF-safe latency probe, payload bloat & security header audit.',
    href: '/dark-matter?url=https%3A%2F%2Fgithub.com',
    sampleLabel: 'github.com',
    sampleHref: '/dark-matter?url=https%3A%2F%2Fgithub.com',
    accent: 'phosphor',
    keywords: ['url', 'speed', 'latency', 'ttfb', 'headers', 'security', 'probe'],
  },
  {
    id: 'speed-duel',
    number: '08',
    name: 'Speed Duel',
    wing: 'Live Web Probe',
    tagline: 'Race two live websites as glowing satellites circling the moon.',
    href: '/speed-duel?a=https%3A%2F%2Fexample.com&b=https%3A%2F%2Fnews.ycombinator.com',
    sampleLabel: 'example vs HN',
    sampleHref: '/speed-duel?a=https%3A%2F%2Fexample.com&b=https%3A%2F%2Fnews.ycombinator.com',
    accent: 'mint',
    keywords: ['race', 'benchmark', 'compare', 'performance', 'ttfb', 'fast'],
  },
  {
    id: 'blackbox',
    number: '09',
    name: 'Blackbox',
    wing: 'Code & Diff',
    tagline: 'Paste any crash log or stack trace for a local NASA-style postmortem.',
    href: '/blackbox',
    sampleLabel: 'Open parser',
    sampleHref: '/blackbox',
    accent: 'coral',
    keywords: ['error', 'stack trace', 'crash', 'log', 'postmortem', 'incident'],
  },
  {
    id: 'crime-scene',
    number: '10',
    name: 'PR Crime Scene',
    wing: 'Code & Diff',
    tagline: 'Scan any raw git diff or public GitHub PR for reckless landmines.',
    href: '/crime-scene',
    sampleLabel: 'Scan a PR',
    sampleHref: '/crime-scene',
    accent: 'amber',
    keywords: ['pr', 'pull request', 'diff', 'secrets', 'review', 'lint', 'risk'],
  },
  {
    id: 'arena',
    number: '11',
    name: 'Zero-Day Orbit',
    wing: 'Arena',
    tagline: 'Beat-the-clock production bug hunt before the satellite completes a lap.',
    href: '/arena',
    sampleLabel: 'Play now',
    sampleHref: '/arena',
    accent: 'mint',
    keywords: ['game', 'bug', 'hunt', 'quiz', 'arena', 'security', 'practice'],
  },
];
