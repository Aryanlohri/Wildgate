import {redactSecrets} from './diffScan.ts';
export type Postmortem = {
  title: string;
  severity: 'SEV-1' | 'SEV-2' | 'SEV-3';
  category: string;
  summary: string;
  rootCause: string;
  blameFiles: string[];
  timeline: Array<{ step: string; detail: string; tone: 'phosphor' | 'amber' | 'coral' }>;
  checklist: string[];
  markdown: string;
};

export const SAMPLE_CRASH_LOG = `2026-12-25T02:14:09.112Z ERROR [checkout-api] UnhandledPromiseRejection
TypeError: Cannot read properties of undefined (reading 'currency')
    at computeTotal (src/billing/totals.ts:47:29)
    at async POST (app/api/checkout/route.ts:88:18)
    at async handleRequest (node_modules/next/dist/server/base-server.js:901:14)
2026-12-25T02:14:09.402Z WARN  [checkout-api] Retry storm triggered: 34 attempts in 900ms
2026-12-25T02:14:11.003Z FATAL [gateway] Upstream 504 Gateway Timeout after 1800ms`;

export function parseCrashLog(raw: string): Postmortem {
  raw=redactSecrets(raw).text;
  const text = raw.trim();
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // Extract file:line references (skip node_modules noise when ranking blame files)
  const fileMatches = new Set<string>();
  const allFrames: string[] = [];
  for (const line of lines) {
    const m = line.match(/(?:at\s+(?:async\s+)?(?:[\w.<>]+\s+\()?)?([A-Za-z0-9_./\\-]+\.(?:ts|tsx|js|jsx|mjs|py|go|rs|java|rb):\d+(?::\d+)?)/);
    if (m) {
      allFrames.push(m[1]);
      if (!m[1].includes('node_modules')) fileMatches.add(m[1]);
    }
  }
  const blameFiles = [...fileMatches].slice(0, 6);
  const firstErrorLine =
    lines.find((l) => /\b(TypeError|ReferenceError|SyntaxError|RangeError|Error|Exception|FATAL|PANIC)\b/.test(l)) ??
    lines[0] ??
    'Unknown anomaly';

  let category = 'Runtime Exception';
  let severity: Postmortem['severity'] = 'SEV-2';
  let rootCause = 'An unexpected runtime exception escaped error handling and terminated the request path.';
  let checklist = [
    'Reproduce with the exact payload and environment variables from the failing window.',
    'Add a targeted guard + unit test covering the failing edge case.',
    'Confirm error boundary / structured logging surfaces the root frame without leaking secrets.',
  ];

  if (/Cannot read properties of (undefined|null)|TypeError/i.test(text)) {
    category = 'Null / Undefined Dereference';
    severity = 'SEV-2';
    rootCause = 'Code assumed an object property existed when the upstream value was null or undefined.';
    checklist = [
      'Validate the upstream response shape (e.g. Zod / runtime guard) before dereferencing.',
      'Inspect the top app frame for missing optional chaining or stale API contract assumptions.',
      'Add a regression test using an empty/partial payload.',
    ];
  } else if (/ECONNREFUSED|ETIMEDOUT|504|502|Timeout|Retry storm/i.test(text)) {
    category = 'Upstream Timeout / Cascade';
    severity = 'SEV-1';
    rootCause = 'A downstream dependency stopped responding within budget, triggering retries or a gateway timeout.';
    checklist = [
      'Enforce explicit AbortController timeouts with capped exponential backoff + jitter.',
      'Check circuit breaker / rate-limit protection so retries do not amplify outages.',
      'Inspect latency histograms on the failing downstream service.',
    ];
  } else if (/Hydration|did not match/i.test(text)) {
    category = 'SSR Hydration Mismatch';
    severity = 'SEV-3';
    rootCause = 'Server-rendered HTML diverged from initial client render (often Date.now(), random values, or browser-only APIs).';
    checklist = [
      'Move window/localStorage/Date.now() reads into useEffect or client-only branches.',
      'Verify deterministic formatting/timezone between SSR and browser.',
    ];
  } else if (/CORS|Access-Control-Allow-Origin/i.test(text)) {
    category = 'CORS Policy Block';
    severity = 'SEV-3';
    rootCause = 'Browser rejected a cross-origin response lacking matching Access-Control-Allow-Origin or preflight headers.';
    checklist = [
      'Add an explicit origin allowlist and OPTIONS preflight handler on the target API.',
      'Verify credentials mode matches Access-Control-Allow-Credentials.',
    ];
  } else if (/OOM|out of memory|heap limit/i.test(text)) {
    category = 'Memory Exhaustion (OOM)';
    severity = 'SEV-1';
    rootCause = 'Unbounded buffer, listener leak, or massive in-memory allocation breached the container heap limit.';
    checklist = [
      'Stream large payloads instead of buffering entire bodies in memory.',
      'Audit event listeners, caches, and global Maps for missing eviction/TTL.',
    ];
  } else if (/deadlock|40P01|SQLITE_BUSY/i.test(text)) {
    category = 'Database Lock / Deadlock';
    severity = 'SEV-1';
    rootCause = 'Concurrent transactions acquired locks in conflicting orders or held write locks too long.';
    checklist = [
      'Enforce consistent row/table lock ordering and shorten transaction scope.',
      'Add idempotent retry logic for transient serialization failures.',
    ];
  } else if (/401|403|jwt|token expired|invalid signature/i.test(text)) {
    category = 'Auth / Token Failure';
    severity = 'SEV-2';
    rootCause = 'Expired, malformed, or mis-signed credentials prevented the request from authenticating.';
    checklist = [
      'Check clock skew, signing secret rotation, and token refresh race conditions.',
      'Confirm auth middleware rejects alg:none and logs sanitized reason codes.',
    ];
  }

  const timeline: Postmortem['timeline'] = [];
  timeline.push({
    step: 'T+0.0s · Trigger',
    detail: firstErrorLine.slice(0, 140),
    tone: 'coral',
  });
  if (blameFiles[0]) {
    timeline.push({
      step: 'T+0.01s · Impact Zone',
      detail: `Primary non-vendor frame: ${blameFiles[0]}`,
      tone: 'amber',
    });
  }
  const warnLine = lines.find((l) => /\b(WARN|retry|throttle|slow|queue)\b/i.test(l));
  if (warnLine) {
    timeline.push({
      step: 'T+0.3s · Amplification',
      detail: warnLine.slice(0, 140),
      tone: 'amber',
    });
  }
  const fatalLine = lines.find((l) => /\b(FATAL|504|502|500|crash|killed|exit)\b/i.test(l) && l !== firstErrorLine);
  if (fatalLine) {
    timeline.push({
      step: 'T+1.8s · Flight Recorder Cut',
      detail: fatalLine.slice(0, 140),
      tone: 'coral',
    });
  }
  timeline.push({
    step: 'Recovery · Recommended',
    detail: checklist[0],
    tone: 'phosphor',
  });

  const title = `${category}${blameFiles[0] ? ` in ${blameFiles[0].split(':')[0]}` : ''}`;
  const summary = `Blackbox classified this trace as **${category}** (${severity}). ${blameFiles.length ? `Top suspect: \`${blameFiles[0]}\`.` : 'No non-vendor stack frames extracted.'}`;

  const markdown = [
    `### Incident Postmortem — ${title}`,
    `- **Severity:** ${severity}`,
    `- **Category:** ${category}`,
    blameFiles.length ? `- **Primary suspect files:** ${blameFiles.map((f) => `\`${f}\``).join(', ')}` : '',
    ``,
    `#### Root Cause`,
    rootCause,
    ``,
    `#### Timeline`,
    ...timeline.map((t) => `- **${t.step}** — ${t.detail}`),
    ``,
    `#### Action Items`,
    ...checklist.map((c) => `- [ ] ${c}`),
  ]
    .filter(Boolean)
    .join('\n');

  return {
    title,
    severity,
    category,
    summary,
    rootCause,
    blameFiles,
    timeline,
    checklist,
    markdown,
  };
}
