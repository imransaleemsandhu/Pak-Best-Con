import "server-only";
import { db } from "@/lib/db";

export interface DashboardStats {
  /** Orders by status (current state, all time). */
  orders: { total: number; pending: number; confirmed: number; processing: number; shipped: number; delivered: number; cancelled: number };
  /** Active, stock-tracked variants of published products: total, at/below threshold, none left. */
  stock: { tracked: number; low: number; out: number };
  newEnquiries: number;
}

/** Current state for the dashboard's "Right now" row. Period figures come from getDashboardAnalytics. */
export async function getDashboardStats(): Promise<DashboardStats> {
  const [byStatus, lowRows, outCount, newEnquiries, tracked] = await Promise.all([
    db.order.groupBy({ by: ["status"], _count: { _all: true } }),
    db.$queryRaw<{ n: bigint }[]>`SELECT COUNT(*)::bigint AS n FROM "ProductVariant" v JOIN "Product" p ON p.id = v."productId"
      WHERE v."isActive" AND v."trackInventory" AND p.status = 'ACTIVE' AND v."stockQuantity" > 0 AND v."stockQuantity" <= v."lowStockThreshold"`,
    db.productVariant.count({ where: { isActive: true, trackInventory: true, stockQuantity: { lte: 0 }, product: { status: "ACTIVE" } } }),
    db.enquiry.count({ where: { status: "NEW" } }),
    db.productVariant.count({ where: { isActive: true, trackInventory: true, product: { status: "ACTIVE" } } }),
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
    stock: { tracked, low: Number(lowRows[0]?.n ?? 0), out: outCount },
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

// ───────────── Range-scoped analytics (dashboard filter row) ─────────────

export const DASHBOARD_RANGES = [7, 30, 90] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

export interface PeriodFigures {
  paidRevenueMinor: number;
  ordersPlaced: number;
  ordersCancelled: number;
  /** Mean total of priced orders placed in the period, excluding cancelled/refunded; null when there are none. */
  averageOrderMinor: number | null;
  newCustomers: number;
}

export interface RankedRow {
  id: string;
  label: string;
  valueMinor: number;
  units: number;
}

export interface DashboardAnalytics {
  range: DashboardRange;
  /** Inclusive first and last day of the current period (Pakistan time, YYYY-MM-DD). */
  from: string;
  to: string;
  current: PeriodFigures;
  previous: PeriodFigures;
  daily: { day: string; paidRevenueMinor: number; orders: number }[];
  topProducts: RankedRow[];
  categories: RankedRow[];
  /** Ordered value of all priced, non-cancelled lines in the period (base for shares). */
  orderedValueMinor: number;
}

/** Statuses whose order lines count as sales in rankings (cancelled/refunded never do). */
const SOLD = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

async function periodFigures(fromDay: string, toDay: string): Promise<PeriodFigures> {
  const [row] = await db.$queryRaw<{ paid: bigint | null; placed: bigint; cancelled: bigint; avg: number | null; customers: bigint }[]>`
    SELECT
      (SELECT SUM(p."amountMinor") FROM "Payment" p
        WHERE p.status = 'PAID' AND (p."paidAt" AT TIME ZONE 'Asia/Karachi')::date BETWEEN ${fromDay}::date AND ${toDay}::date) AS paid,
      (SELECT COUNT(*) FROM "Order" o
        WHERE (o."createdAt" AT TIME ZONE 'Asia/Karachi')::date BETWEEN ${fromDay}::date AND ${toDay}::date) AS placed,
      (SELECT COUNT(*) FROM "Order" o WHERE o.status IN ('CANCELLED', 'REFUNDED')
        AND (o."createdAt" AT TIME ZONE 'Asia/Karachi')::date BETWEEN ${fromDay}::date AND ${toDay}::date) AS cancelled,
      (SELECT AVG(o."totalMinor")::float FROM "Order" o
        WHERE o.status NOT IN ('CANCELLED', 'REFUNDED') AND o."totalMinor" > 0
        AND (o."createdAt" AT TIME ZONE 'Asia/Karachi')::date BETWEEN ${fromDay}::date AND ${toDay}::date) AS avg,
      (SELECT COUNT(*) FROM "User" u WHERE u.role = 'CUSTOMER'
        AND (u."createdAt" AT TIME ZONE 'Asia/Karachi')::date BETWEEN ${fromDay}::date AND ${toDay}::date) AS customers`;
  return {
    paidRevenueMinor: Number(row?.paid ?? 0),
    ordersPlaced: Number(row?.placed ?? 0),
    ordersCancelled: Number(row?.cancelled ?? 0),
    averageOrderMinor: row?.avg === null || row?.avg === undefined ? null : Math.round(row.avg),
    newCustomers: Number(row?.customers ?? 0),
  };
}

/** Today in Pakistan time as YYYY-MM-DD, shifted by `offset` days. */
function pkDay(offset: number, now = new Date()): string {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(now); // YYYY-MM-DD
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

export async function getDashboardAnalytics(range: DashboardRange, now = new Date()): Promise<DashboardAnalytics> {
  const to = pkDay(0, now);
  const from = pkDay(-(range - 1), now);
  const prevTo = pkDay(-range, now);
  const prevFrom = pkDay(-(2 * range - 1), now);
  const sold = [...SOLD];

  const [current, previous, daily, products, categories, ordered] = await Promise.all([
    periodFigures(from, to),
    periodFigures(prevFrom, prevTo),
    // Days as text: the driver would turn a `date` into local midnight, which shifts it in a non-UTC process.
    db.$queryRaw<{ day: string; paid: bigint | null; orders: bigint }[]>`
      WITH days AS (SELECT generate_series(${from}::date, ${to}::date, interval '1 day')::date AS day)
      SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
        (SELECT SUM(p."amountMinor") FROM "Payment" p WHERE p.status = 'PAID' AND (p."paidAt" AT TIME ZONE 'Asia/Karachi')::date = d.day) AS paid,
        (SELECT COUNT(*) FROM "Order" o WHERE (o."createdAt" AT TIME ZONE 'Asia/Karachi')::date = d.day) AS orders
      FROM days d ORDER BY d.day`,
    db.$queryRaw<{ id: string; label: string; value: bigint; units: bigint }[]>`
      SELECT COALESCE(i."productId", i."productName") AS id, MAX(i."productName") AS label,
             SUM(i."lineTotalMinor") AS value, SUM(i.quantity) AS units
      FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId"
      WHERE i."unitPriceMinor" IS NOT NULL AND o.status::text = ANY(${sold})
        AND (o."createdAt" AT TIME ZONE 'Asia/Karachi')::date BETWEEN ${from}::date AND ${to}::date
      GROUP BY 1 ORDER BY value DESC, label ASC LIMIT 5`,
    db.$queryRaw<{ id: string; label: string; value: bigint; units: bigint }[]>`
      SELECT COALESCE(c.id, 'none') AS id, COALESCE(c.name, 'Removed products') AS label,
             SUM(i."lineTotalMinor") AS value, SUM(i.quantity) AS units
      FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId"
      LEFT JOIN "Product" p ON p.id = i."productId" LEFT JOIN "Category" c ON c.id = p."categoryId"
      WHERE i."unitPriceMinor" IS NOT NULL AND o.status::text = ANY(${sold})
        AND (o."createdAt" AT TIME ZONE 'Asia/Karachi')::date BETWEEN ${from}::date AND ${to}::date
      GROUP BY 1, 2 ORDER BY value DESC, label ASC`,
    db.$queryRaw<{ value: bigint | null }[]>`
      SELECT SUM(i."lineTotalMinor") AS value FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId"
      WHERE i."unitPriceMinor" IS NOT NULL AND o.status::text = ANY(${sold})
        AND (o."createdAt" AT TIME ZONE 'Asia/Karachi')::date BETWEEN ${from}::date AND ${to}::date`,
  ]);

  const toRow = (r: { id: string; label: string; value: bigint; units: bigint }): RankedRow => ({ id: r.id, label: r.label, valueMinor: Number(r.value), units: Number(r.units) });
  // At most 6 category rows: the rest fold into "Other categories" (never more hues — one-hue ranked bars anyway).
  const cats = categories.map(toRow);
  const shown = cats.length > 6 ? [...cats.slice(0, 5), cats.slice(5).reduce<RankedRow>((a, r) => ({ ...a, valueMinor: a.valueMinor + r.valueMinor, units: a.units + r.units }), { id: "other", label: "Other categories", valueMinor: 0, units: 0 })] : cats;

  return {
    range,
    from,
    to,
    current,
    previous,
    daily: daily.map((d) => ({ day: d.day, paidRevenueMinor: Number(d.paid ?? 0), orders: Number(d.orders) })),
    topProducts: products.map(toRow),
    categories: shown,
    orderedValueMinor: Number(ordered[0]?.value ?? 0),
  };
}

/** Change vs the previous period, in percent (1 decimal); null when there is no earlier value to compare with. */
export function percentChange(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null || previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}
