import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { audit } from "@/services/audit";
import { refreshProductAggregates } from "@/services/catalog/aggregates";

export async function listInventory(f: { q?: string; filter?: "low" | "out" | "all"; page?: number }) {
  const where: Prisma.ProductVariantWhereInput = { isActive: true, trackInventory: true, product: { status: { not: "ARCHIVED" } } };
  if (f.q?.trim()) {
    const c = { contains: f.q.trim(), mode: "insensitive" as const };
    where.OR = [{ sku: c }, { label: c }, { product: { name: c } }];
  }
  if (f.filter === "out") where.stockQuantity = { lte: 0 };
  // "Low" compares each row with its own threshold → filter in SQL via raw ids.
  if (f.filter === "low") {
    const rows = await db.$queryRaw<{ id: string }[]>`SELECT id FROM "ProductVariant" WHERE "isActive" AND "trackInventory" AND "stockQuantity" > 0 AND "stockQuantity" <= "lowStockThreshold"`;
    where.id = { in: rows.map((r) => r.id) };
  }
  const pageSize = 25;
  const total = await db.productVariant.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(f.page ?? 1, 1), pageCount);
  const items = await db.productVariant.findMany({
    where,
    orderBy: [{ stockQuantity: "asc" }, { sku: "asc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: { product: { select: { id: true, name: true, slug: true } } },
  });
  return { items, total, page, pageCount };
}

/**
 * Adjust stock atomically and record the movement. "set" computes the delta from the current value inside
 * the transaction (row lock via UPDATE), so concurrent orders are never overwritten.
 */
export async function adjustStock(params: { variantId: string; mode: "delta" | "set"; amount: number; reason: "ADJUSTMENT" | "RETURN"; note: string | null; actorId: string }): Promise<number> {
  const { variantId, mode, amount, reason, note, actorId } = params;
  return db.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ stockQuantity: number; productId: string; trackInventory: boolean }[]>`
      SELECT "stockQuantity", "productId", "trackInventory" FROM "ProductVariant" WHERE id = ${variantId} FOR UPDATE`;
    const v = locked[0];
    if (!v) throw new AppError("NOT_FOUND", "Variant not found.");
    if (!v.trackInventory) throw new AppError("CONFLICT", "Stock is not tracked for this variant.");
    const delta = mode === "set" ? amount - v.stockQuantity : amount;
    const balance = v.stockQuantity + delta;
    if (mode === "set" && amount < 0) throw new AppError("VALIDATION", "Stock cannot be negative.");
    if (balance < 0) throw new AppError("VALIDATION", `Stock cannot go below zero (currently ${v.stockQuantity}).`);
    if (delta === 0) return balance;
    await tx.productVariant.update({ where: { id: variantId }, data: { stockQuantity: balance } });
    await tx.inventoryMovement.create({ data: { variantId, delta, balance, reason, note, actorId } });
    await refreshProductAggregates(v.productId, tx);
    await audit(actorId, "inventory.adjust", "ProductVariant", variantId, { delta, balance, reason, note }, tx);
    return balance;
  });
}

export function listMovements(variantId?: string, take = 50) {
  return db.inventoryMovement.findMany({
    where: variantId ? { variantId } : undefined,
    orderBy: { createdAt: "desc" },
    take,
    include: { variant: { select: { sku: true, label: true, product: { select: { name: true } } } }, actor: { select: { name: true } } },
  });
}
