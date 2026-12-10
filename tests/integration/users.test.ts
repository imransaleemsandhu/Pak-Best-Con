import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

/** Admin user management rules against the test database (TEST_DATABASE_URL). */
const tag = randomUUID().slice(0, 8);
const PRIMARY = `primary-${tag}@example.com`;
process.env.ADMIN_ALLOWED_EMAILS = PRIMARY;

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("admin user management", async () => {
  const { db } = await import("@/lib/db");
  const { listUsers, getUserDetail, setUserRole, setUserStatus } = await import("@/services/admin/users");
  const { can } = await import("@/lib/permissions");
  const ids: string[] = [];

  async function user(role: "CUSTOMER" | "STAFF" | "ADMIN" = "CUSTOMER", email = `u-${tag}-${ids.length}@example.com`, verified = false) {
    const u = await db.user.create({ data: { email, name: `UM ${tag} ${ids.length}`, passwordHash: "secret-hash", role, emailVerifiedAt: verified ? new Date() : null } });
    ids.push(u.id);
    return u;
  }
  async function session(userId: string, kind: "CUSTOMER" | "ADMIN" = "CUSTOMER") {
    await db.session.create({ data: { userId, kind, tokenHash: randomUUID(), expiresAt: new Date(Date.now() + 3600_000) } });
  }

  afterAll(async () => {
    await db.auditLog.deleteMany({ where: { OR: [{ actorId: { in: ids } }, { entityId: { in: ids } }] } });
    await db.user.deleteMany({ where: { id: { in: ids } } });
  });

  it("is an administrator-only capability", () => {
    expect(can("ADMIN", "users:read")).toBe(true);
    expect(can("ADMIN", "users:write")).toBe(true);
    expect(can("STAFF", "users:read")).toBe(false);
    expect(can("STAFF", "users:write")).toBe(false);
    expect(can("CUSTOMER", "users:read")).toBe(false);
  });

  it("lists every role with filters and never exposes secrets", async () => {
    const c = await user("CUSTOMER", undefined, true);
    const s = await user("STAFF");
    const all = await listUsers({ q: tag });
    expect(all.items.map((u) => u.id)).toEqual(expect.arrayContaining([c.id, s.id]));
    expect((await listUsers({ q: tag, role: "STAFF" })).items.every((u) => u.role === "STAFF")).toBe(true);
    expect((await listUsers({ q: tag, verified: "yes" })).items.map((u) => u.id)).toContain(c.id);
    expect((await listUsers({ q: tag, verified: "no" })).items.map((u) => u.id)).not.toContain(c.id);
    const serialised = JSON.stringify([all, await getUserDetail(c.id)]);
    expect(serialised).not.toContain("passwordHash");
    expect(serialised).not.toContain("secret-hash");
    expect(serialised).not.toContain("tokenHash");
  });

  it("changes roles, signs the user out everywhere and audits the change", async () => {
    const admin = await user("ADMIN");
    const target = await user("CUSTOMER");
    await session(target.id);
    await setUserRole(target.id, "STAFF", admin.id);
    expect((await db.user.findUniqueOrThrow({ where: { id: target.id } })).role).toBe("STAFF");
    expect(await db.session.count({ where: { userId: target.id } })).toBe(0);
    const log = await db.auditLog.findFirstOrThrow({ where: { action: "user.role.change", entityId: target.id } });
    expect(log.actorId).toBe(admin.id);
    expect(log.details).toMatchObject({ from: "CUSTOMER", to: "STAFF" });
  });

  it("refuses self-escalation and self-deactivation", async () => {
    const staff = await user("STAFF");
    await expect(setUserRole(staff.id, "ADMIN", staff.id)).rejects.toThrow(/own role or status/);
    await expect(setUserStatus(staff.id, "DISABLED", staff.id)).rejects.toThrow(/own role or status/);
    expect((await db.user.findUniqueOrThrow({ where: { id: staff.id } })).role).toBe("STAFF");
  });

  it("protects the primary administrator", async () => {
    const primary = await user("ADMIN", PRIMARY);
    const other = await user("ADMIN");
    await expect(setUserRole(primary.id, "CUSTOMER", other.id)).rejects.toThrow(/primary administrator/);
    await expect(setUserStatus(primary.id, "DISABLED", other.id)).rejects.toThrow(/primary administrator/);
    expect(await db.user.findUniqueOrThrow({ where: { id: primary.id } })).toMatchObject({ role: "ADMIN", status: "ACTIVE" });
    expect((await getUserDetail(primary.id))?.isPrimaryAdmin).toBe(true);
  });

  it("deactivates and reactivates accounts; deactivation ends sessions", async () => {
    const admin = await user("ADMIN");
    const target = await user("CUSTOMER");
    await session(target.id);
    await setUserStatus(target.id, "DISABLED", admin.id);
    expect((await db.user.findUniqueOrThrow({ where: { id: target.id } })).status).toBe("DISABLED");
    expect(await db.session.count({ where: { userId: target.id } })).toBe(0);
    expect((await listUsers({ q: tag, status: "DISABLED" })).items.map((u) => u.id)).toContain(target.id);
    await setUserStatus(target.id, "ACTIVE", admin.id);
    expect((await db.user.findUniqueOrThrow({ where: { id: target.id } })).status).toBe("ACTIVE");
  });

  it("returns NOT_FOUND for unknown users", async () => {
    const admin = await user("ADMIN");
    await expect(setUserRole("does-not-exist", "STAFF", admin.id)).rejects.toThrow(/not found/i);
    expect(await getUserDetail("does-not-exist")).toBeNull();
  });
});
