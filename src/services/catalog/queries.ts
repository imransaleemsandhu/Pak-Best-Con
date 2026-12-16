import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { MeasurementKey, SizeAudience, SizeCategory, SizeSystem } from "@/lib/sizing/catalog";
import { offeredSystems } from "@/lib/sizing/product";

// ───────────── View models (plain, serialisable — safe to pass to client components) ─────────────

export interface ImageView {
  url: string;
  alt: string;
}

export interface ProductCardView {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  category: { slug: string; name: string };
  division: { slug: string; shortName: string; accentColor: string };
  /** The product's brand; `isActive` false means its brand page is hidden, so do not link to it. */
  brand: { slug: string; name: string; isActive: boolean } | null;
  image: ImageView | null;
  minPriceMinor: number | null;
  compareAtMinor: number | null;
  hasStock: boolean;
  isSamplePrice: boolean;
  isSampleData: boolean;
  variantCount: number;
  /** Set when the product can be added to cart directly from a card (single priced variant). */
  quickAddVariantId: string | null;
  quickAddSku: string | null;
}

export interface VariantView {
  id: string;
  sku: string;
  label: string;
  options: Record<string, string>;
  priceMinor: number | null;
  compareAtMinor: number | null;
  stockQuantity: number;
  trackInventory: boolean;
  available: boolean;
  lowStock: boolean;
  /** Size chart row this variant is (null for unsized products). */
  sizeRowId: string | null;
}

export interface SizingRowView {
  id: string;
  labels: Partial<Record<SizeSystem, string>>;
  measurements: Partial<Record<MeasurementKey, [number, number]>>;
}

/** Size data for the product page. Unapproved charts expose only their primary-system labels. */
export interface SizingView {
  chartId: string;
  name: string;
  category: SizeCategory;
  audience: SizeAudience;
  garmentType: string | null;
  approved: boolean;
  primarySystem: SizeSystem;
  systems: SizeSystem[];
  measurementKeys: MeasurementKey[];
  source: string | null;
  notes: string | null;
  isSampleData: boolean;
  rows: SizingRowView[];
}

export interface ProductDetailView extends ProductCardView {
  categoryId: string;
  divisionId: string;
  description: string;
  variantLabel: string | null;
  division: ProductCardView["division"] & { name: string };
  categoryTrail: { slug: string; name: string }[];
  images: ImageView[];
  specifications: { label: string; value: string }[];
  variants: VariantView[];
  sizing: SizingView | null;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: string;
}

const cardInclude = {
  category: { select: { slug: true, name: true } },
  brand: { select: { slug: true, name: true, isActive: true } },
  division: { select: { slug: true, shortName: true, accentColor: true } },
  images: { orderBy: { position: "asc" }, take: 1, include: { media: { select: { url: true } } } },
  variants: {
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, sku: true, priceMinor: true, compareAtMinor: true, stockQuantity: true, trackInventory: true },
  },
} satisfies Prisma.ProductInclude;

type CardRow = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

function toCard(p: CardRow): ProductCardView {
  const priced = p.variants.filter((v) => v.priceMinor !== null);
  const cheapest = priced.reduce<(typeof priced)[number] | null>((m, v) => (!m || v.priceMinor! < m.priceMinor! ? v : m), null);
  const single = p.variants.length === 1 ? p.variants[0] : undefined;
  const singleAvailable = single && single.priceMinor !== null && (!single.trackInventory || single.stockQuantity > 0);
  const img = p.images[0];
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    shortDescription: p.shortDescription,
    category: p.category,
    division: p.division,
    brand: p.brand,
    image: img ? { url: img.media.url, alt: img.alt } : null,
    minPriceMinor: p.minPriceMinor,
    compareAtMinor: cheapest?.compareAtMinor ?? null,
    hasStock: p.hasStock,
    isSamplePrice: p.isSamplePrice,
    isSampleData: p.isSampleData,
    variantCount: p.variants.length,
    quickAddVariantId: singleAvailable ? single.id : null,
    quickAddSku: singleAvailable ? single.sku : null,
  };
}

// ───────────── Categories & divisions ─────────────

export const getCategoryTree = cache(async () => {
  const all = await db.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, slug: true, name: true, description: true, parentId: true, imagePath: true, isDepartment: true, seoTitle: true, seoDescription: true },
  });
  const roots = all.filter((c) => !c.parentId).map((c) => ({ ...c, children: all.filter((x) => x.parentId === c.id) }));
  return { all, roots };
});

