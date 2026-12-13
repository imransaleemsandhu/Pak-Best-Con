import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { LIMITS, rateLimitShared } from "@/lib/rate-limit";
import type { OtpPurpose, SessionKind } from "@/generated/prisma/enums";

/**
 * Reusable one-time-code core on the `Otp` table (generation, bcrypt hashing, verification, cleanup).
 * It never sends e-mail: the flows that use it (services/email-verification.ts, services/password-reset.ts) deliver
 * the code through services/otp-mail.ts.
 *
 * - 6 digits from `crypto.randomInt` (CSPRNG). Only a bcrypt hash is stored; checked with `bcrypt.compare`.
 * - Expiry per purpose: e-mail verification 5 minutes, password reset 10 minutes. Single use (`verifiedAt`).
 * - A code is found by its record id (`otpId`, random UUID) and must match the expected purpose and area,
 *   so a code issued for one purpose can never be used for another.
 * - 5 wrong guesses lock the code; a new code invalidates earlier open codes for the same address and purpose;
 *   60 s resend cooldown and at most 5 codes per address and purpose per 10 minutes (in the database, so it holds
 *   across server instances), plus per-IP limits.
 * - Records are deleted 10 minutes after creation unless they hold a live, unused reset authorization.
 * - Codes and hashes are never returned to the client or written to logs.
 */
export const OTP_POLICY = {
  digits: 6,
  ttlMinutes: { EMAIL_VERIFICATION: 5, PASSWORD_RESET: 10 } satisfies Record<OtpPurpose, number>,
  maxAttempts: 5,
  resendCooldownSeconds: 60,
  /** Codes per address and purpose inside the retention window. */
  maxPerWindow: 5,
  /** Records live this long (≥ the longest code lifetime). */
  retentionMinutes: 10,
  bcryptRounds: 10,
} as const;

const START_OVER: Record<OtpPurpose, string> = {
  EMAIL_VERIFICATION: "Please sign in again.",
  PASSWORD_RESET: "Please request a new code.",
};
const ENDED: Record<OtpPurpose, string> = {
  EMAIL_VERIFICATION: "This verification has ended.",
  PASSWORD_RESET: "This reset request has ended or the code ID is not valid.",
};

export interface OtpTarget {
  purpose: OtpPurpose;
  area: SessionKind;
}

export interface VerifiedOtp {
  id: string;
  userId: string;
  email: string;
  area: SessionKind;
  redirectTo: string | null;
}

export async function limitOrThrow(key: string, policy: { limit: number; windowMs: number }) {
  const r = await rateLimitShared(key, policy.limit, policy.windowMs);
  if (!r.allowed) throw new AppError("RATE_LIMITED", `Too many attempts. Please try again in ${Math.ceil(r.retryAfterSeconds / 60)} minute(s).`);
}

export function maskEmail(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  const visible = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  // A fixed number of dots: the mask does not reveal the length of the address.
  return `${visible}••••••@${domain}`;
}

/**
 * Delete records older than the retention window, except verified password resets whose authorization is still
 * live and unused (they are needed to finish the reset). Runs before every new code; returns the number removed.
 */
export async function purgeStaleOtps(now = new Date()): Promise<number> {
  const { count } = await db.otp.deleteMany({
    where: {
      createdAt: { lt: new Date(now.getTime() - OTP_POLICY.retentionMinutes * 60_000) },
      NOT: { verifiedAt: { not: null }, consumedAt: null, invalidatedAt: null, resetExpiresAt: { gt: now } },
    },
  });
  return count;
}

/**
 * Create a new code for `email` + purpose, cancelling earlier open ones. Returns the record id and the plain code
 * (for delivery only — never return the code to a client). `userId: null` creates a decoy whose hash belongs to a
 * random secret, so no code can match; it obeys exactly the same limits.
 */
