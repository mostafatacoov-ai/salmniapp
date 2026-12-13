import "server-only";

// Small in-memory limiter (the app runs as a single process on Hostinger).
const buckets = globalThis.__salimniRate ?? (globalThis.__salimniRate = new Map());
const MAX_BUCKETS = 5000;

function pruneBuckets(now) {
  for (const [k, v] of buckets) {
    if (v.resetAt <= now) buckets.delete(k);
  }
  // Hard cap against spoofed-key memory floods within a single window.
  if (buckets.size > MAX_BUCKETS) {
    const excess = buckets.size - MAX_BUCKETS;
    let removed = 0;
    for (const k of buckets.keys()) {
      buckets.delete(k);
      if (++removed >= excess) break;
    }
  }
}

export function rateLimit(key, { limit = 10, windowMs = 15 * 60 * 1000 } = {}) {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) pruneBuckets(now);
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

// True while `key` has used up `limit` in its window; unlike rateLimit(), this doesn't count.
export function isRateLimited(key, limit) {
  const entry = buckets.get(key);
  return Boolean(entry && entry.resetAt > Date.now() && entry.count >= limit);
}

export function resetRateLimit(key) {
  buckets.delete(key);
}

export function clientIp(request) {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    // Reverse proxies append the connecting client IP to the end of X-Forwarded-For.
    const parts = fwd
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return "unknown";
}
