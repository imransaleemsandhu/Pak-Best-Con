/**
 * Fixed-window in-memory rate limiter.
 * Limitation (documented): state is per process. For multi-instance deployments replace the store with Redis.
 * Account-level brute-force protection does not rely on this — it is enforced in the database (User.lockedUntil).
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
let lastSweep = Date.now();

function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Automated test runs register and sign in many times from one IP. E2E_RELAX_RATE_LIMITS=1 raises limits 100×,
 * but only outside production — the flag is ignored when NODE_ENV=production.
 */
const relaxFactor = process.env.NODE_ENV !== "production" && process.env.E2E_RELAX_RATE_LIMITS === "1" ? 100 : 1;

export function rateLimit(key: string, baseLimit: number, windowMs: number): RateLimitResult {
  const limit = baseLimit * relaxFactor;
  const now = Date.now();
  sweep(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }
  bucket.count += 1;
  const allowed = bucket.count <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - bucket.count),
    retryAfterSeconds: allowed ? 0 : Math.ceil((bucket.resetAt - now) / 1000),
  };
}

export function resetRateLimits(): void {
  buckets.clear();
}

/** Common policies. */
export const LIMITS = {
  login: { limit: 10, windowMs: 15 * 60_000 },
  register: { limit: 5, windowMs: 60 * 60_000 },
  // Backstop per IP and per address; the database caps codes at 5 per address per 10 minutes (services/otp.ts).
  passwordReset: { limit: 10, windowMs: 60 * 60_000 },
  enquiry: { limit: 8, windowMs: 10 * 60_000 },
  checkout: { limit: 10, windowMs: 10 * 60_000 },
  search: { limit: 120, windowMs: 60_000 },
  whatsappTrack: { limit: 30, windowMs: 10 * 60_000 },
  upload: { limit: 60, windowMs: 10 * 60_000 },
  otpSend: { limit: 10, windowMs: 60 * 60_000 },
  otpVerify: { limit: 30, windowMs: 15 * 60_000 },
} as const;