/** A category plus the ids of itself and all descendants (listing a parent shows its children's products). */
export const getCategoryBySlug = cache(async (slug: string) => {
  const { all } = await getCategoryTree();
  const category = all.find((c) => c.slug === slug);
  if (!category) return null;
  const ids = [category.id];
  for (let i = 0; i < ids.length; i++) for (const c of all) if (c.parentId === ids[i]) ids.push(c.id);
  const parent = category.parentId ? (all.find((c) => c.id === category.parentId) ?? null) : null;
  const children = all.filter((c) => c.parentId === category.id);
  return { category, parent, children, descendantIds: ids };
});

export const getDivisions = cache(() =>
  db.businessDivision.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: { where: { status: "ACTIVE" } } } } },
  }),
);

export const getDivisionBySlug = cache(async (slug: string) => {
  const division = await db.businessDivision.findFirst({
    where: { slug, isActive: true },
    include: {
      categories: {
        include: { category: { select: { id: true, slug: true, name: true, description: true, imagePath: true, isActive: true, parentId: true } } },
      },
    },
  });
  return division;
});

/** An active brand and its company, for the brand page (/brands/[slug]). */
export const getBrandBySlug = cache((slug: string) =>
  db.brand.findFirst({
    where: { slug, isActive: true },
    select: { id: true, slug: true, name: true, description: true, updatedAt: true, division: { select: { slug: true, name: true, isActive: true } } },
  }),
);

/** Active brands that have at least one published product (shop brand filter); a brand with nothing to show is left out. */
export const getShopBrands = cache(async () => {
  const rows = await db.brand.findMany({
    where: { isActive: true, products: { some: { status: "ACTIVE" } } },
    orderBy: { name: "asc" },
    select: { slug: true, name: true },
  });
  return rows;
});

// ───────────── Product listing ─────────────

import { SORTS, type SortKey } from "@/config/catalog";
export { SORTS, type SortKey };

export interface ProductQuery {
  q?: string;
  categoryIds?: string[];
  divisionSlug?: string;
  brandSlug?: string;
  minPriceMinor?: number;
  maxPriceMinor?: number;
  inStockOnly?: boolean;
  sort?: SortKey;
  page?: number;
  pageSize?: number;
}

export function buildProductWhere(query: ProductQuery): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [{ status: "ACTIVE" }];
  if (query.categoryIds?.length) and.push({ categoryId: { in: query.categoryIds } });
  if (query.divisionSlug) and.push({ division: { slug: query.divisionSlug } });
  if (query.brandSlug) and.push({ brand: { slug: query.brandSlug } });
  if (query.inStockOnly) and.push({ hasStock: true });
  if (query.minPriceMinor !== undefined) and.push({ minPriceMinor: { gte: query.minPriceMinor } });
  if (query.maxPriceMinor !== undefined) and.push({ minPriceMinor: { lte: query.maxPriceMinor } });
  const q = query.q?.trim();
  if (q) {
    const contains = { contains: q, mode: "insensitive" as const };
    and.push({
      OR: [
        { name: contains },
        { shortDescription: contains },
        { variants: { some: { sku: contains } } },
        { category: { name: contains } },
        { division: { name: contains } },
        { brand: { name: contains } },
        { specifications: { some: { value: contains } } },
      ],
    });
  }
  return { AND: and };
}

function orderBy(sort: SortKey | undefined): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "newest":
      return [{ createdAt: "desc" }, { id: "asc" }];
    case "price-asc":
      return [{ minPriceMinor: { sort: "asc", nulls: "last" } }, { name: "asc" }];
    case "price-desc":
      return [{ minPriceMinor: { sort: "desc", nulls: "last" } }, { name: "asc" }];
    case "name":
      return [{ name: "asc" }];
    default:
      return [{ isFeatured: "desc" }, { hasStock: "desc" }, { name: "asc" }];
  }
}

export async function listProducts(query: ProductQuery): Promise<{ items: ProductCardView[]; total: number; page: number; pageCount: number; pageSize: number }> {
  const pageSize = Math.min(Math.max(query.pageSize ?? 12, 1), 48);
  const where = buildProductWhere(query);
  const total = await db.product.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(query.page ?? 1, 1), pageCount);
  const rows = await db.product.findMany({ where, include: cardInclude, orderBy: orderBy(query.sort), skip: (page - 1) * pageSize, take: pageSize });
  return { items: rows.map(toCard), total, page, pageCount, pageSize };
}

