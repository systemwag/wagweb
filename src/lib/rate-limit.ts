/**
 * Minimal in-memory fixed-window rate limiter.
 *
 * Per-instance only (resets on restart, not shared across serverless
 * instances) — adequate as a brute-force/spam speed bump for this site's
 * single-instance deployment. Swap for Redis/KV if the site is ever scaled
 * horizontally.
 *
 * Per-IP keys refuse; they rely on X-Forwarded-For, which Vercel overwrites
 * but a client can forge on a host that doesn't. Keys shared by all visitors
 * must never refuse — a stranger could use them up and lock everyone out.
 * Callers read those with `countHit`/`hitCount` and degrade instead: slow the
 * login down, stop sending a message per lead.
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5000;

/** Records a hit and returns how many the key has in the current window. */
export function countHit(key: string, windowMs: number): number {
  const now = Date.now();

  if (buckets.size > MAX_BUCKETS) {
    for (const [k, b] of buckets) if (now > b.resetAt) buckets.delete(k);
    // Still full (a flood of unique keys) — drop the oldest so memory stays bounded.
    for (const k of buckets.keys()) {
      if (buckets.size <= MAX_BUCKETS) break;
      buckets.delete(k);
    }
  }

  const bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return 1;
  }
  bucket.count += 1;
  return bucket.count;
}

/** Hits the key has in its current window, without recording one. */
export function hitCount(key: string): number {
  const bucket = buckets.get(key);
  return bucket && Date.now() <= bucket.resetAt ? bucket.count : 0;
}

/** Records a hit. Returns true if the call is allowed, false if the limit is exceeded. */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  return countHit(key, windowMs) <= limit;
}

/** Best-effort client IP (behind a proxy/CDN the first XFF hop). */
export function clientIp(req: Request): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    'unknown'
  );
}
