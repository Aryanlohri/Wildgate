// Lightweight in-memory sliding-window rate limiter per client IP.
// Protects outbound probe and GitHub endpoints from accidental bursts.

type Bucket = { timestamps: number[] };
const buckets = new Map<string, Bucket>();

export function checkRateLimit(
  key: string,
  limit = 30,
  windowMs = 60_000,
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  if (buckets.size >= 10000 && !buckets.has(key)) {
    for (const [id, b] of buckets) if ((b.timestamps.at(-1) ?? 0) < now - 3600000) buckets.delete(id);
    if (buckets.size >= 10000) return { allowed: false, remaining: 0, retryAfterSec: 60 };
  }
  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, bucket);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return { allowed: true, remaining: Math.max(0, limit - bucket.timestamps.length), retryAfterSec: 0 };
}

export function rateLimitResponse(retryAfterSec: number) {
  return Response.json(
    { error: `Rate limit exceeded. Retry in ${retryAfterSec}s.` },
    {
      status: 429,
      headers: { 'Retry-After': String(retryAfterSec) },
    },
  );
}