export async function getFeaturedProducts(limit = 8): Promise<ProductCardView[]> {
  const rows = await db.product.findMany({
    where: { status: "ACTIVE", isFeatured: true },
    include: cardInclude,
    orderBy: [{ hasStock: "desc" }, { updatedAt: "desc" }],
    take: limit,
  });
  return rows.map(toCard);
}

/** Most recently added active products (homepage "New arrivals"), optionally skipping products already shown. */
export async function getNewestProducts(limit = 8, excludeIds: string[] = []): Promise<ProductCardView[]> {
  const rows = await db.product.findMany({
    where: { status: "ACTIVE", ...(excludeIds.length ? { id: { notIn: excludeIds } } : {}) },
    include: cardInclude,
    orderBy: [{ createdAt: "desc" }, { name: "asc" }],
    take: limit,
  });
  return rows.map(toCard);
}

export async function getProductsByIds(ids: string[]): Promise<ProductCardView[]> {
  if (!ids.length) return [];
  const rows = await db.product.findMany({ where: { id: { in: ids }, status: "ACTIVE" }, include: cardInclude });
  const byId = new Map(rows.map((r) => [r.id, toCard(r)]));
  return ids.map((id) => byId.get(id)).filter((x): x is ProductCardView => Boolean(x));
}

export async function getProductsForDivision(divisionId: string, limit = 8): Promise<ProductCardView[]> {
  const rows = await db.product.findMany({
    where: { status: "ACTIVE", divisionId },
    include: cardInclude,
    orderBy: [{ isFeatured: "desc" }, { hasStock: "desc" }, { name: "asc" }],
    take: limit,
  });
  return rows.map(toCard);
}

/** Products in categories linked to a division but owned by another division (e.g. PGRs on the Rizeem page). */
export async function getRelatedGroupProducts(divisionId: string, categoryIds: string[], limit = 8): Promise<ProductCardView[]> {
  if (!categoryIds.length) return [];
  const rows = await db.product.findMany({
    where: { status: "ACTIVE", divisionId: { not: divisionId }, categoryId: { in: categoryIds } },
    include: cardInclude,
    orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
    take: limit,
  });
  return rows.map(toCard);
}

export async function getRelatedProducts(productId: string, categoryId: string, divisionId: string, limit = 4): Promise<ProductCardView[]> {
  const rows = await db.product.findMany({
    where: { status: "ACTIVE", id: { not: productId }, OR: [{ categoryId }, { divisionId }] },
    include: cardInclude,
    orderBy: [{ isFeatured: "desc" }, { hasStock: "desc" }],
    take: limit * 2,
  });
  // Prefer same category, then same division.
  return rows
    .sort((a, b) => Number(b.categoryId === categoryId) - Number(a.categoryId === categoryId))
    .slice(0, limit)
    .map(toCard);
}

// ───────────── Product detail ─────────────