export async function createOtp(input: OtpTarget & { email: string; userId: string | null; redirectTo?: string; ip: string }) {
  await limitOrThrow(`otp:send:ip:${input.ip}`, LIMITS.otpSend);
  await purgeStaleOtps();
  const now = Date.now();
  const recent = await db.otp.findMany({
    where: { email: input.email, purpose: input.purpose, createdAt: { gte: new Date(now - OTP_POLICY.retentionMinutes * 60_000) } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  const waitSeconds = recent[0] ? Math.ceil((recent[0].createdAt.getTime() + OTP_POLICY.resendCooldownSeconds * 1000 - now) / 1000) : 0;
  if (waitSeconds > 0) throw new AppError("RATE_LIMITED", `Please wait ${waitSeconds} seconds before requesting another code.`);
  if (recent.length >= OTP_POLICY.maxPerWindow) {
    throw new AppError("RATE_LIMITED", `Too many codes were requested for this e-mail address. Please try again in ${OTP_POLICY.retentionMinutes} minutes.`);
  }

  const code = String(randomInt(0, 10 ** OTP_POLICY.digits)).padStart(OTP_POLICY.digits, "0");
  const otpHash = await bcrypt.hash(input.userId ? code : randomBytes(24).toString("base64url"), OTP_POLICY.bcryptRounds);
  const record = await db.$transaction(async (tx) => {
    await tx.otp.updateMany({
      where: { email: input.email, purpose: input.purpose, verifiedAt: null, invalidatedAt: null },
      data: { invalidatedAt: new Date() },
    });
    return tx.otp.create({
      data: {
        email: input.email,
        userId: input.userId,
        purpose: input.purpose,
        area: input.area,
        otpHash,
        redirectTo: input.redirectTo ?? null,
        expiresAt: new Date(now + OTP_POLICY.ttlMinutes[input.purpose] * 60_000),
        ipAddress: input.ip,
      },
      select: { id: true, expiresAt: true },
    });
  });
  return { id: record.id, code, expiresAt: record.expiresAt };
}

/** Cancel one code (e.g. when its e-mail could not be sent). */
export async function invalidateOtp(id: string): Promise<void> {
  await db.otp.updateMany({ where: { id, verifiedAt: null }, data: { invalidatedAt: new Date() } });
}

async function findOpenOtp(otpId: string | undefined, target: OtpTarget) {
  if (!otpId) return null;
  const row = await db.otp.findUnique({ where: { id: otpId } });
  if (!row || row.purpose !== target.purpose || row.area !== target.area || row.verifiedAt) return null;
  return row;
}

/** Details for a code-entry screen (never the code). Null when the record is unknown or finished. */
export async function getOtpChallenge(otpId: string | undefined, target: OtpTarget) {
  const row = await findOpenOtp(otpId, target);
  if (!row) return null;
  return {
    maskedEmail: maskEmail(row.email),
    expiresAt: row.expiresAt,
    resendAvailableAt: new Date(row.createdAt.getTime() + OTP_POLICY.resendCooldownSeconds * 1000),
  };
}

/** The open record to send a new code for, or an error when there is none. */
export async function requireOpenOtp(otpId: string | undefined, target: OtpTarget) {
  const row = await findOpenOtp(otpId, target);
  if (!row) throw new AppError("UNAUTHORIZED", `${ENDED[target.purpose]} ${START_OVER[target.purpose]}`);
  return row;
}

/** Check a code for one purpose. On success the record is marked verified (single use). */
export async function verifyOtpCode(otpId: string | undefined, target: OtpTarget, code: string, ip: string): Promise<VerifiedOtp> {
  await limitOrThrow(`otp:verify:ip:${ip}`, LIMITS.otpVerify);
  const used = `This code has already been used. ${START_OVER[target.purpose]}`;
  const row = otpId ? await db.otp.findUnique({ where: { id: otpId } }) : null;
  if (!row || row.purpose !== target.purpose || row.area !== target.area) {
    throw new AppError("UNAUTHORIZED", `${ENDED[target.purpose]} ${START_OVER[target.purpose]}`);
  }
  if (row.verifiedAt) throw new AppError("VALIDATION", used);
  if (row.invalidatedAt) throw new AppError("VALIDATION", "This code is no longer valid. Request a new code.", { otp: ["Request a new code."] });
  if (row.expiresAt < new Date()) throw new AppError("VALIDATION", "This code has expired. Request a new code.", { otp: ["This code has expired."] });

  // Count the attempt atomically before comparing, so parallel guesses cannot exceed the limit.
  const counted = await db.otp.updateMany({
    where: { id: row.id, verifiedAt: null, invalidatedAt: null, attempts: { lt: OTP_POLICY.maxAttempts } },
    data: { attempts: { increment: 1 } },
  });
  if (!counted.count) throw new AppError("VALIDATION", "This code is no longer valid. Request a new code.", { otp: ["Request a new code."] });

  // Decoy rows (no user) hash a random secret, so the comparison always fails — in the same time.
  const matches = await bcrypt.compare(code, row.otpHash);
  if (!matches || !row.userId) {
    const left = OTP_POLICY.maxAttempts - (row.attempts + 1);
    if (left <= 0) {
      await invalidateOtp(row.id);
      throw new AppError("RATE_LIMITED", "Too many incorrect codes. Request a new code.", { otp: ["Too many incorrect codes."] });
    }
    throw new AppError("VALIDATION", `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.`, { otp: ["Incorrect code."] });
  }

  const verified = await db.otp.updateMany({ where: { id: row.id, verifiedAt: null, invalidatedAt: null }, data: { verifiedAt: new Date() } });
  if (!verified.count) throw new AppError("VALIDATION", used);
  return { id: row.id, userId: row.userId, email: row.email, area: row.area, redirectTo: row.redirectTo };
}
