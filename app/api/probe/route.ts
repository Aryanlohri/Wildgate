import dns from 'node:dns/promises';
import net from 'node:net';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rateLimit';

export type ProbeResult = {
  url: string;
  finalUrl: string;
  status: number;
  statusText: string;
  ttfbMs: number;
  downloadMs: number;
  totalMs: number;
  bytes: number;
  contentType: string;
  encoding: string;
  cacheControl: string;
  redirected: boolean;
  grade: 'S' | 'A' | 'B' | 'C' | 'D' | 'F';
  verdict: string;
  securityHeaders: Array<{ name: string; present: boolean; value: string | null }>;
  findings: string[];
};

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80:')) return true;
    if (lower.startsWith('::ffff:')) return isPrivateIp(lower.slice(7));
    return false;
  }
  return true;
}

async function assertPublicUrl(raw: string): Promise<URL> {
  const normalized = /^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`;
  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    throw new Error('Invalid URL. Give me a real https:// address.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are allowed.');
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Blocked local/internal host for SSRF safety.');
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('Blocked private IP address for SSRF safety.');
    return parsed;
  }
  const resolved = await dns.lookup(host, { all: true }).catch(() => []);
  if (resolved.length === 0) {
    throw new Error(`Could not resolve DNS for ${host}.`);
  }
  for (const r of resolved) {
    if (isPrivateIp(r.address)) {
      throw new Error('Hostname resolves to a private/loopback IP. Probe refused.');
    }
  }
  return parsed;
}

const SECURITY_HEADERS = [
  'strict-transport-security',
  'content-security-policy',
  'x-content-type-options',
  'x-frame-options',
  'referrer-policy',
];

export async function GET(req: Request) {
  const rl = checkRateLimit(`probe:${getClientIp(req)}`, 24, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const { searchParams } = new URL(req.url);
  const rawUrl = searchParams.get('url') ?? '';
  if (!rawUrl.trim()) {
    return Response.json({ error: 'Missing ?url= parameter.' }, { status: 400 });
  }

  let target: URL;
  try {
    target = await assertPublicUrl(rawUrl);
  } catch (err: any) {
    return Response.json({ error: err?.message ?? 'Invalid target URL.' }, { status: 400 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const t0 = performance.now();
    const res = await fetch(target.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Wildgate-Probe/1.0',
        'Accept-Encoding': 'gzip, deflate, br',
      },
      cache: 'no-store',
    });
    const tHeaders = performance.now();

    // Read capped body (max 512KB) so bloated pages cannot stall the server
    const reader = res.body?.getReader();
    let bytes = 0;
    const MAX_BYTES = 512 * 1024;
    if (reader) {
      while (bytes < MAX_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value?.byteLength ?? 0;
      }
      if (bytes >= MAX_BYTES) {
        await reader.cancel().catch(() => {});
      }
    }
    const tEnd = performance.now();

    const ttfbMs = Math.max(1, Math.round(tHeaders - t0));
    const downloadMs = Math.max(0, Math.round(tEnd - tHeaders));
    const totalMs = Math.max(1, Math.round(tEnd - t0));

    const encoding = res.headers.get('content-encoding') ?? 'none';
    const cacheControl = res.headers.get('cache-control') ?? 'none';
    const contentType = res.headers.get('content-type') ?? 'unknown';

    const securityHeaders = SECURITY_HEADERS.map((name) => {
      const value = res.headers.get(name);
      return { name, present: Boolean(value), value };
    });

    const missingSec = securityHeaders.filter((h) => !h.present).length;
    const findings: string[] = [];
    let score = 100;

    if (res.status >= 400) {
      score -= 35;
      findings.push(`Returned HTTP ${res.status} (${res.statusText || 'error'}). Not a great first impression.`);
    }
    if (ttfbMs > 800) {
      score -= 22;
      findings.push(`Slow TTFB (${ttfbMs}ms). The server took a nap before sending byte one.`);
    } else if (ttfbMs > 350) {
      score -= 10;
      findings.push(`Moderate TTFB (${ttfbMs}ms). Fine, not winning any drag races.`);
    }
    if (bytes > 250 * 1024) {
      score -= 15;
      findings.push(`Heavy payload (${Math.round(bytes / 1024)}KB+ sampled). Consider trimming the HTML/JS diet.`);
    }
    if (encoding === 'none' && bytes > 4096) {
      score -= 12;
      findings.push('No gzip/br Content-Encoding detected on response.');
    }
    if (cacheControl === 'none') {
      score -= 8;
      findings.push('Missing Cache-Control header.');
    }
    if (missingSec >= 3) {
      score -= 14;
      findings.push(`${missingSec}/${SECURITY_HEADERS.length} recommended security headers are missing.`);
    } else if (missingSec > 0) {
      score -= missingSec * 3;
      findings.push(`${missingSec} security header${missingSec > 1 ? 's' : ''} missing.`);
    }

    score = Math.max(0, Math.min(100, score));
    const grade: ProbeResult['grade'] =
      score >= 92 ? 'S' : score >= 82 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 40 ? 'D' : 'F';

    const verdict =
      grade === 'S'
        ? `Blazingly clean (${totalMs}ms). Whoever tuned this deserves a raise.`
        : grade === 'A'
          ? `Snappy and buttoned up (${totalMs}ms). Minor header polish left.`
          : grade === 'B'
            ? `Respectable (${totalMs}ms), with a couple of easy wins sitting on the table.`
            : grade === 'C'
              ? `Sluggish around the edges (${totalMs}ms). Gravity is winning.`
              : `Ouch (${totalMs}ms). This response needs a diet, compression, and a hug.`;

    const payload: ProbeResult = {
      url: target.toString(),
      finalUrl: res.url || target.toString(),
      status: res.status,
      statusText: res.statusText,
      ttfbMs,
      downloadMs,
      totalMs,
      bytes,
      contentType,
      encoding,
      cacheControl,
      redirected: res.redirected,
      grade,
      verdict,
      securityHeaders,
      findings,
    };
    return Response.json(payload);
  } catch (err: any) {
    const msg =
      err?.name === 'AbortError'
        ? 'Probe timed out after 8 seconds. That endpoint is moving in slow motion.'
        : `Probe failed: ${err?.message ?? 'network error'}`;
    return Response.json({ error: msg }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
