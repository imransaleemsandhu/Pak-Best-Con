import { readFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * "Cosmetics" category and "Momin Esa" brand (data migration 20261216170000) against the test database: the migration
 * runs (twice — idempotent) on fixtures this suite creates, then the catalogue queries, filters and brand rules.
 */
const hasDb = Boolean(process.env.DATABASE_URL);
const tag = randomUUID().slice(0, 8);
const MIGRATION = path.join(process.cwd(), "prisma/migrations/20261216170000_cosmetics_category_momin_esa_brand/migration.sql");

describe.skipIf(!hasDb)("Cosmetics category and Momin Esa brand", async () => {
  const { db } = await import("@/lib/db");
  const { listProducts, getBrandBySlug, getShopBrands, getCategoryBySlug } = await import("@/services/catalog/queries");
  const { saveBrand } = await import("@/services/admin/taxonomy");
  const created = { divisions: [] as string[], brands: [] as string[], categories: [] as string[], products: [] as string[], users: [] as string[] };
  let actorId = "";

  async function ensureDivision(slug: string, name: string) {
    const found = await db.businessDivision.findUnique({ where: { slug } });
    if (found) return found;
    const d = await db.businessDivision.create({ data: { slug, name, shortName: name, tagline: "Test", description: "Test", accentColor: "#1A1A1A" } });
    created.divisions.push(d.id);
    return d;
  }

  beforeAll(async () => {
    const chem = await ensureDivision("pakbestcon-chemicals-general-trading", "PakBestCon Chemicals and General Trading");
    const denim = await ensureDivision("momin-essa-denim-garments", "Momin Essa Denim Garments");
    if (!(await db.brand.findUnique({ where: { slug: "momin-essa" } }))) {
      created.brands.push((await db.brand.create({ data: { slug: "momin-essa", name: "Momin Essa", divisionId: denim.id } })).id);
    }
    const preexisting = new Set((await db.category.findMany({ where: { slug: "cosmetics" }, select: { id: true } })).map((c) => c.id));
    const hadBrand = Boolean(await db.brand.findUnique({ where: { slug: "momin-esa" } }));
    const sql = readFileSync(MIGRATION, "utf8");
    await db.$executeRawUnsafe(sql);
    await db.$executeRawUnsafe(sql); // idempotent
    const cat = await db.category.findUniqueOrThrow({ where: { slug: "cosmetics" } });
    if (!preexisting.has(cat.id)) created.categories.push(cat.id);
    if (!hadBrand) created.brands.push((await db.brand.findUniqueOrThrow({ where: { slug: "momin-esa" } })).id);
    const u = await db.user.create({ data: { email: `brand-admin-${tag}@example.com`, name: "Brand test admin", passwordHash: "x", role: "ADMIN" } });
    created.users.push(u.id);
    actorId = u.id;
    void chem;
  });

  afterAll(async () => {
    await db.product.deleteMany({ where: { id: { in: created.products } } });
    await db.auditLog.deleteMany({ where: { actorId: { in: created.users } } });
    await db.user.deleteMany({ where: { id: { in: created.users } } });
    await db.brand.deleteMany({ where: { id: { in: created.brands } } });
    await db.category.deleteMany({ where: { id: { in: created.categories } } }); // CategoryDivision cascades
    await db.businessDivision.deleteMany({ where: { id: { in: created.divisions } } });
  });

  it("creates exactly one Cosmetics root category, linked to Chemicals & Trading", async () => {
    const rows = await db.category.findMany({ where: { name: { equals: "Cosmetics", mode: "insensitive" } }, include: { divisions: { include: { division: { select: { slug: true } } } } } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ slug: "cosmetics", name: "Cosmetics", parentId: null, isActive: true, seoTitle: "Cosmetics — Momin Esa agricultural seeds" });
    expect(rows[0]!.divisions.map((d) => d.division.slug)).toEqual(["pakbestcon-chemicals-general-trading"]);
  });

  it("creates exactly one Momin Esa brand and leaves the denim brand Momin Essa as it was", async () => {
    const esa = await db.brand.findMany({ where: { name: { equals: "Momin Esa", mode: "insensitive" } }, include: { division: { select: { slug: true } } } });
    expect(esa).toHaveLength(1);
    expect(esa[0]).toMatchObject({ slug: "momin-esa", isActive: true });
    expect(esa[0]!.description).toMatch(/agricultural seeds/);
    expect(esa[0]!.division?.slug).toBe("pakbestcon-chemicals-general-trading");
    const essa = await db.brand.findUniqueOrThrow({ where: { slug: "momin-essa" }, include: { division: { select: { slug: true } } } });
    expect(essa.name).toBe("Momin Essa");
    expect(essa.division?.slug).toBe("momin-essa-denim-garments");
  });

  it("never overwrites an administrator's later edits when it runs again", async () => {
    const brand = await db.brand.findUniqueOrThrow({ where: { slug: "momin-esa" } });
    await db.brand.update({ where: { id: brand.id }, data: { description: `Edited ${tag}` } });
    await db.$executeRawUnsafe(readFileSync(MIGRATION, "utf8"));
    expect((await db.brand.findUniqueOrThrow({ where: { id: brand.id } })).description).toBe(`Edited ${tag}`);
    await db.brand.update({ where: { id: brand.id }, data: { description: brand.description } });
  });

  it("refuses a second brand with the same name in another letter case", async () => {
    await expect(saveBrand({ name: "momin esa", slug: `momin-esa-${tag}`, description: null, divisionId: null, isActive: true }, actorId)).rejects.toThrow(/already exists/);
    const id = await saveBrand({ name: `Momin Esa Test ${tag}`, slug: `momin-esa-test-${tag}`, description: null, divisionId: null, isActive: false }, actorId);
    created.brands.push(id);
    // Saving a brand under its own unchanged name is allowed.
    await expect(saveBrand({ name: `Momin Esa Test ${tag}`, slug: `momin-esa-test-${tag}`, description: "x", divisionId: null, isActive: false }, actorId, id)).resolves.toBe(id);
  });

  it("lists, filters and searches Momin Esa products under Cosmetics; inactive brands have no page", async () => {
    const cat = await db.category.findUniqueOrThrow({ where: { slug: "cosmetics" } });
    const brand = await db.brand.findUniqueOrThrow({ where: { slug: "momin-esa" } });
    const essa = await db.brand.findUniqueOrThrow({ where: { slug: "momin-essa" } });
    const div = await db.businessDivision.findUniqueOrThrow({ where: { slug: "pakbestcon-chemicals-general-trading" } });
    const product = (slug: string, brandId: string, price: number) =>
      db.product.create({
        data: {
          slug, name: `IT ${slug}`, shortDescription: "Integration product", description: "", status: "ACTIVE",
          categoryId: cat.id, divisionId: div.id, brandId, minPriceMinor: price, hasStock: true,
          variants: { create: { sku: `${slug}`.toUpperCase(), priceMinor: price, stockQuantity: 3 } },
        },
      });
    const seed = await product(`it-seed-${tag}`, brand.id, 45_000);
    const seed2 = await product(`it-seed-b-${tag}`, brand.id, 30_000);
    const other = await product(`it-denim-${tag}`, essa.id, 90_000);
    created.products.push(seed.id, seed2.id, other.id);

    const found = await getCategoryBySlug("cosmetics");
    const inCategory = await listProducts({ categoryIds: found!.descendantIds, pageSize: 48 });
    expect(inCategory.items.map((i) => i.id)).toEqual(expect.arrayContaining([seed.id, seed2.id, other.id]));
    expect(inCategory.items.find((i) => i.id === seed.id)!.brand).toEqual({ slug: "momin-esa", name: "Momin Esa", isActive: true });

    const byBrand = await listProducts({ brandSlug: "momin-esa", pageSize: 48 });
    expect(byBrand.items.map((i) => i.id).sort()).toEqual([seed.id, seed2.id].sort());

    // Brand + category + stock + sort + pagination together.
    const page1 = await listProducts({ brandSlug: "momin-esa", categoryIds: found!.descendantIds, inStockOnly: true, sort: "price-asc", page: 1, pageSize: 1 });
    const page2 = await listProducts({ brandSlug: "momin-esa", categoryIds: found!.descendantIds, inStockOnly: true, sort: "price-asc", page: 2, pageSize: 1 });
    expect([page1.total, page1.pageCount]).toEqual([2, 2]);
    expect([page1.items[0]!.id, page2.items[0]!.id]).toEqual([seed2.id, seed.id]);

    expect((await listProducts({ q: "momin esa", pageSize: 48 })).items.map((i) => i.id).sort()).toEqual([seed.id, seed2.id].sort());
    expect((await getShopBrands()).map((b) => b.slug)).toEqual(expect.arrayContaining(["momin-esa", "momin-essa"]));
    expect((await getBrandBySlug("momin-esa"))?.division?.slug).toBe("pakbestcon-chemicals-general-trading");
    expect(await getBrandBySlug(`momin-esa-test-${tag}`)).toBeNull(); // inactive brand: no page
  });

  it("adds no table, so every table still has row level security", async () => {
    const off = await db.$queryRaw<{ relname: string }[]>`
      SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname <> '_prisma_migrations' AND NOT c.relrowsecurity`;
    expect(off).toEqual([]);
  });
});
