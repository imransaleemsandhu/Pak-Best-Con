import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db, type Tx } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { validateProductSizing } from "@/lib/sizing/product";
import type { ProductData } from "@/lib/validation/admin";
import { audit } from "@/services/audit";
import { refreshProductAggregates } from "@/services/catalog/aggregates";
import { getSizeChartOptions } from "@/services/admin/size-charts";

export interface AdminProductFilters {
  q?: string;
  status?: "DRAFT" | "ACTIVE" | "ARCHIVED";
  customs?: "UNCLASSIFIED" | "PENDING_REVIEW" | "VERIFIED" | "NOT_APPLICABLE";
  categoryId?: string;
  divisionId?: string;
  brandId?: string;
  stock?: "low" | "out";
  page?: number;
}

export async function listAdminProducts(f: AdminProductFilters) {
  const and: Prisma.ProductWhereInput[] = [];
  if (f.status) and.push({ status: f.status });
  if (f.categoryId) and.push({ categoryId: f.categoryId });
  if (f.customs === "UNCLASSIFIED") and.push({ OR: [{ customs: null }, { customs: { status: "UNCLASSIFIED" } }] });
  else if (f.customs) and.push({ customs: { status: f.customs } });
  if (f.divisionId) and.push({ divisionId: f.divisionId });
  if (f.brandId) and.push({ brandId: f.brandId });
  if (f.stock === "out") and.push({ variants: { some: { isActive: true, trackInventory: true, stockQuantity: { lte: 0 } } } });
  if (f.stock === "low") and.push({ variants: { some: { isActive: true, trackInventory: true, stockQuantity: { gt: 0, lte: 5 } } } });
  if (f.q?.trim()) {
    const c = { contains: f.q.trim(), mode: "insensitive" as const };
    and.push({ OR: [{ name: c }, { slug: c }, { variants: { some: { sku: c } } }, { brand: { name: c } }] });
  }
  const where: Prisma.ProductWhereInput = { AND: and };
  const pageSize = 20;
  const total = await db.product.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(f.page ?? 1, 1), pageCount);
  const items = await db.product.findMany({
    where,
    orderBy: [{ updatedAt: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: {
      category: { select: { name: true } },
      brand: { select: { name: true } },
      division: { select: { shortName: true, accentColor: true } },
      customs: { select: { status: true, hsCode: true } },
      images: { orderBy: { position: "asc" }, take: 1, include: { media: { select: { url: true } } } },
      variants: { where: { isActive: true }, select: { stockQuantity: true, trackInventory: true, lowStockThreshold: true, priceMinor: true } },
    },
  });
  return { items, total, page, pageCount };
}

export function getAdminProduct(id: string) {
  return db.product.findUnique({
    where: { id },
    include: {
      variants: { orderBy: { sortOrder: "asc" } },
      customs: { include: { tariffCodes: { orderBy: { countryCode: "asc" } }, verifiedBy: { select: { name: true } }, updatedBy: { select: { name: true } } } },
      specifications: { orderBy: { sortOrder: "asc" } },
      images: { orderBy: { position: "asc" }, include: { media: true } },
      _count: { select: { favourites: true } },
    },
  });
}

export function getProductFormOptions() {
  return Promise.all([
    db.category.findMany({ orderBy: [{ parentId: { sort: "asc", nulls: "first" } }, { sortOrder: "asc" }], select: { id: true, slug: true, name: true, parentId: true } }),
    db.businessDivision.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    db.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, slug: true, name: true, isActive: true } }),
    getSizeChartOptions(),
  ]).then(([categories, divisions, brands, sizeCharts]) => ({ categories, divisions, brands, sizeCharts }));
}

