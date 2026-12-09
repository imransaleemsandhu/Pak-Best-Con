import "server-only";
import type { z } from "zod";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { dummyVerify, hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, revokeAllSessions } from "@/lib/auth/session";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { isStaffRole } from "@/lib/permissions";
import { LIMITS, rateLimit } from "@/lib/rate-limit";
import { emailProvider } from "@/lib/email";
import { absoluteUrl } from "@/lib/utils";
import type { registerSchema } from "@/lib/validation/auth";
import { audit } from "@/services/audit";

const MAX_FAILURES = 8;
const LOCK_MINUTES = 15;
const RESET_TTL_MINUTES = 30;
const GENERIC_LOGIN_ERROR = "Incorrect e-mail or password.";

function limitOrThrow(key: string, policy: { limit: number; windowMs: number }) {
  const r = rateLimit(key, policy.limit, policy.windowMs);
  if (!r.allowed) throw new AppError("RATE_LIMITED", `Too many attempts. Please try again in ${Math.ceil(r.retryAfterSeconds / 60)} minute(s).`);
}

/**
 * Verify credentials with rate limiting and account lockout.
 * `area` decides which roles may sign in: customers on /login, staff on /admin/login.
 */
export async function authenticate(email: string, password: string, area: "CUSTOMER" | "ADMIN", ip: string) {
  limitOrThrow(`login:ip:${ip}`, LIMITS.login);
  limitOrThrow(`login:email:${email}`, LIMITS.login);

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

  await db.user.update({ where: { id: user.id }, data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() } });
  await createSession(user.id, area);
  if (area === "ADMIN") await audit(user.id, "auth.admin.login", "User", user.id, { ip });
  return { id: user.id, role: user.role, name: user.name };
}

export async function registerCustomer(input: z.output<typeof registerSchema>, ip: string) {
  limitOrThrow(`register:ip:${ip}`, LIMITS.register);
  const exists = await db.user.findUnique({ where: { email: input.email }, select: { id: true } });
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
  });
  await createSession(user.id, "CUSTOMER");
  return user;
}

/** Always behaves the same whether or not the e-mail exists (no account enumeration). */
export async function requestPasswordReset(email: string, ip: string): Promise<void> {
  limitOrThrow(`reset:ip:${ip}`, LIMITS.passwordReset);
  limitOrThrow(`reset:email:${email}`, LIMITS.passwordReset);
  const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true, status: true, role: true } });
  if (!user || user.status !== "ACTIVE") return;
  const token = generateToken();
  await db.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
  await db.passwordResetToken.create({
    data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_TTL_MINUTES * 60_000) },
  });
  const link = absoluteUrl(`/reset-password?token=${encodeURIComponent(token)}`);
  await emailProvider().send({
    to: email,
    subject: "Reset your PakBestCon password",
    text: `Hello ${user.name},\n\nUse the link below to choose a new password. It expires in ${RESET_TTL_MINUTES} minutes and can be used once.\n\n${link}\n\nIf you did not request this, you can ignore this e-mail.`,
  });
}

export async function resetPassword(token: string, password: string): Promise<void> {
  const record = await db.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new AppError("VALIDATION", "This reset link is invalid or has expired. Please request a new one.");
  }
  await db.$transaction([
    db.user.update({ where: { id: record.userId }, data: { passwordHash: await hashPassword(password), failedLoginCount: 0, lockedUntil: null } }),
    db.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);
  await revokeAllSessions(record.userId);
  await audit(record.userId, "auth.password.reset", "User", record.userId);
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
