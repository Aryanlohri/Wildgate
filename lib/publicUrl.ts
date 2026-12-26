import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import ipaddr from 'ipaddr.js';

export class DestinationError extends Error {}

export function publicIP(ip: string) {
  if (!ipaddr.isValid(ip) || ip.includes('%')) return false;
  const addr = ipaddr.parse(ip);
  if (addr.range() !== 'unicast') return false;
  // Only native global unicast IPv6. Exclude transition and special-use ranges.
  if (addr instanceof ipaddr.IPv6)
    return (
      addr.match(ipaddr.parse('2000::') as ipaddr.IPv6, 3) &&
      !addr.match(ipaddr.parse('2001::') as ipaddr.IPv6, 23) &&
      !addr.match(ipaddr.parse('3fff::') as ipaddr.IPv6, 20)
    );
  return true;
}

export function parsePublicUrl(input: string) {
  const raw = input.trim();
  if (!raw || raw.length > 2048 || /[\x00-\x20\\]/.test(raw)) throw new DestinationError();
  let u: URL;
  try {
    u = new URL(raw.includes('://') ? raw : 'https://' + raw);
  } catch {
    throw new DestinationError();
  }
  const host = u.hostname
    .replace(/^\[|\]$/g, '')
    .replace(/\.$/, '')
    .toLowerCase();
  if (
    !['https:', 'http:'].includes(u.protocol) ||
    u.username ||
    u.password ||
    u.port ||
    /(^|\.)(localhost|internal|local|home|lan)$/.test(host) ||
    (ipaddr.isValid(host) ? !publicIP(host) : !host.includes('.'))
  )
    throw new DestinationError();
  u.hash = '';
  return u;
}

async function resolve(host: string, signal: AbortSignal) {
  const name = host.replace(/^\[|\]$/g, '');
  const addresses = await Promise.race([
    dns.lookup(name, { all: true }),
    new Promise<never>((_, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    }),
  ]);
  if (!addresses.length || addresses.some((a) => !publicIP(a.address))) throw new DestinationError();
  return addresses.find((a) => a.family === 4) ?? addresses[0];
}

export async function probePublic(input: string, signal: AbortSignal) {
  const start = performance.now();
  let target = parsePublicUrl(input);
  const original = target.href;
  for (let hop = 0; hop <= 3; hop++) {
    signal.throwIfAborted();
    const ip = await resolve(target.hostname, signal);
    // Dial the checked address without a second DNS lookup. Keep the original Host and TLS identity.
    const res = await new Promise<http.IncomingMessage>((accept, reject) => {
      const transport = target.protocol === 'https:' ? https : http;
      const req = transport.get(
        target,
        {
          agent: false,
          signal,
          family: ip.family,
          lookup: (_host, _options, callback) => callback(null, ip.address, ip.family),
          maxHeaderSize: 16384,
          headers: { 'User-Agent': 'Vesper-Probe/1.0', 'Accept-Encoding': 'gzip, deflate, br' },
        },
        accept,
      );
      req.on('error', reject);
    });
    const received = performance.now();
    const status = res.statusCode || 502;
    if ([301, 302, 303, 307, 308].includes(status) && res.headers.location) {
      res.destroy();
      target = parsePublicUrl(new URL(res.headers.location, target).href);
      continue;
    }
    let bytes = 0;
    try {
      for await (const chunk of res) {
        bytes = Math.min(524288, bytes + chunk.length);
        if (bytes === 524288) break;
      }
    } finally {
      res.destroy();
    }
    const end = performance.now();
    const headers = new Headers();
    for (const [key, value] of Object.entries(res.headers))
      if (typeof value === 'string') headers.set(key, value);
    const ms = (n: number) => Math.max(1, Math.round(n));
    return {
      original,
      res: {
        url: target.href,
        headers,
        status,
        statusText: http.STATUS_CODES[status] || '',
        redirected: hop > 0,
      },
      bytes,
      ttfbMs: ms(received - start),
      downloadMs: ms(end - received),
      totalMs: ms(end - start),
    };
  }
  throw new DestinationError();
}