async function assertUnique(tx: Tx, data: ProductData, productId?: string) {
  const slugTaken = await tx.product.findFirst({ where: { slug: data.slug, id: productId ? { not: productId } : undefined }, select: { id: true } });
  if (slugTaken) throw new AppError("CONFLICT", "Another product already uses this slug.", { slug: ["Slug already in use"] });
  const skus = data.variants.map((v) => v.sku);
  const dup = skus.find((s, i) => skus.indexOf(s) !== i);
  if (dup) throw new AppError("VALIDATION", `SKU ${dup} is used twice in this product.`);
  const clash = await tx.productVariant.findFirst({ where: { sku: { in: skus }, productId: productId ? { not: productId } : undefined }, select: { sku: true } });
  if (clash) throw new AppError("CONFLICT", `SKU ${clash.sku} is already used by another product.`);
  const [cat, div] = await Promise.all([tx.category.count({ where: { id: data.categoryId } }), tx.businessDivision.count({ where: { id: data.divisionId } })]);
  if (!cat || !div) throw new AppError("VALIDATION", "Choose a valid category and company.");
  if (data.brandId && !(await tx.brand.count({ where: { id: data.brandId } }))) throw new AppError("VALIDATION", "Choose a valid brand.");
  await assertSizing(tx, data);
}

/** Sizes must come from the product's own chart; see src/lib/sizing/product.ts. */
async function assertSizing(tx: Tx, data: ProductData) {
  const chart = data.sizeChartId
    ? await tx.sizeChart.findUnique({ where: { id: data.sizeChartId }, select: { id: true, status: true, systems: true, rows: { select: { id: true } } } })
    : null;
  if (data.sizeChartId && !chart) throw new AppError("VALIDATION", "Choose a valid size chart.", { sizeChartId: ["Size chart not found"] });
  const errors = validateProductSizing({
    chart: chart ? { id: chart.id, status: chart.status, systems: chart.systems, rowIds: new Set(chart.rows.map((r) => r.id)) } : null,
    sizeSystems: data.sizeSystems,
    variants: data.variants.map((v) => ({ sku: v.sku, sizeChartRowId: v.sizeChartRowId, isActive: v.isActive, options: Object.fromEntries(v.options.map((o) => [o.key, o.value])) })),
  });
  if (errors.length) throw new AppError("VALIDATION", errors[0]!, { variants: errors });
}

const productFields = (d: ProductData) => ({
  name: d.name,
  slug: d.slug,
  shortDescription: d.shortDescription,
  description: d.description,
  status: d.status,
  isFeatured: d.isFeatured,
  isSampleData: d.isSampleData,
  isSamplePrice: d.isSamplePrice,
  variantLabel: d.variantLabel,
  categoryId: d.categoryId,
  divisionId: d.divisionId,
  brandId: d.brandId,
  seoTitle: d.seoTitle,
  seoDescription: d.seoDescription,
  sizeChartId: d.sizeChartId,
  sizeSystems: d.sizeChartId ? d.sizeSystems : [],
});

const variantFields = (v: ProductData["variants"][number], i: number) => ({
  sku: v.sku,
  label: v.label,
  options: Object.fromEntries(v.options.map((o) => [o.key, o.value])),
  priceMinor: v.price,
  compareAtMinor: v.compareAt,
  trackInventory: v.trackInventory,
  lowStockThreshold: v.lowStockThreshold,
  isActive: v.isActive,
  sizeChartRowId: v.sizeChartRowId,
  sortOrder: i,
});

export async function createProduct(data: ProductData, actorId: string): Promise<string> {
  return db.$transaction(async (tx) => {
    await assertUnique(tx, data);
    const product = await tx.product.create({
      data: { ...productFields(data), specifications: { create: data.specifications.map((s, i) => ({ ...s, sortOrder: i })) } },
    });
    for (const [i, v] of data.variants.entries()) {
      const stock = v.trackInventory ? v.initialStock : 0;
      const created = await tx.productVariant.create({ data: { ...variantFields(v, i), productId: product.id, stockQuantity: stock } });
      if (stock > 0) await tx.inventoryMovement.create({ data: { variantId: created.id, delta: stock, balance: stock, reason: "INITIAL", actorId } });
    }
    await refreshProductAggregates(product.id, tx);
    await audit(actorId, "product.create", "Product", product.id, { name: data.name }, tx);
    return product.id;
  });
}

