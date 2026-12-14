import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * Integration tests against the dedicated test database (TEST_DATABASE_URL). They exercise the real services:
 * server-side pricing, atomic stock reservation, idempotency, restocking, paid-only revenue, customer isolation,
 * inventory guards and archive-instead-of-delete.
 */
const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("commerce integration", async () => {
  const { db } = await import("@/lib/db");
  const { placeOrder } = await import("@/services/checkout");
  const { checkoutSchema } = await import("@/lib/validation/commerce");
  const { getCustomerOrder, getOrderWithToken, recordPayment, updateOrderStatus } = await import("@/services/orders/orders");
  const { adjustStock } = await import("@/services/admin/inventory");
  const { deleteProduct } = await import("@/services/admin/products");
  const { getDashboardAnalytics } = await import("@/services/admin/dashboard");
  const paidToday = async () => (await getDashboardAnalytics(7)).current.paidRevenueMinor;

  const tag = randomUUID().slice(0, 8);
  const commerce = { deliveryFeeMinor: 25000, freeDeliveryThresholdMinor: null, deliveryFeeIsSample: false, codEnabled: true, bankTransferEnabled: true, quoteEnabled: true, bankTransferInstructions: "" };
  let divisionId = "";
  let categoryId = "";
  let productId = "";
  let variantId = "";
  let staffId = "";
  const users: string[] = [];

  async function user(role: "CUSTOMER" | "ADMIN" = "CUSTOMER") {
    const u = await db.user.create({ data: { email: `it-${tag}-${users.length}@example.com`, name: "IT User", passwordHash: "x", role } });
    users.push(u.id);
    return u.id;
  }
  async function cartWith(quantity: number, userId: string | null = null) {
    const cart = await db.cart.create({ data: userId ? { userId } : { tokenHash: randomUUID().replace(/-/g, "") } });
    await db.cartItem.create({ data: { cartId: cart.id, variantId, quantity } });
    return cart.id;
  }
  const data = (email = "buyer@example.com", key = randomUUID()) =>
    checkoutSchema.parse({
      idempotencyKey: key,
      customerName: "IT Buyer",
      email,
      phone: "03001234567",
      address: { line1: "1 Test Road", city: "Lahore", province: "Punjab" },
      deliveryMethod: "STANDARD",
      paymentMethod: "COD",
    });

  beforeAll(async () => {
    const division = await db.businessDivision.create({ data: { slug: `it-div-${tag}`, name: "IT Division", shortName: "IT", tagline: "t", description: "d", accentColor: "#1f4fe0" } });
    const category = await db.category.create({ data: { slug: `it-cat-${tag}`, name: "IT Category" } });
    const product = await db.product.create({
      data: { slug: `it-prod-${tag}`, name: "IT Product", shortDescription: "s", description: "d", status: "ACTIVE", categoryId: category.id, divisionId: division.id },
    });
    const variant = await db.productVariant.create({ data: { productId: product.id, sku: `IT-${tag}`.toUpperCase(), priceMinor: 100000, stockQuantity: 1 } });
    divisionId = division.id;
    categoryId = category.id;
    productId = product.id;
    variantId = variant.id;
    staffId = await user("ADMIN");
  });

  afterAll(async () => {
    const orders = await db.order.findMany({ where: { items: { some: { productId } } }, select: { id: true } });
    await db.order.deleteMany({ where: { id: { in: orders.map((o) => o.id) } } });
    await db.cart.deleteMany({ where: { items: { some: { variantId } } } });
    await db.auditLog.deleteMany({ where: { actorId: { in: users } } });
    await db.product.deleteMany({ where: { id: productId } });
    await db.category.deleteMany({ where: { id: categoryId } });
    await db.businessDivision.deleteMany({ where: { id: divisionId } });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await db.$disconnect();
  });

  it("prices orders from the database and adds the configured delivery fee", async () => {
    await db.productVariant.update({ where: { id: variantId }, data: { priceMinor: 123400, stockQuantity: 5 } });
    const placed = await placeOrder({ cartId: await cartWith(2), userId: null, data: data(), commerce });
    const order = await db.order.findUniqueOrThrow({ where: { id: placed.orderId }, include: { items: true } });
    expect(order.items[0]!.unitPriceMinor).toBe(123400);
    expect(order.subtotalMinor).toBe(246800);
    expect(order.totalMinor).toBe(246800 + 25000);
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: variantId } })).stockQuantity).toBe(3);
  });

  it("never oversells: two simultaneous checkouts for the last unit → exactly one succeeds", async () => {
    await db.productVariant.update({ where: { id: variantId }, data: { stockQuantity: 1 } });
    const [c1, c2] = [await cartWith(1), await cartWith(1)];
    const results = await Promise.allSettled([
      placeOrder({ cartId: c1, userId: null, data: data("a@example.com"), commerce }),
      placeOrder({ cartId: c2, userId: null, data: data("b@example.com"), commerce }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const rejected = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(String(rejected.reason?.code ?? rejected.reason)).toMatch(/OUT_OF_STOCK|CONFLICT|sold out|serial/i);
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: variantId } })).stockQuantity).toBe(0);
  });

  it("is idempotent for the same customer and refuses a replayed key from anyone else", async () => {
    await db.productVariant.update({ where: { id: variantId }, data: { stockQuantity: 10 } });
    const key = randomUUID();
    const first = await placeOrder({ cartId: await cartWith(1), userId: null, data: data("same@example.com", key), commerce });
    const again = await placeOrder({ cartId: await cartWith(1), userId: null, data: data("same@example.com", key), commerce });
    expect(again.duplicate).toBe(true);
    expect(again.orderNumber).toBe(first.orderNumber);
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: variantId } })).stockQuantity).toBe(9);
    await expect(placeOrder({ cartId: await cartWith(1), userId: null, data: data("attacker@example.com", key), commerce })).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("restocks on cancellation and keeps a movement history", async () => {
    await db.productVariant.update({ where: { id: variantId }, data: { stockQuantity: 4 } });
    const placed = await placeOrder({ cartId: await cartWith(3), userId: null, data: data(), commerce });
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: variantId } })).stockQuantity).toBe(1);
    await updateOrderStatus(placed.orderId, "CANCELLED", staffId, "test");
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: variantId } })).stockQuantity).toBe(4);
    const reasons = (await db.inventoryMovement.findMany({ where: { reference: placed.orderNumber } })).map((m) => m.reason).sort();
    expect(reasons).toEqual(["CANCEL_RESTOCK", "ORDER"]);
    await expect(updateOrderStatus(placed.orderId, "SHIPPED", staffId)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("counts revenue only once a payment is recorded", async () => {
    await db.productVariant.update({ where: { id: variantId }, data: { stockQuantity: 5 } });
    const before = await paidToday();
    const placed = await placeOrder({ cartId: await cartWith(1), userId: null, data: { ...data(), paymentMethod: "BANK_TRANSFER" }, commerce });
    expect(await paidToday()).toBe(before);
    await recordPayment(placed.orderId, staffId, "REF-1");
    const order = await db.order.findUniqueOrThrow({ where: { id: placed.orderId } });
    expect(await paidToday()).toBe(before + order.totalMinor);
  });

  it("isolates customers: only the owner or the secret token opens an order", async () => {
    await db.productVariant.update({ where: { id: variantId }, data: { stockQuantity: 5 } });
    const owner = await user();
    const other = await user();
    const placed = await placeOrder({ cartId: await cartWith(1, owner), userId: owner, data: data(`it-${tag}-0@example.com`), commerce });
    expect(await getCustomerOrder(owner, placed.orderNumber)).not.toBeNull();
    expect(await getCustomerOrder(other, placed.orderNumber)).toBeNull();
    expect(await getOrderWithToken(placed.orderNumber, placed.accessToken)).not.toBeNull();
    expect(await getOrderWithToken(placed.orderNumber, "wrong-token")).toBeNull();
    expect(await getOrderWithToken(placed.orderNumber, "")).toBeNull();
  });

  it("refuses stock adjustments below zero and records valid ones", async () => {
    await db.productVariant.update({ where: { id: variantId }, data: { stockQuantity: 2 } });
    await expect(adjustStock({ variantId, mode: "delta", amount: -3, reason: "ADJUSTMENT", note: null, actorId: staffId })).rejects.toMatchObject({ code: "VALIDATION" });
    expect(await adjustStock({ variantId, mode: "set", amount: 7, reason: "ADJUSTMENT", note: "count", actorId: staffId })).toBe(7);
    const last = await db.inventoryMovement.findFirstOrThrow({ where: { variantId }, orderBy: { createdAt: "desc" } });
    expect(last.delta).toBe(5);
    expect(last.balance).toBe(7);
  });

  it("archives (not deletes) a product that appears in past orders", async () => {
    expect(await deleteProduct(productId, staffId)).toBe("archived");
    expect((await db.product.findUniqueOrThrow({ where: { id: productId } })).status).toBe("ARCHIVED");
  });
});
