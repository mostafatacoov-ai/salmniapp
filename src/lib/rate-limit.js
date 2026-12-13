import "server-only";

// Small in-memory limiter (the app runs as a single process on Hostinger).
const buckets = globalThis.__salimniRate ?? (globalThis.__salimniRate = new Map());

export function rateLimit(key, { limit = 10, windowMs = 15 * 60 * 1000 } = {}) {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count += 1;
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
  }
  return entry.count <= limit;
}

export function resetRateLimit(key) {
  buckets.delete(key);
}

export function clientIp(request) {
  const fwd = request.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0] : request.headers.get("x-real-ip")) || "unknown";
}
