import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { Role, UserStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { adminAllowedEmails } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { audit } from "@/services/audit";

/**
 * Back-office user management (all accounts: customers, staff, administrators).
 * Only safe fields are ever selected — never password hashes, sessions tokens, reset tokens or OTP hashes.
 *
 * Rules (enforced here, not in the UI):
 * - nobody can change their own role or status (no self-escalation, no self-lockout);
 * - the primary administrator (first ADMIN_ALLOWED_EMAILS address) cannot be demoted or disabled;
 * - the last active administrator cannot be demoted or disabled;
 * - every change signs the user out everywhere (sessions are re-created with the new role) and is audited.
 */

const LIST_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  emailVerifiedAt: true,
  createdAt: true,
  lastLoginAt: true,
  _count: { select: { orders: true } },
} satisfies Prisma.UserSelect;

export interface UserFilters {
  q?: string;
  role?: Role;
  status?: UserStatus;
  verified?: "yes" | "no";
  page?: number;
}

export async function listUsers(f: UserFilters) {
  const where: Prisma.UserWhereInput = {};
  if (f.role) where.role = f.role;
  if (f.status) where.status = f.status;
  if (f.verified) where.emailVerifiedAt = f.verified === "yes" ? { not: null } : null;
  if (f.q?.trim()) {
    const c = { contains: f.q.trim(), mode: "insensitive" as const };
    where.OR = [{ name: c }, { email: c }];
  }
  const pageSize = 25;
  const total = await db.user.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(f.page ?? 1, 1), pageCount);
  const items = await db.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, select: LIST_SELECT });
  return { items, total, page, pageCount };
}

export function isPrimaryAdminEmail(email: string): boolean {
  return adminAllowedEmails()[0] === email.toLowerCase();
}

export async function getUserDetail(id: string) {
  const user = await db.user.findUnique({
    where: { id },
    select: {
      ...LIST_SELECT,
      updatedAt: true,
      lockedUntil: true,
      profile: { select: { phone: true, whatsapp: true } },
      _count: { select: { orders: true, enquiries: true, addresses: true, favourites: true } },
    },
  });
  if (!user) return null;
  const now = new Date();
  const [activeSessions, recentActivity] = await Promise.all([
    db.session.count({ where: { userId: id, expiresAt: { gt: now } } }),
    db.auditLog.findMany({
      where: { OR: [{ entity: "User", entityId: id }, { actorId: id }] },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: { id: true, action: true, createdAt: true, actor: { select: { name: true } } },
    }),
  ]);
  return { ...user, activeSessions, recentActivity, isPrimaryAdmin: isPrimaryAdminEmail(user.email) };
}

async function loadTarget(id: string, actorId: string) {
  if (id === actorId) throw new AppError("FORBIDDEN", "You cannot change your own role or status. Ask another administrator.");
  const target = await db.user.findUnique({ where: { id }, select: { id: true, email: true, role: true, status: true } });
  if (!target) throw new AppError("NOT_FOUND", "User not found.");
  if (isPrimaryAdminEmail(target.email)) throw new AppError("FORBIDDEN", "The primary administrator account is protected and cannot be changed here.");
  return target;
}

/** Refuse a change that would leave no active administrator. */
async function assertAnotherActiveAdmin(tx: Prisma.TransactionClient, excludingId: string) {
  const others = await tx.user.count({ where: { role: "ADMIN", status: "ACTIVE", id: { not: excludingId } } });
  if (!others) throw new AppError("CONFLICT", "At least one active administrator must remain.");
}

export async function setUserRole(id: string, role: Role, actorId: string): Promise<void> {
  const target = await loadTarget(id, actorId);
  if (target.role === role) return;
  await db.$transaction(async (tx) => {
    if (target.role === "ADMIN") await assertAnotherActiveAdmin(tx, target.id);
    await tx.user.update({ where: { id: target.id }, data: { role } });
    // Signed out everywhere: the next session carries the new role and the right area (shop or admin).
    await tx.session.deleteMany({ where: { userId: target.id } });
    await audit(actorId, "user.role.change", "User", target.id, { from: target.role, to: role }, tx);
  });
}

export async function setUserStatus(id: string, status: UserStatus, actorId: string): Promise<void> {
  const target = await loadTarget(id, actorId);
  if (target.status === status) return;
  await db.$transaction(async (tx) => {
    if (status === "DISABLED" && target.role === "ADMIN") await assertAnotherActiveAdmin(tx, target.id);
    await tx.user.update({ where: { id: target.id }, data: { status } });
    if (status === "DISABLED") await tx.session.deleteMany({ where: { userId: target.id } });
    await audit(actorId, status === "DISABLED" ? "user.disable" : "user.enable", "User", target.id, { role: target.role }, tx);
  });
}
