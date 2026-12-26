import { probePublic, DestinationError } from '@/lib/publicUrl';
import { audit, suspended } from '@/lib/policy';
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

const SECURITY_HEADERS = [
  'strict-transport-security',
  'content-security-policy',
  'x-content-type-options',
  'x-frame-options',
  'referrer-policy',
];

let active = 0;
export async function GET(req: Request) {
  if (suspended('probe')) return Response.json({ error: 'Probes are paused.' }, { status: 503 });
  const { searchParams } = new URL(req.url);
  const rawUrl = searchParams.get('url') ?? '';
  if (!rawUrl.trim()) {
    return Response.json({ error: 'Missing ?url= parameter.' }, { status: 400 });
  }

  if (active >= 8) return Response.json({ error: 'Probe capacity reached.' }, { status: 503 });
  active++;
  try {
    const { original, res, bytes, ttfbMs, downloadMs, totalMs } = await probePublic(
      rawUrl,
      AbortSignal.any([req.signal, AbortSignal.timeout(8000)]),
    );
    const encoding = res.headers.get('content-encoding') || 'none';
    const cacheControl = res.headers.get('cache-control') || 'none';
    const contentType = res.headers.get('content-type') || 'unknown';
    const securityHeaders = SECURITY_HEADERS.map((name) => {
      const value = res.headers.get(name);
      return { name, present: Boolean(value), value };
    });

    const missingSec = securityHeaders.filter((h) => !h.present).length;
    const findings: string[] = [];
    let score = 100;

    if (res.status >= 400) {
      score -= 35;
      findings.push(
        `Returned HTTP ${res.status} (${res.statusText || 'error'}). Not a great first impression.`,
      );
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
      findings.push(
        `Heavy payload (${Math.round(bytes / 1024)}KB+ sampled). Consider trimming the HTML/JS diet.`,
      );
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
      url: original,
      finalUrl: res.url || original,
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
  } catch (err) {
    if (err instanceof DestinationError) {
      audit('blocked-target');
      return Response.json(
        { error: 'Use a public HTTP or HTTPS destination on its default port.' },
        { status: 400 },
      );
    }
    const timeout = err instanceof Error && ['TimeoutError', 'AbortError'].includes(err.name);
    return Response.json(
      { error: timeout ? 'Probe timed out.' : 'Could not reach this destination.' },
      { status: timeout ? 504 : 502 },
    );
  } finally {
    active--;
  }
}
