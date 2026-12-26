import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePublicUrl, publicIP } from '../lib/publicUrl.ts';
import { parsePR, validPair, safeHistoryUrl } from '../lib/validation.ts';
import { limits, clientId, sameOrigin, suspended } from '../lib/policy.ts';
import { parseCrashLog } from '../lib/logParse.ts';

test('only web destinations on standard ports are admitted', () => {
  assert.equal(parsePublicUrl('example.org/#test').href, 'https://example.org/');
  for (const s of [
    'localhost',
    'http://a.internal',
    'https://name:pass@example.org',
    'https://example.com:8000',
    'ftp://example.org',
  ])
    assert.throws(() => parsePublicUrl(s));
});
test('public address classification covers both families', () => {
  for (const a of [
    '127.0.0.1',
    '::1',
    '10.0.0.1',
    '169.254.5.5',
    '::ffff:127.0.0.1',
    'fc00::1',
    '2001:db8::1',
    '224.0.0.2',
  ])
    assert.equal(publicIP(a), false, a);
  assert.ok(publicIP('1.1.1.1') && publicIP('2606:4700:4700::1111'));
});
test('input rules and history strip sensitive fields', () => {
  assert.equal(parsePR('owner/project#12')?.num, '12');
  assert.equal(parsePR('https://github.com/example/project/pull/42')?.owner, 'example');
  assert.equal(parsePR('foo/bar#0'), undefined);
  assert.ok(!validPair('foo/..') && !validPair('foo/bar/baz'));
  assert.equal(safeHistoryUrl('https://example.com/item?query=private#private'), 'https://example.com/item');
  const key = 'ghp_' + 'x'.repeat(28);
  assert.ok(!parseCrashLog('TypeError: ' + key + '\n at example (file.js:8:1)').markdown.includes(key));
});
test('analysis routes share quotas and proxy identity is opt-in', () => {
  assert.deepEqual(limits('/repo/owner/repo'), limits('/api/github/repo/owner/repo'));
  assert.equal(limits('/api/probe')?.[1], 10);
  delete process.env.TRUSTED_IP_HEADER;
  delete process.env.VERCEL;
  const url = 'https://example.org';
  assert.equal(
    clientId(new Request(url)),
    clientId(new Request(url, { headers: { 'x-forwarded-for': 'example' } })),
  );
  process.env.NEXT_PUBLIC_SITE_URL = url;
  assert.ok(sameOrigin(new Request(url, { headers: { origin: url } })));
  assert.ok(!sameOrigin(new Request(url, { headers: { origin: 'https://example.net' } })));
  process.env.LOCKDOWN = '1';
  assert.ok(suspended('probe') && suspended('github') && suspended('auth'));
  delete process.env.LOCKDOWN;
});
test('development sessions use revocable opaque IDs and one-time state', async () => {
  for (const k of ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'REQUIRE_REDIS', 'DISABLE_AUTH'])
    delete process.env[k];
  Object.assign(process.env, {
    NODE_ENV: 'test',
    GITHUB_CLIENT_ID: 'test',
    GITHUB_CLIENT_SECRET: 'test',
    AUTH_SECRET: 'short',
  });
  const s = await import('../lib/sessions.ts');
  assert.ok(!s.configured());
  process.env.AUTH_SECRET = s.randomId();
  const account = { githubId: 42, login: 'test', name: null, avatar_url: '', accessToken: 'fixture' };
  const a = await s.createSession(account, 'Chrome');
  const b = await s.createSession(account, 'Firefox');
  const current = await s.lookup(a);
  assert.ok(current && !a.includes('fixture'));
  assert.equal((await s.sessions(current)).length, 2);
  await s.revoke(current, current.id);
  assert.equal(await s.lookup(a), null);
  const unrelated = await s.lookup(await s.createSession({ ...account, githubId: 43 }, 'Chrome'));
  assert.ok(unrelated);
  assert.equal(await s.revoke(unrelated, current.id), false);
  const other = await s.lookup(b);
  assert.ok(other);
  assert.equal(await s.revoke(unrelated, other.id), false);
  await s.revoke(other, 'all');
  assert.equal(await s.lookup(b), null);
  const { put, get } = await import('../lib/store.ts');
  await put('test-state', 'ok', 60);
  assert.equal(await get('test-state', true), 'ok');
  assert.equal(await get('test-state', true), null);
});
