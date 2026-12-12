import "server-only";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { isStaffRole } from "@/lib/permissions";
import type { SessionKind } from "@/generated/prisma/enums";
import { audit } from "@/services/audit";
import { createOtp, getOtpChallenge, invalidateOtp, requireOpenOtp, verifyOtpCode } from "@/services/otp";
import { assertOtpDeliveryAvailable, EMAIL_SEND_FAILED, sendOtpEmail } from "@/services/otp-mail";
import { sendWelcomeEmail } from "@/services/notifications";

/**
 * E-mail verification with a one-time code. Mandatory: an account gets its first session only after it has proved
 * its e-mail address (registration, and sign-in of any account that is still unverified, customer or staff).
 * The browser keeps the `otpId` in an httpOnly cookie (lib/auth/otp-cookie.ts).
 */
export function needsEmailVerification(user: { emailVerifiedAt: Date | null }): boolean {
  return !user.emailVerifiedAt;
}

const target = (area: SessionKind) => ({ purpose: "EMAIL_VERIFICATION", area }) as const;

/** Create and e-mail a verification code; returns the otpId for the browser cookie. */
export async function startEmailVerification(input: { userId: string; area: SessionKind; redirectTo: string; ip: string }): Promise<string> {
  assertOtpDeliveryAvailable();
  const user = await db.user.findUnique({ where: { id: input.userId }, select: { id: true, email: true, name: true, status: true } });
  if (!user || user.status !== "ACTIVE") throw new AppError("FORBIDDEN", "This account cannot be verified. Please contact us.");
  const otp = await createOtp({ ...target(input.area), email: user.email, userId: user.id, redirectTo: input.redirectTo, ip: input.ip });
  if (!(await sendOtpEmail({ to: user.email, name: user.name, code: otp.code, kind: "verify" }))) {
    await invalidateOtp(otp.id);
    throw new AppError("UNAVAILABLE", EMAIL_SEND_FAILED);
  }
  return otp.id;
}

export function getEmailVerificationChallenge(otpId: string | undefined, area: SessionKind) {
  return getOtpChallenge(otpId, target(area));
}

/** Send a fresh code for the same verification (earlier codes stop working). */
export async function resendEmailVerification(otpId: string | undefined, area: SessionKind, ip: string): Promise<string> {
  const row = await requireOpenOtp(otpId, target(area));
  if (!row.userId) throw new AppError("UNAUTHORIZED", "This verification has ended. Please sign in again.");
  return startEmailVerification({ userId: row.userId, area, redirectTo: row.redirectTo ?? "/account", ip });
}

/** Check the code; on success the e-mail is marked verified and the caller may create the session. */
export async function confirmEmailVerification(otpId: string | undefined, area: SessionKind, code: string, ip: string) {
  const otp = await verifyOtpCode(otpId, target(area), code, ip);
  const user = await db.user.findUniqueOrThrow({ where: { id: otp.userId }, select: { status: true, role: true, emailVerifiedAt: true } });
  if (user.status !== "ACTIVE") throw new AppError("FORBIDDEN", "This account has been disabled. Please contact us.");
  if (area === "ADMIN" && !isStaffRole(user.role)) throw new AppError("FORBIDDEN", "You do not have access to the admin area.");
  // Conditional update: exactly one confirmation marks the address verified (and triggers the welcome e-mail).
  const firstVerification = !user.emailVerifiedAt && (await db.user.updateMany({ where: { id: otp.userId, emailVerifiedAt: null }, data: { emailVerifiedAt: new Date() } })).count === 1;
  await audit(otp.userId, "auth.email.verified", "User", otp.userId, { area });
  if (firstVerification && user.role === "CUSTOMER") await sendWelcomeEmail(otp.userId);
  return { userId: otp.userId, redirectTo: otp.redirectTo ?? (area === "ADMIN" ? "/admin" : "/account") };
}
