import "server-only";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { hashPassword } from "@/lib/auth/password";
import { revokeAllSessions } from "@/lib/auth/session";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { LIMITS } from "@/lib/rate-limit";
import { audit } from "@/services/audit";
import { createOtp, invalidateOtp, limitOrThrow, maskEmail, OTP_POLICY, verifyOtpCode } from "@/services/otp";
import { assertOtpDeliveryAvailable, checkOtpDelivery, EMAIL_SEND_FAILED, sendOtpEmail } from "@/services/otp-mail";

/**
 * Forgot password with an e-mailed one-time code (used by POST /api/auth/generate-otp, /verify-otp, /reset-password):
 *
 *   1. generate: e-mail → bcrypt-hashed 6-digit code (10 min) e-mailed through Nodemailer → `otpId` returned.
 *   2. verify:   otpId + code → record marked verified → single-use reset authorization (`resetToken`, 10 min;
 *               only its SHA-256 is stored) returned. A frontend flag can never stand in for this.
 *   3. reset:    email + otpId + resetToken + new password → password changed (Argon2), authorization consumed,
 *               every other open reset code for the address invalidated, every session signed out.
 *
 * No account enumeration: for an unknown or disabled address a decoy record is created (same limits, same response,
 * same error messages; no code can match) and nothing is sent. To keep failures alike too, a decoy checks the SMTP
 * connection (connect + authenticate) where a real request sends, so an SMTP outage fails both the same way.
 */
const TARGET = { purpose: "PASSWORD_RESET", area: "CUSTOMER" } as const;
export const RESET_AUTH_MINUTES = 10;
const INVALID_AUTH = "This password reset is no longer valid. Please request a new code.";

export interface GeneratedOtp {
  otpId: string;
  maskedEmail: string;
  expiresInMinutes: number;
  resendAfterSeconds: number;
}

/** Step 1. Same response whether or not the address has an account. Throws when the e-mail could not be sent. */
export async function generatePasswordResetOtp(email: string, ip: string): Promise<GeneratedOtp> {
  assertOtpDeliveryAvailable();
  await limitOrThrow(`reset:ip:${ip}`, LIMITS.passwordReset);
  await limitOrThrow(`reset:email:${email}`, LIMITS.passwordReset);
  const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true, status: true } });
  const account = user && user.status === "ACTIVE" ? user : null;
  const otp = await createOtp({ ...TARGET, email, userId: account?.id ?? null, ip });

  const ok = account ? await sendOtpEmail({ to: email, name: account.name, code: otp.code, kind: "reset" }) : await checkOtpDelivery();
  if (!ok) {
    await invalidateOtp(otp.id);
    throw new AppError("UNAVAILABLE", EMAIL_SEND_FAILED);
  }
  return {
    otpId: otp.id,
    maskedEmail: maskEmail(email),
    expiresInMinutes: OTP_POLICY.ttlMinutes.PASSWORD_RESET,
    resendAfterSeconds: OTP_POLICY.resendCooldownSeconds,
  };
}

/** Step 2. Check the code (bcrypt). Returns the single-use reset authorization. */
export async function verifyPasswordResetOtp(otpId: string, code: string, ip: string): Promise<{ resetToken: string; expiresInMinutes: number }> {
  const otp = await verifyOtpCode(otpId, TARGET, code, ip);
  const user = await db.user.findUnique({ where: { id: otp.userId }, select: { status: true } });
  if (!user || user.status !== "ACTIVE") throw new AppError("FORBIDDEN", "This account has been disabled. Please contact us.");
  const resetToken = generateToken();
  await db.otp.update({
    where: { id: otp.id },
    data: { resetTokenHash: hashToken(resetToken), resetExpiresAt: new Date(Date.now() + RESET_AUTH_MINUTES * 60_000) },
  });
  return { resetToken, expiresInMinutes: RESET_AUTH_MINUTES };
}

function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Step 3. Set the new password. The authorization must be verified, unexpired, unused and for this e-mail. */
export async function resetPasswordWithOtp(input: { email: string; otpId: string; resetToken: string; password: string; ip: string }): Promise<void> {
  await limitOrThrow(`reset:submit:ip:${input.ip}`, LIMITS.otpVerify);
  const now = new Date();
  const row = await db.otp.findUnique({ where: { id: input.otpId }, include: { user: { select: { id: true, status: true, emailVerifiedAt: true } } } });
  // One generic message for every mismatch: it must not reveal which part was wrong (or whose record it is).
  if (
    !row ||
    row.purpose !== "PASSWORD_RESET" ||
    !row.verifiedAt ||
    row.consumedAt ||
    row.invalidatedAt ||
    !row.resetTokenHash ||
    !row.resetExpiresAt ||
    row.resetExpiresAt < now ||
    !row.user ||
    row.user.status !== "ACTIVE" ||
    row.email !== input.email ||
    !sameHash(hashToken(input.resetToken), row.resetTokenHash)
  ) {
    throw new AppError("UNAUTHORIZED", INVALID_AUTH);
  }
  // Consume atomically: the authorization works once, even under parallel requests.
  const claimed = await db.otp.updateMany({ where: { id: row.id, consumedAt: null, invalidatedAt: null, resetExpiresAt: { gt: now } }, data: { consumedAt: now } });
  if (!claimed.count) throw new AppError("UNAUTHORIZED", INVALID_AUTH);

  const passwordHash = await hashPassword(input.password);
  await db.$transaction([
    db.user.update({
      where: { id: row.user.id },
      // The code proved mailbox ownership, so the address counts as verified.
      data: { passwordHash, failedLoginCount: 0, lockedUntil: null, emailVerifiedAt: row.user.emailVerifiedAt ?? now },
    }),
    // Every other outstanding reset for this address stops working (open codes and unused authorizations).
    db.otp.updateMany({ where: { email: row.email, purpose: "PASSWORD_RESET", id: { not: row.id }, consumedAt: null, invalidatedAt: null }, data: { invalidatedAt: now } }),
    // Legacy reset-link tokens (pre-OTP) for this user.
    db.passwordResetToken.deleteMany({ where: { userId: row.user.id, usedAt: null } }),
  ]);
  await revokeAllSessions(row.user.id);
  await audit(row.user.id, "auth.password.reset", "User", row.user.id, { via: "email-otp" });
}
