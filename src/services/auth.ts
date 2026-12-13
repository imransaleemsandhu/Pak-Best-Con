import "server-only";
import type { z } from "zod";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { dummyVerify, hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { isStaffRole } from "@/lib/permissions";
import { LIMITS, rateLimitShared } from "@/lib/rate-limit";
import type { registerSchema } from "@/lib/validation/auth";
import { audit } from "@/services/audit";
import { needsEmailVerification } from "@/services/email-verification";
import { assertOtpDeliveryAvailable } from "@/services/otp-mail";

const MAX_FAILURES = 8;
const LOCK_MINUTES = 15;
const GENERIC_LOGIN_ERROR = "Incorrect e-mail or password.";

async function limitOrThrow(key: string, policy: { limit: number; windowMs: number }) {
  const r = await rateLimitShared(key, policy.limit, policy.windowMs);
  if (!r.allowed) throw new AppError("RATE_LIMITED", `Too many attempts. Please try again in ${Math.ceil(r.retryAfterSeconds / 60)} minute(s).`);
}

/**
 * Verify credentials with rate limiting and account lockout.
 * `area` decides which roles may sign in: customers on /login, staff on /admin/login.
 * When the account's e-mail is not verified yet no session is created:
 * the caller starts an e-mail OTP and the session is created by `completeVerifiedSignIn`.
 */
export async function authenticate(email: string, password: string, area: "CUSTOMER" | "ADMIN", ip: string) {
  await limitOrThrow(`login:ip:${ip}`, LIMITS.login);
  await limitOrThrow(`login:email:${email}`, LIMITS.login);

  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    await dummyVerify(password);
    throw new AppError("UNAUTHORIZED", GENERIC_LOGIN_ERROR);
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new AppError("RATE_LIMITED", "This account is temporarily locked after several failed attempts. Please try again later or reset your password.");
  }
  const ok = await verifyPassword(user.passwordHash, password);
  if (!ok) {
    const failures = user.failedLoginCount + 1;
    await db.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: failures >= MAX_FAILURES ? 0 : failures,
        lockedUntil: failures >= MAX_FAILURES ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
      },
    });
    if (area === "ADMIN") await audit(user.id, "auth.admin.failed", "User", user.id, { ip });
    throw new AppError("UNAUTHORIZED", GENERIC_LOGIN_ERROR);
  }
  if (user.status !== "ACTIVE") throw new AppError("FORBIDDEN", "This account has been disabled. Please contact us.");
  if (area === "ADMIN" && !isStaffRole(user.role)) {
    // Same message as a wrong password: do not reveal that the account exists.
    throw new AppError("UNAUTHORIZED", GENERIC_LOGIN_ERROR);
  }

  if (needsEmailVerification(user)) {
    await db.user.update({ where: { id: user.id }, data: { failedLoginCount: 0, lockedUntil: null } });
    return { id: user.id, role: user.role, name: user.name, pendingVerification: true };
  }
  await db.user.update({ where: { id: user.id }, data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() } });
  await createSession(user.id, area);
  if (area === "ADMIN") await audit(user.id, "auth.admin.login", "User", user.id, { ip });
  return { id: user.id, role: user.role, name: user.name, pendingVerification: false };
}

/** Second step after a successful e-mail OTP (see services/otp.ts): create the session the user asked for. */
export async function completeVerifiedSignIn(userId: string, area: "CUSTOMER" | "ADMIN", ip: string): Promise<void> {
  await db.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });
  await createSession(userId, area);
  if (area === "ADMIN") await audit(userId, "auth.admin.login", "User", userId, { ip, via: "email-otp" });
}

/**
 * Create a customer account in the unverified state. No session is created here: the caller starts e-mail
 * verification and the session follows a correct code (services/email-verification.ts).
 */
export async function registerCustomer(input: z.output<typeof registerSchema>, ip: string): Promise<{ id: string }> {
  await limitOrThrow(`register:ip:${ip}`, LIMITS.register);
  assertOtpDeliveryAvailable();
  const exists = await db.user.findUnique({ where: { email: input.email }, select: { id: true, emailVerifiedAt: true } });
  if (exists && !exists.emailVerifiedAt) {
    // No duplicate account: the pending one is finished by signing in (which sends a new code).
    throw new AppError("CONFLICT", "This e-mail is already registered but not verified yet. Sign in with your password to receive a new code.", {
      email: ["Already registered — sign in to verify it."],
    });
  }
  if (exists) {
    throw new AppError("CONFLICT", "An account with this e-mail already exists. Please sign in or reset your password.", {
      email: ["An account with this e-mail already exists."],
    });
  }
  const user = await db.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash: await hashPassword(input.password),
      role: "CUSTOMER", // role is never taken from input
      profile: { create: { phone: input.phone ?? null } },
    },
    select: { id: true },
  });
  return { id: user.id };
}

/** Remove a just-created account whose verification e-mail could not be sent, so the visitor can simply retry. */
export async function discardUnverifiedRegistration(userId: string): Promise<void> {
  await db.user.deleteMany({ where: { id: userId, emailVerifiedAt: null, role: "CUSTOMER", orders: { none: {} } } });
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string, keepSessionId: string): Promise<void> {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await verifyPassword(user.passwordHash, currentPassword))) {
    throw new AppError("VALIDATION", "Your current password is incorrect.", { currentPassword: ["Your current password is incorrect."] });
  }
  await db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(newPassword) } });
  // Sign out every other device.
  await db.session.deleteMany({ where: { userId, id: { not: keepSessionId } } });
  await audit(userId, "auth.password.change", "User", userId);
}
