import "server-only";
import { db } from "@/lib/db";

export interface DashboardStats {
  orders: { total: number; pending: number; confirmed: number; processing: number; shipped: number; delivered: number; cancelled: number };
  customers: number;
  products: { total: number; active: number };
  stock: { low: number; out: number };
  revenue: { last30Minor: number; allTimeMinor: number };
  trend: { day: string; revenueMinor: number; orders: number }[];
  newEnquiries: number;
}

/**
 * Real figures only. Revenue = payments with status PAID (COD is marked paid on delivery; bank transfers when
 * staff record the payment). Pending, cancelled and refunded orders never count as revenue.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [byStatus, customers, productTotal, productActive, lowRows, outCount, paidAll, paid30, trendRows, newEnquiries] = await Promise.all([
    db.order.groupBy({ by: ["status"], _count: { _all: true } }),
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.product.count(),
    db.product.count({ where: { status: "ACTIVE" } }),
    db.$queryRaw<{ n: bigint }[]>`SELECT COUNT(*)::bigint AS n FROM "ProductVariant" v JOIN "Product" p ON p.id = v."productId"
      WHERE v."isActive" AND v."trackInventory" AND p.status = 'ACTIVE' AND v."stockQuantity" > 0 AND v."stockQuantity" <= v."lowStockThreshold"`,
    db.productVariant.count({ where: { isActive: true, trackInventory: true, stockQuantity: { lte: 0 }, product: { status: "ACTIVE" } } }),
    db.payment.aggregate({ where: { status: "PAID" }, _sum: { amountMinor: true } }),
    db.payment.aggregate({ where: { status: "PAID", paidAt: { gte: since } }, _sum: { amountMinor: true } }),
    db.$queryRaw<{ day: Date; revenue: bigint | null; orders: bigint }[]>`
      WITH days AS (
        SELECT generate_series((now() AT TIME ZONE 'Asia/Karachi')::date - 29, (now() AT TIME ZONE 'Asia/Karachi')::date, interval '1 day')::date AS day
      )
      SELECT d.day,
        (SELECT SUM(p."amountMinor") FROM "Payment" p WHERE p.status = 'PAID' AND (p."paidAt" AT TIME ZONE 'Asia/Karachi')::date = d.day) AS revenue,
        (SELECT COUNT(*) FROM "Order" o WHERE (o."createdAt" AT TIME ZONE 'Asia/Karachi')::date = d.day) AS orders
      FROM days d ORDER BY d.day`,
    db.enquiry.count({ where: { status: "NEW" } }),
  ]);
  const count = (s: string) => byStatus.find((b) => b.status === s)?._count._all ?? 0;
  return {
    orders: {
      total: byStatus.reduce((n, b) => n + b._count._all, 0),
      pending: count("PENDING"),
      confirmed: count("CONFIRMED"),
      processing: count("PROCESSING"),
      shipped: count("SHIPPED"),
      delivered: count("DELIVERED"),
      cancelled: count("CANCELLED"),
    },
    customers,
    products: { total: productTotal, active: productActive },
    stock: { low: Number(lowRows[0]?.n ?? 0), out: outCount },
    revenue: { last30Minor: paid30._sum.amountMinor ?? 0, allTimeMinor: paidAll._sum.amountMinor ?? 0 },
    trend: trendRows.map((r) => ({ day: r.day.toISOString().slice(0, 10), revenueMinor: Number(r.revenue ?? 0), orders: Number(r.orders) })),
    newEnquiries,
  };
}

export function getRecentOrders(take = 6) {
  return db.order.findMany({ orderBy: { createdAt: "desc" }, take, select: { id: true, orderNumber: true, customerName: true, status: true, totalMinor: true, createdAt: true } });
}

export function getRecentEnquiries(take = 6) {
  return db.enquiry.findMany({ orderBy: { createdAt: "desc" }, take, select: { id: true, type: true, channel: true, status: true, name: true, subject: true, message: true, createdAt: true } });
}

export function getAuditLog(take = 100) {
  return db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take, include: { actor: { select: { name: true } } } });
}
