/**
 * LOCAL DEVELOPMENT ONLY — creates easy test logins on the local database.
 *
 *   npm run dev:test-accounts
 *
 *   Admin    → /admin/login   username "admin" (or the authorised admin e-mail), password "admin"
 *   Customer → /login         test@gmail.com, password "test12345"
 *
 * These passwords are deliberately weak, so the script refuses to run with NODE_ENV=production or against a
 * non-local database, and the "admin" username only works when the app is not running in production.
 * No extra administrator is created: the admin login is the authorised account from ADMIN_ALLOWED_EMAILS.
 */
import "dotenv/config";
import { hash } from "@node-rs/argon2";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { ARGON2_OPTIONS } from "../../src/lib/auth/argon2-options";

const ADMIN_PASSWORD = "admin";
const CUSTOMER = { email: "test@gmail.com", password: "test12345", name: "Test Customer" };

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to create test accounts in production.");
  const url = process.env.DATABASE_URL ?? "";
  const host = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return "";
    }
  })();
  if (!["localhost", "127.0.0.1", "::1"].includes(host)) throw new Error("Refusing: DATABASE_URL is not a local database.");

  const adminEmail = (process.env.ADMIN_ALLOWED_EMAILS ?? "syedbasitabbas7@gmail.com").split(",")[0]!.trim().toLowerCase();
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    const adminHash = await hash(ADMIN_PASSWORD, ARGON2_OPTIONS);
    const admin = await db.user.upsert({
      where: { email: adminEmail },
      create: { email: adminEmail, name: "PakBestCon Administrator", passwordHash: adminHash, role: "ADMIN" },
      update: { role: "ADMIN", status: "ACTIVE", passwordHash: adminHash, failedLoginCount: 0, lockedUntil: null },
    });
    await db.session.deleteMany({ where: { userId: admin.id } });
    await db.auditLog.create({ data: { actorId: admin.id, action: "dev.test-accounts.admin", entity: "User", entityId: admin.id } });

    const customerHash = await hash(CUSTOMER.password, ARGON2_OPTIONS);
    const existing = await db.user.findUnique({ where: { email: CUSTOMER.email } });
    if (existing && existing.role !== "CUSTOMER") throw new Error(`${CUSTOMER.email} exists with role ${existing.role}; not changing it.`);
    const customer = await db.user.upsert({
      where: { email: CUSTOMER.email },
      create: { email: CUSTOMER.email, name: CUSTOMER.name, passwordHash: customerHash, role: "CUSTOMER", profile: { create: {} } },
      update: { status: "ACTIVE", passwordHash: customerHash, failedLoginCount: 0, lockedUntil: null },
    });

    console.log("Local test accounts ready:");
    console.log(`  Admin     http://localhost:3100/admin/login   username: admin  (or ${adminEmail})   password: ${ADMIN_PASSWORD}`);
    console.log(`  Customer  http://localhost:3100/login         e-mail: ${customer.email}              password: ${CUSTOMER.password}`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
