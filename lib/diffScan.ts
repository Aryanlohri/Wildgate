export type DiffFinding = {
  id: string;
  severity: 'high' | 'medium' | 'low';
  rule: string;
  ruleId: string;
  file: string;
  line: number;
  snippet: string;
  roast: string;
  executive: string;
};

export type DiffScanReport = {
  filesChanged: number;
  skippedFiles: number;
  additions: number;
  deletions: number;
  recklessnessScore: number;
  verdict: string;
  executiveVerdict: string;
  findings: DiffFinding[];
  secretsRedacted: number;
  markdown: string;
  sarif: string;
};

const IGNORED_FILE_RE =
  /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb|Cargo\.lock|composer\.lock|poetry\.lock)$|\.min\.(js|css)$/i;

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
  ruleId: string;
  rule: string;
  severity: DiffFinding['severity'];
  weight: number;
  pattern: RegExp;
  roast: string;
  executive: string;
};

const SECRET_RE = /\b(sk-[A-Za-z0-9_-]{12,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,})\b/g;

export function redactSecrets(input: string): { text: string; count: number } {
  let count = 0;
  const text = input.replace(SECRET_RE, (match) => {
    count += 1;
    const prefix = match.slice(0, Math.min(7, match.length));
    return `${prefix}••••••••`;
  });
  return { text, count };
}

