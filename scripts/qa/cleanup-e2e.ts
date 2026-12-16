/**
 * Removes data created by the automated E2E suites from the LOCAL development database only.
 * Matches only records the tests create: products/SKUs prefixed "E2E", customers e2e-*@example.com /
 * guest+*@example.com, and orders placed with those e-mails. Refuses to run in production.
 *
 *   npm run test:e2e:cleanup
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";

if (process.env.NODE_ENV === "production") throw new Error("Refusing to run cleanup in production.");
const url = process.env.DATABASE_URL ?? "";
if (!/@(localhost|127\.0\.0\.1)(:\d+)?\//.test(url)) throw new Error("Cleanup only runs against a local database.");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

/**
 * Give back the stock that test orders took, so repeated E2E runs do not sell out the sample catalogue.
 * Covers the orders deleted now and orders deleted by earlier cleanups (their ORDER movements remain, the order does
 * not; real orders are never deleted — they are archived). Net delta per order reference, so cancelled orders that
 * were already restocked are not counted twice. Each return is recorded as an ADJUSTMENT movement.
 */
async function returnTestOrderStock(orderNumbers: string[]): Promise<number> {
  const movements = await db.inventoryMovement.findMany({ where: { reference: { startsWith: "PBC-" } }, select: { variantId: true, delta: true, reference: true, note: true } });
  const live = new Set((await db.order.findMany({ select: { orderNumber: true } })).map((o) => o.orderNumber));
  const deleting = new Set(orderNumbers);
  const net = new Map<string, { variantId: string; reference: string; delta: number }>();
  for (const m of movements) {
    const ref = m.reference!;
    if (live.has(ref) && !deleting.has(ref)) continue;
    const key = `${m.variantId}|${ref}`;
    const entry = net.get(key) ?? { variantId: m.variantId, reference: ref, delta: 0 };
    entry.delta += m.delta;
    net.set(key, entry);
  }
  let units = 0;
  for (const { variantId, reference, delta } of net.values()) {
    if (delta >= 0) continue;
    await db.$transaction(async (tx) => {
      const v = await tx.productVariant.update({ where: { id: variantId }, data: { stockQuantity: { increment: -delta } }, select: { stockQuantity: true } });
      await tx.inventoryMovement.create({
        data: { variantId, delta: -delta, balance: v.stockQuantity, reason: "ADJUSTMENT", note: "E2E cleanup: stock returned from a deleted test order", reference },
      });
    });
    units += -delta;
  }
  return units;
}

async function main() {
  const testEmail = { OR: [{ email: { startsWith: "e2e-" } }, { email: { startsWith: "guest+" } }], AND: [{ email: { endsWith: "@example.com" } }] };

  const orders = await db.order.findMany({ where: testEmail, select: { id: true, orderNumber: true } });
  const orderIds = orders.map((o) => o.id);
  const returned = await returnTestOrderStock(orders.map((o) => o.orderNumber));
  await db.auditLog.deleteMany({ where: { entity: "Order", entityId: { in: orderIds } } });
  const delOrders = await db.order.deleteMany({ where: { id: { in: orderIds } } }); // items/history/payments cascade

  const products = await db.product.findMany({ where: { name: { startsWith: "E2E " } }, select: { id: true, images: { select: { mediaId: true } } } });
  const productIds = products.map((p) => p.id);
  await db.cartItem.deleteMany({ where: { variant: { productId: { in: productIds } } } });
  await db.orderItem.updateMany({ where: { variant: { productId: { in: productIds } } }, data: { variantId: null } });
  await db.auditLog.deleteMany({ where: { entity: "Product", entityId: { in: productIds } } });
  const delProducts = await db.product.deleteMany({ where: { id: { in: productIds } } });

  // Size charts the admin suite created (only when no product uses them) and customs data it wrote on catalogue products.
  const e2eCharts = await db.sizeChart.findMany({ where: { name: { startsWith: "E2E " }, products: { none: {} } }, select: { id: true } });
  await db.auditLog.deleteMany({ where: { entity: "SizeChart", entityId: { in: e2eCharts.map((c) => c.id) } } });
  const delCharts = await db.sizeChart.deleteMany({ where: { id: { in: e2eCharts.map((c) => c.id) } } });
  const delCustoms = await db.productCustomsClassification.deleteMany({ where: { notes: { startsWith: "E2E " } } });

  // Test accounts are never administrators; STAFF covers a user-management test interrupted before it restored the role.
  const users = await db.user.deleteMany({ where: { role: { in: ["CUSTOMER", "STAFF"] }, ...testEmail } });
  const enquiries = await db.enquiry.deleteMany({ where: testEmail });
  const cats = await db.category.deleteMany({ where: { name: { startsWith: "E2E " }, products: { none: {} }, children: { none: {} } } });

  console.log(`Removed ${delOrders.count} test orders, ${delProducts.count} test products, ${users.count} test customers, ${cats.count} test categories, ${enquiries.count} test enquiries, ${delCharts.count} test size charts, ${delCustoms.count} test customs records; returned ${returned} unit(s) of stock from test orders.`);
  console.log("Uploaded test images remain as unused files in the Media library (delete them there if desired).");
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
