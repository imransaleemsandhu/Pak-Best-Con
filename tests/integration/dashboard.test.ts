import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * Dashboard analytics against the test database. Fixtures sit in March 2001 — a window no other data uses — so the
 * figures can be asserted exactly: period boundaries in Pakistan time, cancelled orders excluded from rankings and
 * average order value, quote lines excluded from sales, and comparisons with the previous period.
 */
const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("dashboard analytics", async () => {
  const { db } = await import("@/lib/db");
  const { getDashboardAnalytics, percentChange } = await import("@/services/admin/dashboard");

  const tag = randomUUID().slice(0, 8);
  const now = new Date("2001-03-30T12:00:00Z"); // 17:00 in Pakistan
  const orderIds: string[] = [];

  async function order(n: number, createdAt: string, status: "PENDING" | "PROCESSING" | "DELIVERED" | "CANCELLED", totalMinor: number, items: { name: string; unit: number | null; qty: number }[], paid?: { amount: number; at: string }) {
    const o = await db.order.create({
      data: {
        orderNumber: `IT-DASH-${tag}-${n}`,
        idempotencyKey: `it-dash-${tag}-${n}`,
        accessTokenHash: "x",
        status,
        paymentMethod: "COD",
        deliveryMethod: "STANDARD",
        customerName: "Dashboard Test",
        email: "dash@example.com",
        phone: "03000000000",
        addressLine1: "Test",
        city: "Lahore",
        province: "Punjab",
        subtotalMinor: totalMinor,
        deliveryFeeMinor: 0,
        totalMinor,
        createdAt: new Date(createdAt),
        items: { create: items.map((i, k) => ({ productSlug: `it-${tag}-${k}`, productName: `${i.name} ${tag}`, sku: `IT-${tag}-${n}-${k}`, variantLabel: "Default", unitPriceMinor: i.unit, quantity: i.qty, lineTotalMinor: (i.unit ?? 0) * i.qty })) },
        payments: paid ? { create: { method: "COD", status: "PAID", amountMinor: paid.amount, paidAt: new Date(paid.at) } } : undefined,
      },
    });
    orderIds.push(o.id);
  }

  beforeAll(async () => {
    // Current period (7 days, PK time): 2001-03-24 … 2001-03-30. Previous: 2001-03-17 … 2001-03-23.
    await order(1, "2001-03-29T10:00:00Z", "DELIVERED", 10_000, [{ name: "Widget", unit: 5_000, qty: 2 }], { amount: 10_000, at: "2001-03-29T11:00:00Z" });
    await order(2, "2001-03-30T05:00:00Z", "CANCELLED", 4_000, [{ name: "Widget", unit: 4_000, qty: 1 }]);
    // 20:00 UTC on the 23rd is 01:00 on the 24th in Pakistan → current period.
    await order(3, "2001-03-23T20:00:00Z", "PROCESSING", 6_000, [{ name: "Gadget", unit: 3_000, qty: 2 }, { name: "Quote item", unit: null, qty: 5 }]);
    await order(4, "2001-03-20T08:00:00Z", "PENDING", 5_000, [{ name: "Widget", unit: 5_000, qty: 1 }], { amount: 5_000, at: "2001-03-20T09:00:00Z" });
  });

  afterAll(async () => {
    await db.order.deleteMany({ where: { id: { in: orderIds } } });
  });

  it("computes the period figures and the previous period", async () => {
    const a = await getDashboardAnalytics(7, now);
    expect(a.from).toBe("2001-03-24");
    expect(a.to).toBe("2001-03-30");
    expect(a.current).toEqual({ paidRevenueMinor: 10_000, ordersPlaced: 3, ordersCancelled: 1, averageOrderMinor: 8_000, newCustomers: 0 });
    expect(a.previous).toEqual({ paidRevenueMinor: 5_000, ordersPlaced: 1, ordersCancelled: 0, averageOrderMinor: 5_000, newCustomers: 0 });
    expect(percentChange(a.current.paidRevenueMinor, a.previous.paidRevenueMinor)).toBe(100);
    expect(percentChange(a.current.newCustomers, a.previous.newCustomers)).toBeNull();
  });

  it("returns one point per day in Pakistan time", async () => {
    const a = await getDashboardAnalytics(7, now);
    expect(a.daily.map((d) => d.day)).toEqual(["2001-03-24", "2001-03-25", "2001-03-26", "2001-03-27", "2001-03-28", "2001-03-29", "2001-03-30"]);
    expect(a.daily.find((d) => d.day === "2001-03-24")!.orders).toBe(1);
    expect(a.daily.find((d) => d.day === "2001-03-29")!.paidRevenueMinor).toBe(10_000);
    expect(a.daily.reduce((s, d) => s + d.orders, 0)).toBe(3);
  });

  it("ranks sales without cancelled orders or unpriced quote lines", async () => {
    const a = await getDashboardAnalytics(7, now);
    expect(a.topProducts.map((p) => [p.label, p.valueMinor, p.units])).toEqual([
      [`Widget ${tag}`, 10_000, 2],
      [`Gadget ${tag}`, 6_000, 2],
    ]);
    expect(a.orderedValueMinor).toBe(16_000);
    // Lines without a live product fall into one explicit bucket instead of disappearing.
    expect(a.categories).toEqual([{ id: "none", label: "Removed products", valueMinor: 16_000, units: 4 }]);
  });

  it("reports an empty period honestly", async () => {
    const a = await getDashboardAnalytics(7, new Date("2001-01-10T12:00:00Z"));
    expect(a.current).toEqual({ paidRevenueMinor: 0, ordersPlaced: 0, ordersCancelled: 0, averageOrderMinor: null, newCustomers: 0 });
    expect(a.topProducts).toEqual([]);
    expect(a.daily).toHaveLength(7);
  });
});

describe.skipIf(!hasDb)("database session", async () => {
  const { db } = await import("@/lib/db");
  // Prisma's pg adapter writes timestamps as UTC wall-clock text; a non-UTC session would store them shifted.
  // Production (Supabase) is UTC; local databases must match (see docs/DEPLOYMENT.md#local-development).
  it("runs in UTC so stored timestamps are exact", async () => {
    const [row] = await db.$queryRaw<{ tz: string }[]>`SELECT current_setting('TimeZone') AS tz`;
    expect(row!.tz).toBe("UTC");
    const at = new Date("2001-03-23T20:00:00Z");
    const [r] = await db.$queryRaw<{ iso: string }[]>`SELECT to_char(${at}::timestamptz AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI') AS iso`;
    expect(r!.iso).toBe("2001-03-23T20:00");
  });
});
