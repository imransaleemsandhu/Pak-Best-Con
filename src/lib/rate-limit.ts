import "server-only";
import { db } from "@/lib/db";

/**
 * Fixed-window rate limiting.
 *
 * - `rateLimitShared` (async): counters live in Postgres (`RateLimitBucket`), one atomic upsert per check, so the limit
 *   holds across every serverless instance. Used for everything security-relevant (sign-in, registration, codes,
 *   password reset, enquiries, checkout, uploads). If the database is unreachable it falls back to the in-process
 *   counter and logs it — the request still fails later if it needs the database anyway.
 * - `rateLimitLocal` (sync): per-process memory. Only for cheap, low-risk endpoints (search, click tracking) where a
 *   database write per request would cost more than the abuse it prevents.
 *
 * Account-level brute-force protection additionally lives in the database (User.lockedUntil), independent of this.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const buckets = new Map<string, Bucket>();
let lastSweep = Date.now();

function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
}

/**
 * Automated test runs register and sign in many times from one IP. E2E_RELAX_RATE_LIMITS=1 raises limits 100×,
 * but only outside production — the flag is ignored when NODE_ENV=production.
 */
const relaxFactor = process.env.NODE_ENV !== "production" && process.env.E2E_RELAX_RATE_LIMITS === "1" ? 100 : 1;

function result(count: number, limit: number, resetAt: number, now: number): RateLimitResult {
  const allowed = count <= limit;
  return { allowed, remaining: Math.max(0, limit - count), retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil((resetAt - now) / 1000)) };
}

export function rateLimitLocal(key: string, baseLimit: number, windowMs: number): RateLimitResult {
  const limit = baseLimit * relaxFactor;
  const now = Date.now();
  sweep(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return result(1, limit, now + windowMs, now);
  }
  bucket.count += 1;
  return result(bucket.count, limit, bucket.resetAt, now);
}

/** Unit/integration tests keep the in-memory store so runs never depend on leftover rows. */
const useDatabase = process.env.NODE_ENV !== "test" && !process.env.VITEST;

export async function rateLimitShared(key: string, baseLimit: number, windowMs: number): Promise<RateLimitResult> {
  if (!useDatabase) return rateLimitLocal(key, baseLimit, windowMs);
  const limit = baseLimit * relaxFactor;
  try {
    // One statement: start a new window when the old one has ended, otherwise count up. Concurrent requests for the
    // same key serialise on the row lock, so the count is exact.
    const rows = await db.$queryRaw<Array<{ count: number; resetAt: Date }>>`
      INSERT INTO "RateLimitBucket" ("key", "count", "resetAt")
      VALUES (${key}, 1, now() + (${windowMs}::int * interval '1 millisecond'))
      ON CONFLICT ("key") DO UPDATE SET
        "count"   = CASE WHEN "RateLimitBucket"."resetAt" <= now() THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimitBucket"."resetAt" <= now() THEN EXCLUDED."resetAt" ELSE "RateLimitBucket"."resetAt" END
      RETURNING "count", "resetAt"`;
    const row = rows[0];
    if (!row) throw new Error("no row");
    // Housekeeping: occasionally drop windows that ended more than a day ago (indexed on resetAt).
    if (Math.random() < 0.01) {
      void db.$executeRaw`DELETE FROM "RateLimitBucket" WHERE "resetAt" < now() - interval '1 day'`.catch(() => undefined);
    }
    return result(Number(row.count), limit, row.resetAt.getTime(), Date.now());
  } catch (error) {
    console.error("[rate-limit] shared store unavailable, using in-process fallback", error instanceof Error ? error.name : "unknown");
    return rateLimitLocal(key, baseLimit, windowMs);
  }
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
  // Admin-only lookups against the official UK Trade Tariff API (be a polite client of a public service).
  tariffLookup: { limit: 30, windowMs: 60_000 },
} as const;
