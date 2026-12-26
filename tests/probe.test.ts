import assert from 'node:assert/strict';
import test from 'node:test';
import dns from 'node:dns/promises';
import https from 'node:https';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import { probePublic, DestinationError } from '../lib/publicUrl.ts';

// No network traffic. Model a public redirect and verify the client uses the checked DNS answer.
for (const blocked of [false, true]) {
  test(
    blocked
      ? 'a redirect to a non-public destination is stopped before connection'
      : 'redirects are resolved independently and the read budget is enforced',
    async (t) => {
      const names: string[] = [];
      t.mock.method(dns, 'lookup', async (host: string) => {
        names.push(host);
        return [{ address: blocked && names.length === 2 ? '10.0.0.1' : '1.1.1.1', family: 4 }];
      });
      let count = 0;
      t.mock.method(https, 'get', (_url: URL, options: { lookup: Function }, respond: Function) => {
        count++;
        options.lookup('example.org', {}, (err: Error | null, address: string) => {
          assert.equal(err, null);
          assert.equal(address, '1.1.1.1');
        });
        const redirect = count === 1;
        const body = Readable.from([Buffer.alloc(600000)]);
        respond(
          Object.assign(body, {
            statusCode: redirect ? 302 : 200,
            headers: redirect ? { location: 'https://example.net/next' } : {},
          }),
        );
        return new EventEmitter();
      });
      const probe = probePublic('https://example.org', AbortSignal.timeout(1500));
      if (blocked) await assert.rejects(probe, DestinationError);
      else {
        const result = await probe;
        assert.equal(result.res.url, 'https://example.net/next');
        assert.equal(result.bytes, 524288);
      }
      assert.equal(count, blocked ? 1 : 2);
      assert.deepEqual(names, ['example.org', 'example.net']);
    },
  );
}
