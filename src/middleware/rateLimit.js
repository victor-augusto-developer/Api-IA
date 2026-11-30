const buckets = new Map();
const MAX_BUCKETS = 10_000;

function pruneBuckets(now) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, value] of buckets) {
    if (value.resetAt <= now) buckets.delete(key);
    if (buckets.size < MAX_BUCKETS) break;
  }
  if (buckets.size >= MAX_BUCKETS) buckets.clear();
}

export function rateLimit({ windowMs = 60_000, max = 20 } = {}) {
  if (!Number.isFinite(windowMs) || windowMs < 1000 || !Number.isInteger(max) || max < 1) {
    throw new TypeError("Configuração de rate limit inválida.");
  }
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || "unknown";
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    res.setHeader("RateLimit-Limit", String(max));
    res.setHeader("RateLimit-Remaining", String(Math.max(0, max - bucket.count)));
    res.setHeader("RateLimit-Reset", String(Math.ceil(bucket.resetAt / 1000)));
    if (bucket.count > max) {
      res.setHeader("Retry-After", String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))));
      return res.status(429).json({ error: "Limite de requisições excedido. Tente novamente mais tarde." });
    }
    next();
  };
}
