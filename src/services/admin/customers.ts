import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { audit } from "@/services/audit";
import { revokeAllSessions } from "@/lib/auth/session";

export async function listCustomers(f: { q?: string; page?: number }) {
  const where: Prisma.UserWhereInput = { role: "CUSTOMER" };
  if (f.q?.trim()) {
    const c = { contains: f.q.trim(), mode: "insensitive" as const };
    where.OR = [{ name: c }, { email: c }, { profile: { phone: c } }];
  }
  const pageSize = 25;
  const total = await db.user.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(f.page ?? 1, 1), pageCount);
  const items = await db.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    select: { id: true, name: true, email: true, status: true, createdAt: true, lastLoginAt: true, profile: { select: { phone: true } }, _count: { select: { orders: true } } },
  });
  return { items, total, page, pageCount };
}

export async function getCustomer(id: string) {
  const user = await db.user.findFirst({
    where: { id, role: "CUSTOMER" },
    select: {
      id: true, name: true, email: true, status: true, createdAt: true, lastLoginAt: true,
      profile: true,
      addresses: { orderBy: { isDefault: "desc" } },
      orders: { orderBy: { createdAt: "desc" }, take: 50, select: { id: true, orderNumber: true, status: true, totalMinor: true, createdAt: true } },
      enquiries: { orderBy: { createdAt: "desc" }, take: 20, select: { id: true, type: true, status: true, subject: true, createdAt: true } },
    },
  });
  return user;
}

/** Disable/enable a customer account. Staff accounts cannot be changed here (no privilege changes via this path). */
export async function setCustomerStatus(id: string, status: "ACTIVE" | "DISABLED", actorId: string): Promise<void> {
  const { count } = await db.user.updateMany({ where: { id, role: "CUSTOMER" }, data: { status } });
  if (!count) throw new AppError("NOT_FOUND", "Customer not found.");
  if (status === "DISABLED") await revokeAllSessions(id);
  await audit(actorId, `customer.${status === "DISABLED" ? "disable" : "enable"}`, "User", id);
}