const RULES: Rule[] = [
  {
    ruleId: 'WG001',
    rule: 'Possible Hardcoded Secret',
    severity: 'high',
    weight: 38,
    pattern: /\b(sk-[A-Za-z0-9_-]{12,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,})\b/,
    roast: 'Looks like a live credential sitting in plain sight. Value masked—rotate it before merge.',
    executive: 'Potential hardcoded credential detected. Value redacted from output; rotate and migrate to environment secrets.',
  },
  {
    ruleId: 'WG002',
    rule: 'Dangerous eval() / Dynamic Code',
    severity: 'high',
    weight: 34,
    pattern: /\beval\s*\(|new\s+Function\s*\(/,
    roast: 'eval() in a PR is an open invitation for arbitrary mischief.',
    executive: 'Dynamic code execution detected; replace with explicit parsing or allowlisted dispatch.',
  },
  {
    ruleId: 'WG003',
    rule: 'XSS HTML Sink',
    severity: 'high',
    weight: 26,
    pattern: /dangerouslySetInnerHTML|\.innerHTML\s*=/,
    roast: 'Raw HTML injection surface detected. Triple-check sanitization.',
    executive: 'Raw HTML sink introduced; ensure strict sanitization or prefer escaped template rendering.',
  },
  {
    ruleId: 'WG004',
    rule: 'Swallowed Empty catch {}',
    severity: 'medium',
    weight: 18,
    pattern: /catch\s*(\([^)]*\))?\s*\{\s*\}/,
    roast: 'Empty catch block: silently deleting the crime scene so nobody can debug it later.',
    executive: 'Silent exception handler suppresses failures and reduces observability.',
  },
  {
    ruleId: 'WG005',
    rule: 'TypeScript Escape Hatch (any / @ts-ignore)',
    severity: 'medium',
    weight: 11,
    pattern: /:\s*any\b|\bas\s+any\b|@ts-ignore|@ts-nocheck/,
    roast: 'Type safety quietly asked to leave the room.',
    executive: 'Type-checking suppression detected; narrow types explicitly where practical.',
  },
  {
    ruleId: 'WG006',
    rule: 'Leftover console.log / debugger',
    severity: 'low',
    weight: 6,
    pattern: /\bconsole\.(log|debug)\s*\(|\bdebugger\b/,
    roast: 'Debugging artifact still attached like a price tag on a jacket.',
    executive: 'Temporary debug statement remains in added lines.',
  },
  {
    ruleId: 'WG007',
    rule: 'TODO / FIXME / HACK Marker',
    severity: 'low',
    weight: 7,
    pattern: /\b(TODO|FIXME|HACK|XXX)\b/,
    roast: 'Future-you just inherited a mysterious gift.',
    executive: 'Deferred maintenance marker added; consider linking a tracked issue.',
  },
];

export function scanGitDiff(rawDiff: string): DiffScanReport {
  const lines = rawDiff.split(/\r?\n/);
  let currentFile = 'unknown';
  let currentIgnored = false;
  let currentLine = 1;
  let filesChanged = 0;
  let skippedFiles = 0;
  let additions = 0;
  let deletions = 0;
  let secretsRedacted = 0;
  const findings: DiffFinding[] = [];
  let score = 0;

  for (const line of lines) {
    if (line.startsWith('diff --git ')) {
      filesChanged += 1;
      const m = line.match(/b\/(.+)$/);
      currentFile = m ? m[1] : currentFile;
      currentIgnored = IGNORED_FILE_RE.test(currentFile);
      if (currentIgnored) skippedFiles += 1;
      continue;
    }
    if (line.startsWith('+++ b/')) {
      currentFile = line.slice(6).trim();
      const nextIgnored = IGNORED_FILE_RE.test(currentFile);
      if (nextIgnored && !currentIgnored) skippedFiles += 1;
      currentIgnored = nextIgnored;
      continue;
    }
    if (currentIgnored) continue;
    const hunkMatch = line.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunkMatch) {
      currentLine = Number(hunkMatch[1]) || 1;
      continue;
    }
    if (line.startsWith('+') && !line.startsWith('+++')) {
      const code = line.slice(1);
      additions += 1;
      const redacted = redactSecrets(code);
      secretsRedacted += redacted.count;
      for (const r of RULES) {
        if (r.pattern.test(code)) {
          score += r.weight;
          findings.push({
            id: `${findings.length}-${r.ruleId}`,
            ruleId: r.ruleId,
            severity: r.severity,
            rule: r.rule,
            file: currentFile,
            line: currentLine,
            snippet: redacted.text.trim().slice(0, 120),
            roast: r.roast,
            executive: r.executive,
          });
        }
      }
      currentLine += 1;
    } else if (line.startsWith('-') && !line.startsWith('---')) {
      deletions += 1;
    } else if (!line.startsWith('\\')) {
      currentLine += 1;
    }
  }

  if (filesChanged === 0 && additions > 0) filesChanged = 1;
  if (deletions > 300) {
    score += 12;
    findings.push({
      id: 'mass-delete',
      ruleId: 'WG008',
      severity: 'medium',
      rule: 'Heavy Deletion Event',
      file: `${filesChanged} files`,
      line: 1,
      snippet: `-${deletions} lines removed`,
      roast: 'Brave refactor or accidental purge? Either way, read twice.',
      executive: `Large deletion detected (-${deletions} lines); verify test coverage on removed paths.`,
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

  const executiveVerdict =
    recklessnessScore === 0
      ? 'No deterministic risk signals identified across added lines.'
      : recklessnessScore < 25
        ? 'Low-risk diff with minor cleanup recommendations.'
        : recklessnessScore < 55
          ? 'Moderate risk signals present; manual review recommended.'
          : recklessnessScore < 80
            ? 'Elevated risk detected; resolve flagged items prior to merge.'
            : 'Critical risk signals identified; block merge pending remediation.';

  const markdown = [
    `### PR Crime Scene Review`,
    `- **Risk Score:** ${recklessnessScore}/100`,
    `- **Diff size:** ${filesChanged} files (+${additions} / -${deletions})`,
    secretsRedacted > 0 ? `- **Secrets auto-redacted:** ${secretsRedacted}` : '',
    `- **Summary:** ${executiveVerdict}`,
    ``,
    findings.length
      ? findings
          .map(
            (f) =>
              `- **[${f.severity.toUpperCase()} · ${f.ruleId}] ${f.rule}** (\`${f.file}:${f.line}\`): \`${f.snippet}\` — ${f.executive}`,
          )
          .join('\n')
      : `_No flagged patterns._`,
  ]
    .filter(Boolean)
    .join('\n');

  const sarifObj = {
    $schema: 'https://raw.githubusercontent.com/oasis-tcs/sarif-spec/main/sarif-2.1/schema/sarif-schema-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'Vesper PR Crime Scene',
            informationUri: 'https://github.com/Aryanlohri/Wildgate',
            rules: RULES.map((r) => ({
              id: r.ruleId,
              shortDescription: { text: r.rule },
            })),
          },
        },
        results: findings.map((f) => ({
          ruleId: f.ruleId,
          level: f.severity === 'high' ? 'error' : f.severity === 'medium' ? 'warning' : 'note',
          message: { text: `${f.rule}: ${f.executive}` },
          locations: [
            {
              physicalLocation: {
                artifactLocation: { uri: f.file },
                region: { startLine: Math.max(1, f.line) },
              },
            },
          ],
        })),
      },
    ],
  };

  return {
    filesChanged,
    skippedFiles,
    additions,
    deletions,
    recklessnessScore,
    verdict,
    executiveVerdict,
    findings,
    secretsRedacted,
    markdown,
    sarif: JSON.stringify(sarifObj, null, 2),
  };
}
