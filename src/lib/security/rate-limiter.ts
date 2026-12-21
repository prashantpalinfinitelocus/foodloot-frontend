export interface RateLimits {
  /** Page views (GET and HEAD) a minute per visitor. */
  reads: number;
  /** Actions (POST: sign-in, code entry, claims, filters) a minute per visitor. */
  writes: number;
  windowMs?: number;
}

/**
 * A fixed-window counter per visitor address, kept in this server's memory. Each instance counts for itself, so the real
 * ceiling is a little higher when several instances run; the load balancer's own limit sits behind it. Returns the seconds
 * to wait when the visitor is over the limit, or 0.
 */
export class RateLimiter {
  private readonly buckets = new Map<string, { n: number; reset: number }>();
  private swept = Date.now();

  constructor(private readonly limits: RateLimits) {}

  take(ip: string, method: string, now: number = Date.now()): number {
    const windowMs = this.limits.windowMs ?? 60_000;
    const read = method === "GET" || method === "HEAD";
    const limit = read ? this.limits.reads : this.limits.writes;
    if (limit <= 0) return 0;

    if (now - this.swept > windowMs) {
      for (const [key, bucket] of this.buckets) if (now > bucket.reset) this.buckets.delete(key);
      this.swept = now;
    }
    const key = `${ip}|${read ? "r" : "w"}`;
    let bucket = this.buckets.get(key);
    if (!bucket || now > bucket.reset) {
      bucket = { n: 0, reset: now + windowMs };
      this.buckets.set(key, bucket);
    }
    bucket.n += 1;
    return bucket.n <= limit ? 0 : Math.ceil((bucket.reset - now) / 1000);
  }
}
