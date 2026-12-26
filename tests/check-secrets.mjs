import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
// Fail without logging matched values. Test fixture tokens must be constructed, never real.
const paths = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0');
const sensitive =
  /(?:-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----|\bgh[opusr]_[a-zA-Z0-9]{36,}|\bgithub_pat_[A-Za-z0-9_]{50,}|\bAKIA[A-Z0-9]{16}\b|^(?:GITHUB_TOKEN|GITHUB_CLIENT_SECRET|AUTH_SECRET|UPSTASH_REDIS_REST_TOKEN|TURNSTILE_SECRET_KEY)=[^\s]{12,})/m;
for (const path of paths.filter((x) => x && !x.endsWith('.png') && x !== '.env.example')) {
  if (sensitive.test(readFileSync(path, 'utf8'))) {
    console.error('Potential secret in', path);
    process.exitCode = 1;
  }
}
