import "server-only";
import { timingSafeEqual } from "node:crypto";
import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { hashToken } from "@/lib/auth/tokens";
import { refreshProductAggregates } from "@/services/catalog/aggregates";
import { audit } from "@/services/audit";
import { canTransition, ORDER_STATUS_LABEL, restocksOn } from "./status";

const detailInclude = {
  items: true,
  statusHistory: { orderBy: { createdAt: "asc" }, include: { actor: { select: { name: true, role: true } } } },
  payments: { orderBy: { createdAt: "asc" } },
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.OrderInclude;

export type OrderDetail = Prisma.OrderGetPayload<{ include: typeof detailInclude }>;

// ───────────── Customer side (always scoped to the owner) ─────────────

export function listCustomerOrders(userId: string) {
  return db.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { id: true, orderNumber: true, status: true, totalMinor: true, hasUnpricedItems: true, createdAt: true, _count: { select: { items: true } } },
  });
}

export function getCustomerOrder(userId: string, orderNumber: string): Promise<OrderDetail | null> {
  return db.order.findFirst({ where: { orderNumber, userId }, include: detailInclude });
}

/** Guest / confirmation access: requires the order number AND the secret access token from the confirmation link. */
export async function getOrderWithToken(orderNumber: string, token: string): Promise<OrderDetail | null> {
  if (!token || token.length > 200) return null;
  const order = await db.order.findUnique({ where: { orderNumber }, include: detailInclude });
  if (!order) return null;
  const a = Buffer.from(order.accessTokenHash, "hex");
  const b = Buffer.from(hashToken(token), "hex");
  return a.length === b.length && timingSafeEqual(a, b) ? order : null;
}

// ───────────── Admin side ─────────────

export interface AdminOrderFilters {
  q?: string;
  status?: OrderStatus;
  from?: Date;
  to?: Date;
  page?: number;
  pageSize?: number;
}

export function adminOrderWhere(f: AdminOrderFilters): Prisma.OrderWhereInput {
  const where: Prisma.OrderWhereInput = {};
  if (f.status) where.status = f.status;
  if (f.from || f.to) where.createdAt = { ...(f.from ? { gte: f.from } : {}), ...(f.to ? { lte: f.to } : {}) };
  const q = f.q?.trim();
  if (q) {
    const c = { contains: q, mode: "insensitive" as const };
    where.OR = [{ orderNumber: c }, { customerName: c }, { email: c }, { phone: c }, { items: { some: { sku: c } } }];
  }
  return where;
}

export async function listAdminOrders(f: AdminOrderFilters) {
  const pageSize = f.pageSize ?? 20;
  const where = adminOrderWhere(f);
  const total = await db.order.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(f.page ?? 1, 1), pageCount);
  const orders = await db.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    select: {
      id: true, orderNumber: true, status: true, customerName: true, email: true, phone: true, city: true,
      totalMinor: true, hasUnpricedItems: true, paymentMethod: true, createdAt: true,
      payments: { select: { status: true } }, _count: { select: { items: true } },
    },
  });
  return { orders, total, page, pageCount };
}

export function getAdminOrder(id: string): Promise<OrderDetail | null> {
  return db.order.findUnique({ where: { id }, include: detailInclude });
}

/** Restocking runs one query per item; on a remote database (Neon) that can exceed Prisma's 5 s default. */
const TX_LONG = { maxWait: 10_000, timeout: 20_000 };

/** Returns the id of the new status-history row (used as the idempotency key of the customer notification). */
export async function updateOrderStatus(orderId: string, to: OrderStatus, actorId: string, note?: string): Promise<{ historyId: string }> {
  const touched = new Set<string>();
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true, payments: true } });
    if (!order) throw new AppError("NOT_FOUND", "Order not found.");
    if (!canTransition(order.status, to)) {
      throw new AppError("CONFLICT", `An order cannot move from ${ORDER_STATUS_LABEL[order.status]} to ${ORDER_STATUS_LABEL[to]}.`);
    }
    if (to === "REFUNDED" && !order.payments.some((p) => p.status === "PAID")) {
      throw new AppError("CONFLICT", "Only orders with a recorded payment can be refunded.");
    }
    // Optimistic concurrency: only update if the status has not changed since we read it.
    const res = await tx.order.updateMany({ where: { id: orderId, status: order.status }, data: { status: to } });
    if (res.count !== 1) throw new AppError("CONFLICT", "This order was updated by someone else. Please refresh.");

    if (restocksOn(order.status, to)) {
      for (const item of order.items) {
        if (!item.variantId) continue;
        const v = await tx.productVariant.findUnique({ where: { id: item.variantId }, select: { trackInventory: true, productId: true } });
        if (!v?.trackInventory) continue;
        const updated = await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQuantity: { increment: item.quantity } },
          select: { stockQuantity: true },
        });
        await tx.inventoryMovement.create({
          data: { variantId: item.variantId, delta: item.quantity, balance: updated.stockQuantity, reason: "CANCEL_RESTOCK", reference: order.orderNumber, actorId },
        });
        touched.add(v.productId);
      }
      await tx.payment.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "FAILED" } });
    }
    if (to === "REFUNDED") await tx.payment.updateMany({ where: { orderId, status: "PAID" }, data: { status: "REFUNDED" } });
    if (to === "DELIVERED" && order.paymentMethod === "COD") {
      // Cash on delivery is collected on delivery.
      await tx.payment.updateMany({ where: { orderId, status: "PENDING", method: "COD" }, data: { status: "PAID", paidAt: new Date() } });
    }
    const history = await tx.orderStatusHistory.create({ data: { orderId, fromStatus: order.status, toStatus: to, note: note || null, actorId } });
    for (const p of touched) await refreshProductAggregates(p, tx);
    await audit(actorId, "order.status", "Order", orderId, { from: order.status, to, note: note ?? null }, tx);
    return { historyId: history.id };
  }, TX_LONG);
}

