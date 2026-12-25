import assert from 'node:assert/strict';
import test from 'node:test';
import { detectIntent, parseGitHubPR, parseGitHubRepo } from '../lib/router.ts';
import { scanGitDiff } from '../lib/diffScan.ts';
import { parseCrashLog } from '../lib/logParse.ts';
import { checkRateLimit } from '../lib/rateLimit.ts';

test('router parses GitHub repo URLs, PR URLs, comparisons, URLs, and users', () => {
  assert.deepEqual(parseGitHubRepo('vercel/next.js'), { owner: 'vercel', repo: 'next.js' });
  assert.deepEqual(parseGitHubRepo('https://github.com/oven-sh/bun.git'), { owner: 'oven-sh', repo: 'bun' });
  assert.deepEqual(parseGitHubPR('https://github.com/vercel/next.js/pull/42'), {
    owner: 'vercel',
    repo: 'next.js',
    number: 42,
  });
  assert.equal(detectIntent('torvalds')?.href, '/night-watch/torvalds');
  assert.equal(detectIntent('bun vs deno')?.label, 'Orbit War');
  assert.equal(detectIntent('https://example.com')?.label, 'Dark Matter');
  assert.equal(detectIntent('arena')?.href, '/arena');
});

test('diffScan redacts secrets, tracks line numbers, and skips lockfiles', () => {
  const diff = `diff --git a/package-lock.json b/package-lock.json
--- a/package-lock.json
+++ b/package-lock.json
@@ -1,2 +1,3 @@
+  "token": "sk-live-0123456789abcdef",
diff --git a/src/auth.ts b/src/auth.ts
--- a/src/auth.ts
+++ b/src/auth.ts
@@ -10,2 +10,4 @@
+  const key = "sk-live-9876543210abcdef";
+  return eval("x");`;

  const report = scanGitDiff(diff);
  assert.equal(report.skippedFiles, 1);
  assert.equal(report.secretsRedacted, 1);
  assert.equal(report.findings.length, 2);
  assert.equal(report.findings[0].file, 'src/auth.ts');
  assert.equal(report.findings[0].line, 10);
  assert.ok(report.findings[0].snippet.includes('••••••••'));
  assert.ok(!report.markdown.includes('9876543210abcdef'));
  assert.ok(report.sarif.includes('"version": "2.1.0"'));
});

test('logParse classifies TypeError and extracts blame frames', () => {
  const pm = parseCrashLog(`TypeError: Cannot read properties of undefined (reading 'id')
    at handler (src/api/orders.ts:42:10)`);
  assert.equal(pm.category, 'Null / Undefined Dereference');
  assert.ok(pm.blameFiles.includes('src/api/orders.ts:42:10'));
  assert.ok(pm.markdown.includes('Incident Postmortem'));
});

test('rateLimit blocks bursts past limit within window', () => {
  const key = `test-${Date.now()}`;
  assert.equal(checkRateLimit(key, 2, 10_000).allowed, true);
  assert.equal(checkRateLimit(key, 2, 10_000).allowed, true);
  const blocked = checkRateLimit(key, 2, 10_000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
});