export const getProductBySlug = cache(async (slug: string): Promise<ProductDetailView | null> => {
  const p = await db.product.findFirst({
    where: { slug, status: "ACTIVE" },
    include: {
      ...cardInclude,
      division: { select: { slug: true, shortName: true, accentColor: true, name: true } },
      images: { orderBy: { position: "asc" }, include: { media: { select: { url: true } } } },
      specifications: { orderBy: { sortOrder: "asc" }, select: { label: true, value: true } },
      variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
      sizeChart: { include: { rows: { orderBy: { sortOrder: "asc" }, include: { labels: true, measurements: true } } } },
    },
  });
  if (!p) return null;
  const chart = p.sizeChart;
  const usedRows = new Set(p.variants.map((v) => v.sizeChartRowId).filter(Boolean));
  const approved = chart?.status === "APPROVED";
  const sizing: SizingView | null = chart
    ? {
        chartId: chart.id,
        name: chart.name,
        category: chart.category,
        audience: chart.audience,
        garmentType: chart.garmentType,
        approved,
        primarySystem: chart.primarySystem,
        systems: approved ? offeredSystems(chart.systems, p.sizeSystems) : [chart.primarySystem],
        measurementKeys: approved ? (chart.measurementKeys as MeasurementKey[]) : [],
        source: approved ? chart.source : null,
        notes: approved ? chart.notes : null,
        isSampleData: chart.isSampleData,
        rows: chart.rows
          .filter((r) => usedRows.has(r.id))
          .map((r) => ({
            id: r.id,
            labels: Object.fromEntries(r.labels.filter((l) => approved || l.system === chart.primarySystem).map((l) => [l.system, l.label])),
            measurements: approved ? Object.fromEntries(r.measurements.map((m) => [m.key, [m.minMm, m.maxMm]])) : {},
          })),
      }
    : null;
  const card = toCard(p as unknown as CardRow);
  const cat = await getCategoryBySlug(p.category.slug);
  const trail = [cat?.parent, cat?.category].filter(Boolean).map((c) => ({ slug: c!.slug, name: c!.name }));
  return {
    ...card,
    categoryId: p.categoryId,
    divisionId: p.divisionId,
    description: p.description,
    variantLabel: p.variantLabel,
    brand: p.brand,
    division: p.division,
    categoryTrail: trail,
    images: p.images.map((i) => ({ url: i.media.url, alt: i.alt })),
    specifications: p.specifications,
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      label: v.label,
      options: (v.options ?? {}) as Record<string, string>,
      priceMinor: v.priceMinor,
      compareAtMinor: v.compareAtMinor,
      stockQuantity: v.stockQuantity,
      trackInventory: v.trackInventory,
      available: v.priceMinor !== null && (!v.trackInventory || v.stockQuantity > 0),
      lowStock: v.trackInventory && v.stockQuantity > 0 && v.stockQuantity <= v.lowStockThreshold,
      sizeRowId: chart ? v.sizeChartRowId : null,
    })),
    sizing,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    updatedAt: p.updatedAt.toISOString(),
  };
});

/** Lightweight search for the search overlay. */
export async function quickSearch(q: string, limit = 6) {
  const where = buildProductWhere({ q });
  const rows = await db.product.findMany({ where, include: cardInclude, orderBy: [{ isFeatured: "desc" }, { name: "asc" }], take: limit });
  const total = await db.product.count({ where });
  return { items: rows.map(toCard), total };
}

export function countActiveProducts(): Promise<number> {
  return db.product.count({ where: { status: "ACTIVE" } });
}

/** Active product counts per category id (direct children only; callers roll up). */
export async function getCategoryProductCounts(): Promise<Map<string, number>> {
  const rows = await db.product.groupBy({ by: ["categoryId"], where: { status: "ACTIVE" }, _count: { _all: true } });
  return new Map(rows.map((r) => [r.categoryId, r._count._all]));
}

export async function getFavouriteProductIds(userId: string): Promise<string[]> {
  const rows = await db.favourite.findMany({ where: { userId }, select: { productId: true } });
  return rows.map((r) => r.productId);
}

export async function getSitemapEntries() {
  const [products, categories, divisions, brands] = await Promise.all([
    db.product.findMany({ where: { status: "ACTIVE" }, select: { slug: true, updatedAt: true } }),
    db.category.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    db.businessDivision.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    db.brand.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
  ]);
  return { products, categories, divisions, brands };
}

/**
 * Homepage "shop by department" tabs: up to `perTab` products for each department (its own and its sub-categories'
 * products), featured first. One bounded query per department (≤ 6 departments).
 */
export async function getDepartmentShowcase(departments: { slug: string; name: string; categoryIds: string[] }[], perTab = 4) {
  const tabs = await Promise.all(
    departments.map(async (d) => ({ slug: d.slug, name: d.name, products: (await listProducts({ categoryIds: d.categoryIds, pageSize: perTab })).items })),
  );
  return tabs.filter((t) => t.products.length > 0);
}

/** Name and link data for a fixed list of products (homepage crop goals), in the given order; inactive ones are dropped. */
export async function getProductLinks(slugs: string[]): Promise<{ slug: string; name: string }[]> {
  if (!slugs.length) return [];
  const rows = await db.product.findMany({ where: { slug: { in: slugs }, status: "ACTIVE" }, select: { slug: true, name: true } });
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  return slugs.map((s) => bySlug.get(s)).filter((r): r is { slug: string; name: string } => Boolean(r));
}