export async function recordPayment(orderId: string, actorId: string, reference?: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { payments: true } });
    if (!order) throw new AppError("NOT_FOUND", "Order not found.");
    if (order.status === "CANCELLED" || order.status === "REFUNDED") throw new AppError("CONFLICT", "Cannot record a payment on a cancelled or refunded order.");
    const pending = order.payments.find((p) => p.status === "PENDING");
    if (!pending) throw new AppError("CONFLICT", "There is no pending payment on this order.");
    await tx.payment.update({ where: { id: pending.id }, data: { status: "PAID", paidAt: new Date(), reference: reference || null, amountMinor: order.totalMinor } });
    await audit(actorId, "order.payment.recorded", "Order", orderId, { paymentId: pending.id, amountMinor: order.totalMinor, reference: reference ?? null }, tx);
  });
}

export async function updateOrderMeta(
  orderId: string,
  actorId: string,
  meta: { trackingCarrier?: string | null; trackingNumber?: string | null; internalNotes?: string | null },
): Promise<void> {
  await db.order.update({ where: { id: orderId }, data: meta });
  await audit(actorId, "order.meta", "Order", orderId, meta);
}

/** Admin adjusts the total of a quotation order once a price is agreed. */
export async function setQuotedTotal(orderId: string, actorId: string, totalMinor: number): Promise<void> {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) throw new AppError("NOT_FOUND", "Order not found.");
    if (!order.hasUnpricedItems) throw new AppError("CONFLICT", "Only quotation orders can be re-priced.");
    if (order.status !== "PENDING" && order.status !== "CONFIRMED") throw new AppError("CONFLICT", "Quotes can only be set before processing.");
    await tx.order.update({ where: { id: orderId }, data: { totalMinor } });
    await tx.payment.updateMany({ where: { orderId, status: "PENDING" }, data: { amountMinor: totalMinor } });
    await audit(actorId, "order.quote", "Order", orderId, { from: order.totalMinor, to: totalMinor }, tx);
  });
}

function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  // Neutralise spreadsheet formula injection.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function exportOrdersCsv(f: AdminOrderFilters): Promise<string> {
  const orders = await db.order.findMany({
    where: adminOrderWhere(f),
    orderBy: { createdAt: "desc" },
    take: 5000,
    include: { items: true, payments: true },
  });
  const header = ["Order number", "Created (UTC)", "Status", "Customer", "Email", "Phone", "City", "Province", "Items", "Subtotal (PKR)", "Delivery (PKR)", "Total (PKR)", "Payment method", "Payment status", "Tracking"];
  const rows = orders.map((o) => [
    o.orderNumber,
    o.createdAt.toISOString(),
    o.status,
    o.customerName,
    o.email,
    o.phone,
    o.city,
    o.province,
    o.items.map((i) => `${i.sku} x${i.quantity}`).join("; "),
    (o.subtotalMinor / 100).toFixed(2),
    (o.deliveryFeeMinor / 100).toFixed(2),
    (o.totalMinor / 100).toFixed(2),
    o.paymentMethod,
    o.payments.map((p) => p.status).join("; "),
    [o.trackingCarrier, o.trackingNumber].filter(Boolean).join(" "),
  ]);
  return [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
}

/**
 * Current destination tariff codes for the products of an order (live product data, not part of the order snapshot —
 * the admin declaration view labels it so).
 */
export async function getDestinationTariffCodes(productIds: string[], countryCode: string) {
  if (!productIds.length) return new Map<string, { code: string; status: string }>();
  const rows = await db.countryTariffCode.findMany({ where: { productId: { in: productIds }, countryCode }, select: { productId: true, code: true, status: true } });
  return new Map(rows.map((r) => [r.productId, { code: r.code, status: r.status }]));
}
