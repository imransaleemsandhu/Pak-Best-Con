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

async function main() {
  const testEmail = { OR: [{ email: { startsWith: "e2e-" } }, { email: { startsWith: "guest+" } }], AND: [{ email: { endsWith: "@example.com" } }] };

  const orders = await db.order.findMany({ where: testEmail, select: { id: true } });
  const orderIds = orders.map((o) => o.id);
  await db.auditLog.deleteMany({ where: { entity: "Order", entityId: { in: orderIds } } });
  const delOrders = await db.order.deleteMany({ where: { id: { in: orderIds } } }); // items/history/payments cascade

  const products = await db.product.findMany({ where: { name: { startsWith: "E2E " } }, select: { id: true, images: { select: { mediaId: true } } } });
  const productIds = products.map((p) => p.id);
  await db.cartItem.deleteMany({ where: { variant: { productId: { in: productIds } } } });
  await db.orderItem.updateMany({ where: { variant: { productId: { in: productIds } } }, data: { variantId: null } });
  await db.auditLog.deleteMany({ where: { entity: "Product", entityId: { in: productIds } } });
  const delProducts = await db.product.deleteMany({ where: { id: { in: productIds } } });

  const users = await db.user.deleteMany({ where: { role: "CUSTOMER", ...testEmail } });
  const cats = await db.category.deleteMany({ where: { name: { startsWith: "E2E " }, products: { none: {} }, children: { none: {} } } });

  console.log(`Removed ${delOrders.count} test orders, ${delProducts.count} test products, ${users.count} test customers, ${cats.count} test categories.`);
  console.log("Uploaded test images remain as unused files in the Media library (delete them there if desired).");
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