/**
 * Updates product, specifications and variants. Stock on existing variants is NOT changed here —
 * it only changes through inventory adjustments, which keep a movement history.
 * Removed variants that appear in orders are deactivated instead of deleted.
 */
export async function updateProduct(productId: string, data: ProductData, actorId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const existing = await tx.product.findUnique({ where: { id: productId }, include: { variants: { select: { id: true } } } });
    if (!existing) throw new AppError("NOT_FOUND", "Product not found.");
    await assertUnique(tx, data, productId);
    await tx.product.update({ where: { id: productId }, data: productFields(data) });

    await tx.productSpecification.deleteMany({ where: { productId } });
    if (data.specifications.length) await tx.productSpecification.createMany({ data: data.specifications.map((s, i) => ({ ...s, productId, sortOrder: i })) });

    const keepIds = new Set(data.variants.map((v) => v.id).filter(Boolean) as string[]);
    for (const v of existing.variants) {
      if (keepIds.has(v.id)) continue;
      const used = (await tx.orderItem.count({ where: { variantId: v.id } })) > 0;
      if (used) await tx.productVariant.update({ where: { id: v.id }, data: { isActive: false } });
      else {
        await tx.cartItem.deleteMany({ where: { variantId: v.id } });
        await tx.productVariant.delete({ where: { id: v.id } });
      }
    }
    const ownIds = new Set(existing.variants.map((v) => v.id));
    for (const [i, v] of data.variants.entries()) {
      if (v.id && ownIds.has(v.id)) {
        await tx.productVariant.update({ where: { id: v.id }, data: variantFields(v, i) });
      } else {
        const stock = v.trackInventory ? v.initialStock : 0;
        const created = await tx.productVariant.create({ data: { ...variantFields(v, i), productId, stockQuantity: stock } });
        if (stock > 0) await tx.inventoryMovement.create({ data: { variantId: created.id, delta: stock, balance: stock, reason: "INITIAL", actorId } });
      }
    }
    await refreshProductAggregates(productId, tx);
    await audit(actorId, "product.update", "Product", productId, { name: data.name, status: data.status }, tx);
  });
}

export async function setProductStatus(productId: string, status: "DRAFT" | "ACTIVE" | "ARCHIVED", actorId: string): Promise<void> {
  const { count } = await db.product.updateMany({ where: { id: productId }, data: { status } });
  if (!count) throw new AppError("NOT_FOUND", "Product not found.");
  await audit(actorId, `product.${status.toLowerCase()}`, "Product", productId);
}

export async function setProductFeatured(productId: string, isFeatured: boolean, actorId: string): Promise<void> {
  await db.product.update({ where: { id: productId }, data: { isFeatured } });
  await audit(actorId, "product.featured", "Product", productId, { isFeatured });
}

/** Hard delete only for products that never appeared in an order; otherwise archive. */
export async function deleteProduct(productId: string, actorId: string): Promise<"deleted" | "archived"> {
  return db.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id: productId }, select: { id: true, name: true, images: { select: { mediaId: true } } } });
    if (!product) throw new AppError("NOT_FOUND", "Product not found.");
    const ordered = await tx.orderItem.count({ where: { OR: [{ productId }, { variant: { productId } }] } });
    if (ordered > 0) {
      await tx.product.update({ where: { id: productId }, data: { status: "ARCHIVED", isFeatured: false } });
      await audit(actorId, "product.archive", "Product", productId, { reason: "has orders" }, tx);
      return "archived";
    }
    await tx.cartItem.deleteMany({ where: { variant: { productId } } });
    await tx.product.delete({ where: { id: productId } });
    await audit(actorId, "product.delete", "Product", productId, { name: product.name }, tx);
    return "deleted";
  });
}
