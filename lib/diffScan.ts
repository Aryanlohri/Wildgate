export type DiffFinding = {
  id: string;
  severity: 'high' | 'medium' | 'low';
  rule: string;
  file: string;
  snippet: string;
  roast: string;
};

export type DiffScanReport = {
  filesChanged: number;
  additions: number;
  deletions: number;
  recklessnessScore: number;
  verdict: string;
  findings: DiffFinding[];
  markdown: string;
};

export const SAMPLE_DIFF = `diff --git a/src/auth/session.ts b/src/auth/session.ts
index 1122334..5566778 100644
--- a/src/auth/session.ts
+++ b/src/auth/session.ts
@@ -12,6 +12,15 @@ export async function verifyUser(token: string) {
+  const debugSecret = "sk-live-9876543210abcdef";
+  console.log("DEBUG token", token);
+  // TODO: fix this properly before prod launch
+  const payload: any = decodeRaw(token) as any;
+  try {
+    return await hydrate(payload);
+  } catch {}
+  return eval("payload.fallback");
 }`;

type Rule = {
  rule: string;
  severity: DiffFinding['severity'];
  weight: number;
  pattern: RegExp;
  roast: string;
};

const RULES: Rule[] = [
  {
    rule: 'Possible Hardcoded Secret',
    severity: 'high',
    weight: 38,
    pattern: /\b(sk-[A-Za-z0-9_-]{12,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,})\b/,
    roast: 'Looks like a live credential sitting in plain sight. Rotate it before this hits main.',
  },
  {
    rule: 'Dangerous eval() / Dynamic Code',
    severity: 'high',
    weight: 34,
    pattern: /\beval\s*\(|new\s+Function\s*\(/,
    roast: 'eval() in a PR is an open invitation for arbitrary mischief.',
  },
  {
    rule: 'XSS HTML Sink',
    severity: 'high',
    weight: 26,
    pattern: /dangerouslySetInnerHTML|\.innerHTML\s*=/,
    roast: 'Raw HTML injection surface detected. Triple-check sanitization.',
  },
  {
    rule: 'Swallowed Empty catch {}',
    severity: 'medium',
    weight: 18,
    pattern: /catch\s*(\([^)]*\))?\s*\{\s*\}/,
    roast: 'Empty catch block: silently deleting the crime scene so nobody can debug it later.',
  },
  {
    rule: 'TypeScript Escape Hatch (any / @ts-ignore)',
    severity: 'medium',
    weight: 11,
    pattern: /:\s*any\b|\bas\s+any\b|@ts-ignore|@ts-nocheck/,
    roast: 'Type safety quietly asked to leave the room.',
  },
  {
    rule: 'Leftover console.log / debugger',
    severity: 'low',
    weight: 6,
    pattern: /\bconsole\.(log|debug)\s*\(|\bdebugger\b/,
    roast: 'Debugging artifact still attached like a price tag on a jacket.',
  },
  {
    rule: 'TODO / FIXME / HACK Marker',
    severity: 'low',
    weight: 7,
    pattern: /\b(TODO|FIXME|HACK|XXX)\b/,
    roast: 'Future-you just inherited a mysterious gift.',
  },
];

export function scanGitDiff(rawDiff: string): DiffScanReport {
  const lines = rawDiff.split(/\r?\n/);
  let currentFile = 'unknown';
  let filesChanged = 0;
  let additions = 0;
  let deletions = 0;
  const findings: DiffFinding[] = [];
  let score = 0;

  for (const line of lines) {
    if (line.startsWith('diff --git ')) {
      filesChanged += 1;
      const m = line.match(/b\/(.+)$/);
      currentFile = m ? m[1] : currentFile;
      continue;
    }
    if (line.startsWith('+++ b/')) {
      currentFile = line.slice(6).trim();
      continue;
    }
    if (line.startsWith('+') && !line.startsWith('+++')) {
      const code = line.slice(1);
      additions += 1;
      for (const r of RULES) {
        if (r.pattern.test(code)) {
          score += r.weight;
          findings.push({
            id: `${findings.length}-${r.rule}`,
            severity: r.severity,
            rule: r.rule,
            file: currentFile,
            snippet: code.trim().slice(0, 120),
            roast: r.roast,
          });
        }
      }
    } else if (line.startsWith('-') && !line.startsWith('---')) {
      deletions += 1;
    }
  }

  if (filesChanged === 0 && additions > 0) filesChanged = 1;
  if (deletions > 300) {
    score += 12;
    findings.push({
      id: `mass-delete`,
      severity: 'medium',
      rule: 'Heavy Deletion Event',
      file: `${filesChanged} files`,
      snippet: `-${deletions} lines removed`,
      roast: 'Brave refactor or accidental purge? Either way, read twice.',
    });
  }

  const recklessnessScore = Math.min(100, score);
  const verdict =
    recklessnessScore === 0
      ? 'Suspiciously spotless. Approve before they change their mind.'
      : recklessnessScore < 25
        ? 'Mostly harmless. Minor polish left on the bumper.'
        : recklessnessScore < 55
          ? 'Proceed with eyebrows raised and tests running.'
          : recklessnessScore < 80
            ? 'Do not merge on a Friday. Preferably not on a Tuesday either.'
            : 'Full PR Crime Scene. Call security, then call the author.';

  const markdown = [
    `### PR Crime Scene Review`,
    `- **Recklessness Score:** ${recklessnessScore}/100`,
    `- **Diff size:** ${filesChanged} files (+${additions} / -${deletions})`,
    `- **Verdict:** ${verdict}`,
    ``,
    findings.length
      ? findings
          .map((f) => `- **[${f.severity.toUpperCase()}] ${f.rule}** in \`${f.file}\`: \`${f.snippet}\` — ${f.roast}`)
          .join('\n')
      : `_No sketchy patterns spotted._`,
  ].join('\n');

  return { filesChanged, additions, deletions, recklessnessScore, verdict, findings, markdown };
}
