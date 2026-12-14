import { z } from "zod";
import { toMinor } from "@/lib/money";
import { SIZE_SYSTEMS } from "@/lib/sizing/catalog";

const text = (max: number) => z.string().trim().max(max, `Must be ${max} characters or fewer`);
const optional = (max: number) =>
  text(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug is too short")
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only");

/** Money entered by staff in rupees ("1,250.50") → integer paisa. Empty → null (price on request). */
export const rupeesSchema = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((v, ctx) => {
    if (v === null || v === undefined || String(v).trim() === "") return null;
    const s = String(v).replace(/,/g, "").trim();
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(s)) {
      ctx.addIssue({ code: "custom", message: "Enter an amount in rupees, e.g. 1250 or 1250.50" });
      return z.NEVER;
    }
    return toMinor(s);
  });

const idSchema = z.string().min(1).max(40);

/** Site-relative image path (/images/…, /uploads/…) or an https URL — nothing else. */
export const imagePathSchema = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^\/(images|uploads)\/[A-Za-z0-9/_.-]+$/.test(v) || /^https:\/\/[^\s"'<>]+$/.test(v), "Use a path under /images/ or /uploads/, or an https:// URL")
  .refine((v) => !v.includes(".."), "Invalid path")
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional()
  .transform((v) => v ?? null);

export const variantInputSchema = z
  .object({
    id: idSchema.optional(),
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .min(2, "SKU is required")
      .max(60)
      .regex(/^[A-Z0-9][A-Z0-9._/-]*$/, "Letters, numbers, dot, dash, slash only"),
    label: text(80).min(1, "Label is required"),
    options: z.array(z.object({ key: text(30).min(1), value: text(60).min(1) })).max(4).default([]),
    price: rupeesSchema,
    compareAt: rupeesSchema,
    trackInventory: z.boolean().default(true),
    lowStockThreshold: z.coerce.number().int().min(0).max(100_000).default(5),
    initialStock: z.coerce.number().int().min(0).max(1_000_000).default(0),
    isActive: z.boolean().default(true),
    /** Row of the product's size chart this variant is. Null for unsized products. */
    sizeChartRowId: z
      .string()
      .max(60)
      .nullish()
      .transform((v) => (v ? v : null)),
  })
  .refine((v) => v.compareAt === null || (v.price !== null && v.compareAt > v.price), { path: ["compareAt"], message: "Compare-at price must be higher than the price" });

export const productInputSchema = z.object({
  name: text(160).min(2, "Name is required"),
  slug: slugSchema,
  shortDescription: text(300).min(1, "Add a short description"),
  description: text(10_000).default(""),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  isFeatured: z.boolean().default(false),
  isSampleData: z.boolean().default(false),
  isSamplePrice: z.boolean().default(false),
  variantLabel: optional(40),
  categoryId: idSchema,
  divisionId: idSchema,
  brandId: z
    .string()
    .max(40)
    .transform((v) => (v === "" || v === "none" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  seoTitle: optional(70),
  seoDescription: optional(170),
  /** Size chart (null = no sizes) and the systems offered on this product (empty = all of the chart's systems). */
  sizeChartId: z
    .string()
    .max(40)
    .nullish()
    .transform((v) => (v && v !== "none" ? v : null)),
  sizeSystems: z.array(z.enum(SIZE_SYSTEMS)).max(SIZE_SYSTEMS.length).default([]),
  specifications: z.array(z.object({ label: text(60).min(1, "Label required"), value: text(300).min(1, "Value required") })).max(40).default([]),
  variants: z.array(variantInputSchema).min(1, "Add at least one variant").max(100),
});
export type ProductInput = z.input<typeof productInputSchema>;
export type ProductData = z.output<typeof productInputSchema>;

export const categoryInputSchema = z.object({
  name: text(80).min(2, "Name is required"),
  slug: slugSchema,
  description: optional(400),
  parentId: z
    .string()
    .max(40)
    .transform((v) => (v === "" || v === "none" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  imagePath: imagePathSchema,
  sortOrder: z.coerce.number().int().min(0).max(10_000).default(0),
  isActive: z.boolean().default(true),
  isDepartment: z.boolean().default(false),
  seoTitle: optional(70),
  seoDescription: optional(170),
  divisionIds: z.array(idSchema).max(20).default([]),
});
export type CategoryInput = z.input<typeof categoryInputSchema>;

export const brandInputSchema = z.object({
  name: text(80).min(2, "Name is required"),
  slug: slugSchema,
  description: optional(400),
  divisionId: z
    .string()
    .max(40)
    .transform((v) => (v === "" || v === "none" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  isActive: z.boolean().default(true),
});
export type BrandInput = z.input<typeof brandInputSchema>;

export const stockAdjustmentSchema = z.object({
  variantId: idSchema,
  mode: z.enum(["delta", "set"]),
  amount: z.coerce.number().int().min(-1_000_000).max(1_000_000),
  reason: z.enum(["ADJUSTMENT", "RETURN"]).default("ADJUSTMENT"),
  note: optional(200),
});

export const orderStatusSchema = z.object({
  orderId: idSchema,
  status: z.enum(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]),
  note: optional(500),
});

export const orderMetaSchema = z.object({
  orderId: idSchema,
  trackingCarrier: optional(60),
  trackingNumber: optional(80),
  internalNotes: optional(2000),
});

export const divisionInputSchema = z.object({
  name: text(120).min(2),
  shortName: text(40).min(2),
  tagline: text(200).min(2),
  description: text(4000).min(10),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #0A7A43"),
  location: optional(240),
  heroImage: imagePathSchema,
  services: z.array(text(120).min(1)).max(12).default([]),
  isSampleData: z.boolean().default(false),
  isActive: z.boolean().default(true),
});
export type DivisionInput = z.input<typeof divisionInputSchema>;
