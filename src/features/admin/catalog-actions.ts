"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth/guards";
import { AppError, parseOrThrow, runAction, type ActionResult } from "@/lib/errors";
import { LIMITS, rateLimitShared } from "@/lib/rate-limit";
import { brandInputSchema, categoryInputSchema, divisionInputSchema, productInputSchema, stockAdjustmentSchema } from "@/lib/validation/admin";
import { adjustStock } from "@/services/admin/inventory";
import { addProductImages, deleteMedia, storeImage, removeProductImage, reorderProductImages, replaceProductImage, updateImageAlt } from "@/services/admin/media";
import { createProduct, deleteProduct, setProductFeatured, setProductStatus, updateProduct } from "@/services/admin/products";
import { deleteBrand, deleteCategory, moveCategory, saveBrand, saveCategory, updateDivision } from "@/services/admin/taxonomy";

const id = z.string().min(1).max(40);

/** Storefront pages that show catalogue data. */
function revalidateCatalog() {
  revalidatePath("/", "layout");
}

// ───────────── Products ─────────────

export async function saveProductAction(input: unknown, productId?: string): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireStaff("products:write");
    const data = parseOrThrow(productInputSchema, input);
    const savedId = productId ? (await updateProduct(parseOrThrow(id, productId), data, user.id), productId) : await createProduct(data, user.id);
    revalidateCatalog();
    return { id: savedId };
  }, "Product saved.");
}

export async function setProductStatusAction(productId: string, status: "DRAFT" | "ACTIVE" | "ARCHIVED"): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("products:write");
    await setProductStatus(parseOrThrow(id, productId), parseOrThrow(z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]), status), user.id);
    revalidateCatalog();
    return null;
  }, status === "ACTIVE" ? "Product published." : status === "ARCHIVED" ? "Product archived." : "Product moved to drafts.");
}

export async function setProductFeaturedAction(productId: string, featured: boolean): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("products:write");
    await setProductFeatured(parseOrThrow(id, productId), Boolean(featured), user.id);
    revalidateCatalog();
    return null;
  });
}

export async function deleteProductAction(productId: string): Promise<ActionResult<{ result: "deleted" | "archived" }>> {
  return runAction(async () => {
    const user = await requireStaff("products:write");
    const result = await deleteProduct(parseOrThrow(id, productId), user.id);
    revalidateCatalog();
    return { result };
  });
}

// ───────────── Product images ─────────────

async function filesFrom(form: FormData, field: string): Promise<{ buf: Buffer; alt: string }[]> {
  const files = form.getAll(field).filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) throw new AppError("VALIDATION", "Choose at least one image.");
  if (files.length > 12) throw new AppError("VALIDATION", "Upload up to 12 images at a time.");
  const alt = String(form.get("alt") ?? "").trim().slice(0, 160);
  return Promise.all(files.map(async (f) => ({ buf: Buffer.from(await f.arrayBuffer()), alt })));
}

export async function uploadProductImagesAction(productId: string, form: FormData): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("media:write");
    if (!(await rateLimitShared(`upload:${user.id}`, LIMITS.upload.limit, LIMITS.upload.windowMs)).allowed) throw new AppError("RATE_LIMITED", "Too many uploads. Please wait a few minutes.");
    await addProductImages(parseOrThrow(id, productId), await filesFrom(form, "files"), user.id);
    revalidateCatalog();
    return null;
  }, "Images uploaded.");
}

export async function replaceProductImageAction(imageId: string, form: FormData): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("media:write");
    const [file] = await filesFrom(form, "file");
    await replaceProductImage(parseOrThrow(id, imageId), file!.buf, user.id);
    revalidateCatalog();
    return null;
  }, "Image replaced.");
}

export async function removeProductImageAction(imageId: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("media:write");
    await removeProductImage(parseOrThrow(id, imageId), user.id);
    revalidateCatalog();
    return null;
  }, "Image removed.");
}

export async function reorderProductImagesAction(productId: string, orderedIds: string[]): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("media:write");
    await reorderProductImages(parseOrThrow(id, productId), parseOrThrow(z.array(id).max(12), orderedIds), user.id);
    revalidateCatalog();
    return null;
  });
}

export async function updateImageAltAction(imageId: string, alt: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("media:write");
    await updateImageAlt(parseOrThrow(id, imageId), parseOrThrow(z.string().trim().min(1).max(160), alt), user.id);
    revalidateCatalog();
    return null;
  }, "Alt text saved.");
}

export async function deleteMediaAction(mediaId: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("media:write");
    await deleteMedia(parseOrThrow(id, mediaId), user.id);
    revalidatePath("/admin/media");
    return null;
  }, "File deleted.");
}

// ───────────── Inventory ─────────────

export async function adjustStockAction(input: unknown): Promise<ActionResult<{ balance: number }>> {
  return runAction(async () => {
    const user = await requireStaff("inventory:write");
    const data = parseOrThrow(stockAdjustmentSchema, input);
    const balance = await adjustStock({ ...data, actorId: user.id });
    revalidateCatalog();
    return { balance };
  }, "Stock updated.");
}

// ───────────── Categories, brands, divisions ─────────────

export async function saveCategoryAction(input: unknown, categoryId?: string): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireStaff("categories:write");
    const saved = await saveCategory(parseOrThrow(categoryInputSchema, input), user.id, categoryId ? parseOrThrow(id, categoryId) : undefined);
    revalidateCatalog();
    return { id: saved };
  }, "Category saved.");
}

export async function deleteCategoryAction(categoryId: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("categories:write");
    await deleteCategory(parseOrThrow(id, categoryId), user.id);
    revalidateCatalog();
    return null;
  }, "Category deleted.");
}

export async function moveCategoryAction(categoryId: string, direction: "up" | "down"): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("categories:write");
    await moveCategory(parseOrThrow(id, categoryId), parseOrThrow(z.enum(["up", "down"]), direction), user.id);
    revalidateCatalog();
    return null;
  });
}

export async function saveBrandAction(input: unknown, brandId?: string): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireStaff("brands:write");
    const saved = await saveBrand(parseOrThrow(brandInputSchema, input), user.id, brandId ? parseOrThrow(id, brandId) : undefined);
    revalidateCatalog();
    return { id: saved };
  }, "Brand saved.");
}

export async function deleteBrandAction(brandId: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("brands:write");
    await deleteBrand(parseOrThrow(id, brandId), user.id);
    revalidateCatalog();
    return null;
  }, "Brand deleted.");
}

export async function updateDivisionAction(divisionId: string, input: unknown): Promise<ActionResult<null>> {
  return runAction(async () => {
    const user = await requireStaff("content:write");
    await updateDivision(parseOrThrow(id, divisionId), parseOrThrow(divisionInputSchema, input), user.id);
    revalidateCatalog();
    return null;
  }, "Company page saved.");
}

/** Upload a standalone image (category/content); returns its public URL for use in a form field. */
export async function uploadStandaloneImageAction(folder: "categories" | "content", form: FormData): Promise<ActionResult<{ url: string }>> {
  return runAction(async () => {
    const user = await requireStaff("media:write");
    if (!(await rateLimitShared(`upload:${user.id}`, LIMITS.upload.limit, LIMITS.upload.windowMs)).allowed) throw new AppError("RATE_LIMITED", "Too many uploads. Please wait a few minutes.");
    const [file] = await filesFrom(form, "file");
    const media = await storeImage(file!.buf, parseOrThrow(z.enum(["categories", "content"]), folder), file!.alt || null, user.id);
    return { url: media.url };
  }, "Image uploaded.");
}
