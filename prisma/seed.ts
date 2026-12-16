/**
 * Idempotent seed: safe to run repeatedly (upserts by slug/sku/key).
 * Usage: npm run db:seed
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { brands, categories, divisions, products, siteSettings } from "./seed-data";
import { studioImagesFor } from "./studio-images";
import { bootstrapAdmin } from "../scripts/lib/admin";

const toMinor = (major: number | null | undefined) => (major === null || major === undefined ? null : Math.round(major * 100));

export async function seedDatabase(db: PrismaClient, options: { log?: boolean } = {}): Promise<void> {
  const log = options.log ? console.log : () => undefined;

  const divisionIds = new Map<string, string>();
  for (const [i, d] of divisions.entries()) {
    const data = {
      name: d.name,
      shortName: d.shortName,
      tagline: d.tagline,
      description: d.description,
      accentColor: d.accentColor,
      logoPath: d.logoPath ?? null,
      heroImage: d.heroImage ?? null,
      location: d.location ?? null,
      services: d.services,
      isSampleData: d.isSampleData,
      sortOrder: i + 1,
    };
    const row = await db.businessDivision.upsert({ where: { slug: d.slug }, create: { slug: d.slug, ...data }, update: data });
    divisionIds.set(d.slug, row.id);
  }
  log(`divisions: ${divisionIds.size}`);

  const brandIds = new Map<string, string>();
  for (const b of brands) {
    const data = { name: b.name, divisionId: divisionIds.get(b.division) ?? null, ...(b.description && { description: b.description }) };
    const row = await db.brand.upsert({ where: { slug: b.slug }, create: { slug: b.slug, ...data }, update: data });
    brandIds.set(b.slug, row.id);
  }

  const categoryIds = new Map<string, string>();
  // Parents first.
  const ordered = [...categories].sort((a, b) => Number(Boolean(a.parent)) - Number(Boolean(b.parent)));
  for (const c of ordered) {
    const data = {
      name: c.name,
      description: c.description,
      imagePath: c.imagePath ?? null,
      isDepartment: c.isDepartment ?? false,
      sortOrder: c.sortOrder,
      parentId: c.parent ? (categoryIds.get(c.parent) ?? null) : null,
      ...(c.seoTitle && { seoTitle: c.seoTitle }),
      ...(c.seoDescription && { seoDescription: c.seoDescription }),
    };
    const row = await db.category.upsert({ where: { slug: c.slug }, create: { slug: c.slug, ...data }, update: data });
    categoryIds.set(c.slug, row.id);
    await db.categoryDivision.deleteMany({ where: { categoryId: row.id } });
    await db.categoryDivision.createMany({
      data: c.divisions.map((slug) => ({ categoryId: row.id, divisionId: divisionIds.get(slug)! })),
    });
  }
  log(`categories: ${categoryIds.size}`);

  for (const p of products) {
    const categoryId = categoryIds.get(p.category);
    const divisionId = divisionIds.get(p.division);
    if (!categoryId || !divisionId) throw new Error(`Unknown category/division for ${p.slug}`);
    const data = {
      name: p.name,
      shortDescription: p.shortDescription,
      description: p.description,
      status: "ACTIVE" as const,
      isFeatured: p.featured ?? false,
      isSampleData: p.isSampleData ?? false,
      isSamplePrice: p.isSamplePrice ?? false,
      variantLabel: p.variantLabel ?? null,
      categoryId,
      divisionId,
      brandId: p.brand ? (brandIds.get(p.brand) ?? null) : null,
    };
    // Never undo chart-based sizing on re-seed (the size comes from the chart row, not from variantLabel/options).
    const sized = Boolean((await db.product.findUnique({ where: { slug: p.slug }, select: { sizeChartId: true } }))?.sizeChartId);
    const product = await db.product.upsert({ where: { slug: p.slug }, create: { slug: p.slug, ...data }, update: sized ? { ...data, variantLabel: undefined } : data });

    await db.productSpecification.deleteMany({ where: { productId: product.id } });
    await db.productSpecification.createMany({
      data: p.specs.map(([label, value], i) => ({ productId: product.id, label, value, sortOrder: i })),
    });

    await db.productImage.deleteMany({ where: { productId: product.id } });
    const images = [...studioImagesFor(p.slug), ...p.images];
    for (const [i, img] of images.entries()) {
      const storageKey = `static${img.path}`;
      const media = await db.mediaAsset.upsert({
        where: { storageKey },
        create: { storageKey, driver: "STATIC", url: img.path, mimeType: img.path.endsWith(".png") ? "image/png" : "image/webp", bytes: 0, alt: img.alt },
        update: { alt: img.alt },
      });
      await db.productImage.create({ data: { productId: product.id, mediaId: media.id, alt: img.alt, position: i } });
    }

    for (const [i, v] of p.variants.entries()) {
      const existing = await db.productVariant.findUnique({ where: { sku: v.sku } });
      const variantData: Prisma.ProductVariantUncheckedUpdateInput = {
        productId: product.id,
        label: v.label,
        options: v.options ?? {},
        priceMinor: toMinor(v.price),
        compareAtMinor: toMinor(v.compareAt),
        lowStockThreshold: v.lowStock ?? 5,
        trackInventory: v.price !== null,
        sortOrder: i,
      };
      if (existing) {
        // Never overwrite live stock on re-seed, nor a variant's mapped size.
        await db.productVariant.update({ where: { id: existing.id }, data: existing.sizeChartRowId ? { ...variantData, options: undefined } : variantData });
      } else {
        const created = await db.productVariant.create({
          data: { ...(variantData as Prisma.ProductVariantUncheckedCreateInput), sku: v.sku, stockQuantity: v.stock },
        });
        if (v.stock > 0) {
          await db.inventoryMovement.create({
            data: { variantId: created.id, delta: v.stock, balance: v.stock, reason: "INITIAL", note: "Seed sample stock" },
          });
        }
      }
    }
  }
  // Keep denormalised aggregates consistent (same rule as services/catalog/aggregates.ts).
  await db.$executeRaw`
    UPDATE "Product" p SET
      "minPriceMinor" = (SELECT MIN(v."priceMinor") FROM "ProductVariant" v WHERE v."productId" = p.id AND v."isActive"),
      "hasStock" = EXISTS (SELECT 1 FROM "ProductVariant" v WHERE v."productId" = p.id AND v."isActive"
        AND v."priceMinor" IS NOT NULL AND (v."stockQuantity" > 0 OR NOT v."trackInventory"))`;
  log(`products: ${products.length}`);

  // Footwear stocked in EU sizes → chart-based sizing. Same SQL as the migration (idempotent), so a seeded database
  // ends up exactly like a migrated one.
  await db.$executeRawUnsafe(readFileSync(path.join(import.meta.dirname, "migrations/20261214100800_footwear_size_chart/migration.sql"), "utf8"));
  log("sizing: legacy footwear mapped to size chart");

  for (const [key, value] of Object.entries(siteSettings)) {
    // Only create — never overwrite content an administrator has edited.
    await db.siteSetting.upsert({ where: { key }, create: { key, value: value as Prisma.InputJsonValue }, update: {} });
  }
  log("site settings ensured");
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    await seedDatabase(db, { log: true });
    const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;
    const email = process.env.ADMIN_ALLOWED_EMAILS?.split(",")[0]?.trim();
    if (password && email) {
      const result = await bootstrapAdmin(db, email, password);
      console.log(`admin: ${result}`);
    } else {
      console.log("admin: skipped (set ADMIN_BOOTSTRAP_PASSWORD or run `npm run admin:bootstrap`)");
    }
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("prisma/seed.ts")) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
