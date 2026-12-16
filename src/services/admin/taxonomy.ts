import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { brandInputSchema, categoryInputSchema, divisionInputSchema } from "@/lib/validation/admin";
import { audit } from "@/services/audit";

type CategoryData = z.output<typeof categoryInputSchema>;
type BrandData = z.output<typeof brandInputSchema>;
type DivisionData = z.output<typeof divisionInputSchema>;

// ───────────── Categories ─────────────

export function listAdminCategories() {
  return db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true, children: true } }, divisions: { select: { divisionId: true } } },
  });
}

async function assertNoCycle(categoryId: string, parentId: string | null) {
  let current = parentId;
  for (let depth = 0; current && depth < 20; depth++) {
    if (current === categoryId) throw new AppError("VALIDATION", "A category cannot be placed inside itself.", { parentId: ["Invalid parent"] });
    current = (await db.category.findUnique({ where: { id: current }, select: { parentId: true } }))?.parentId ?? null;
  }
}

export async function saveCategory(data: CategoryData, actorId: string, id?: string): Promise<string> {
  const slugTaken = await db.category.findFirst({ where: { slug: data.slug, id: id ? { not: id } : undefined }, select: { id: true } });
  if (slugTaken) throw new AppError("CONFLICT", "Slug already in use.", { slug: ["Slug already in use"] });
  if (data.parentId && !(await db.category.count({ where: { id: data.parentId } }))) throw new AppError("VALIDATION", "Parent category not found.");
  if (id) await assertNoCycle(id, data.parentId);
  const { divisionIds, ...fields } = data;
  const result = await db.$transaction(async (tx) => {
    const cat = id ? await tx.category.update({ where: { id }, data: fields }) : await tx.category.create({ data: fields });
    await tx.categoryDivision.deleteMany({ where: { categoryId: cat.id } });
    if (divisionIds.length) await tx.categoryDivision.createMany({ data: divisionIds.map((divisionId) => ({ categoryId: cat.id, divisionId })), skipDuplicates: true });
    return cat.id;
  });
  await audit(actorId, id ? "category.update" : "category.create", "Category", result, { name: data.name });
  return result;
}

export async function deleteCategory(id: string, actorId: string): Promise<void> {
  const cat = await db.category.findUnique({ where: { id }, include: { _count: { select: { products: true, children: true } } } });
  if (!cat) throw new AppError("NOT_FOUND", "Category not found.");
  if (cat._count.products > 0) throw new AppError("CONFLICT", `This category has ${cat._count.products} product(s). Move them or deactivate the category instead.`);
  if (cat._count.children > 0) throw new AppError("CONFLICT", "This category has sub-categories. Move or delete them first.");
  await db.category.delete({ where: { id } });
  await audit(actorId, "category.delete", "Category", id, { name: cat.name });
}

export async function moveCategory(id: string, direction: "up" | "down", actorId: string): Promise<void> {
  const cat = await db.category.findUnique({ where: { id } });
  if (!cat) throw new AppError("NOT_FOUND", "Category not found.");
  const siblings = await db.category.findMany({ where: { parentId: cat.parentId }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true } });
  const i = siblings.findIndex((s) => s.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= siblings.length) return;
  [siblings[i], siblings[j]] = [siblings[j]!, siblings[i]!];
  await db.$transaction(siblings.map((s, k) => db.category.update({ where: { id: s.id }, data: { sortOrder: k + 1 } })));
  await audit(actorId, "category.reorder", "Category", id, { direction });
}

// ───────────── Brands ─────────────

export function listAdminBrands() {
  return db.brand.findMany({ orderBy: { name: "asc" }, include: { division: { select: { name: true } }, _count: { select: { products: true } } } });
}

export async function saveBrand(data: BrandData, actorId: string, id?: string): Promise<string> {
  const slugTaken = await db.brand.findFirst({ where: { slug: data.slug, id: id ? { not: id } : undefined }, select: { id: true } });
  if (slugTaken) throw new AppError("CONFLICT", "Slug already in use.", { slug: ["Slug already in use"] });
  // One brand per name: "Momin Esa" and "momin esa" are the same brand (names that differ by letters, such as the
  // separate denim brand "Momin Essa", are allowed).
  const nameTaken = await db.brand.findFirst({ where: { name: { equals: data.name.trim(), mode: "insensitive" }, id: id ? { not: id } : undefined }, select: { id: true } });
  if (nameTaken) throw new AppError("CONFLICT", "A brand with this name already exists.", { name: ["A brand with this name already exists"] });
  const brand = id ? await db.brand.update({ where: { id }, data }) : await db.brand.create({ data });
  await audit(actorId, id ? "brand.update" : "brand.create", "Brand", brand.id, { name: data.name });
  return brand.id;
}

export async function deleteBrand(id: string, actorId: string): Promise<void> {
  const brand = await db.brand.findUnique({ where: { id }, include: { _count: { select: { products: true } } } });
  if (!brand) throw new AppError("NOT_FOUND", "Brand not found.");
  if (brand._count.products > 0) throw new AppError("CONFLICT", `This brand is used by ${brand._count.products} product(s). Deactivate it instead.`);
  await db.brand.delete({ where: { id } });
  await audit(actorId, "brand.delete", "Brand", id, { name: brand.name });
}

// ───────────── Divisions (content) ─────────────

export function listAdminDivisions() {
  return db.businessDivision.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } });
}

export async function updateDivision(id: string, data: DivisionData, actorId: string): Promise<void> {
  const { count } = await db.businessDivision.updateMany({ where: { id }, data });
  if (!count) throw new AppError("NOT_FOUND", "Company not found.");
  await audit(actorId, "division.update", "BusinessDivision", id, { name: data.name });
}
