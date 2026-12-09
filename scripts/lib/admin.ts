import { hash } from "@node-rs/argon2";
import type { PrismaClient } from "../../src/generated/prisma/client";
import { ARGON2_OPTIONS } from "../../src/lib/auth/argon2-options";

/**
 * Create or promote the initial administrator. Only addresses listed in ADMIN_ALLOWED_EMAILS may be used.
 * Returns "created" | "updated".
 */
export async function bootstrapAdmin(db: PrismaClient, rawEmail: string, password: string): Promise<"created" | "updated"> {
  const email = rawEmail.trim().toLowerCase();
  const allowed = (process.env.ADMIN_ALLOWED_EMAILS ?? "syedbasitabbas7@gmail.com")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (!allowed.includes(email)) throw new Error(`${email} is not in ADMIN_ALLOWED_EMAILS — refusing to create an administrator.`);
  if (password.length < 12) throw new Error("Administrator password must be at least 12 characters.");

  const passwordHash = await hash(password, ARGON2_OPTIONS);
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    await db.user.update({
      where: { id: existing.id },
      data: { role: "ADMIN", status: "ACTIVE", passwordHash, failedLoginCount: 0, lockedUntil: null },
    });
    await db.session.deleteMany({ where: { userId: existing.id } });
    await db.auditLog.create({ data: { actorId: existing.id, action: "admin.bootstrap.update", entity: "User", entityId: existing.id } });
    return "updated";
  }
  const user = await db.user.create({ data: { email, name: "PakBestCon Administrator", passwordHash, role: "ADMIN" } });
  await db.auditLog.create({ data: { actorId: user.id, action: "admin.bootstrap.create", entity: "User", entityId: user.id } });
  return "created";
}
