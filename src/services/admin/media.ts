import "server-only";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { storage } from "@/lib/storage";
import { processUpload } from "@/lib/storage/images";
import { audit } from "@/services/audit";

const MAX_IMAGES_PER_PRODUCT = 12;

/** Validate, re-encode and store an image; returns the MediaAsset id. */
export async function storeImage(file: Buffer, folder: "products" | "categories" | "content", alt: string | null, actorId: string): Promise<{ id: string; url: string }> {
  const img = await processUpload(file, folder);
  const driver = storage();
  const { url } = await driver.put(img.key, img.body, img.contentType);
  const media = await db.mediaAsset.create({
    data: { storageKey: img.key, driver: driver.kind, url, mimeType: img.contentType, bytes: img.bytes, width: img.width, height: img.height, alt },
  });
  await audit(actorId, "media.upload", "MediaAsset", media.id, { bytes: img.bytes, folder });
  return { id: media.id, url };
}

/** Remove a media asset and its stored file once nothing references it. Static (bundled) assets are never deleted from disk. */
async function deleteMediaIfUnused(mediaId: string): Promise<void> {
  const media = await db.mediaAsset.findUnique({ where: { id: mediaId }, include: { _count: { select: { images: true } } } });
  if (!media || media._count.images > 0) return;
  if (media.driver !== "STATIC") await storage().delete(media.storageKey).catch(() => undefined);
  await db.mediaAsset.delete({ where: { id: media.id } });
}

export async function addProductImages(productId: string, files: { buf: Buffer; alt: string }[], actorId: string): Promise<void> {
  const product = await db.product.findUnique({ where: { id: productId }, select: { id: true, name: true, _count: { select: { images: true } } } });
  if (!product) throw new AppError("NOT_FOUND", "Product not found.");
  if (product._count.images + files.length > MAX_IMAGES_PER_PRODUCT) throw new AppError("VALIDATION", `A product can have up to ${MAX_IMAGES_PER_PRODUCT} images.`);
  let position = product._count.images;
  for (const f of files) {
    const media = await storeImage(f.buf, "products", f.alt || product.name, actorId);
    await db.productImage.create({ data: { productId, mediaId: media.id, alt: f.alt || product.name, position: position++ } });
  }
  await audit(actorId, "product.images.add", "Product", productId, { count: files.length });
}

export async function replaceProductImage(imageId: string, buf: Buffer, actorId: string): Promise<void> {
  const image = await db.productImage.findUnique({ where: { id: imageId } });
  if (!image) throw new AppError("NOT_FOUND", "Image not found.");
  const media = await storeImage(buf, "products", image.alt, actorId);
  await db.productImage.update({ where: { id: imageId }, data: { mediaId: media.id } });
  await deleteMediaIfUnused(image.mediaId);
  await audit(actorId, "product.images.replace", "Product", image.productId, { imageId });
}

export async function removeProductImage(imageId: string, actorId: string): Promise<void> {
  const image = await db.productImage.findUnique({ where: { id: imageId } });
  if (!image) throw new AppError("NOT_FOUND", "Image not found.");
  await db.productImage.delete({ where: { id: imageId } });
  // Close the gap in positions.
  const rest = await db.productImage.findMany({ where: { productId: image.productId }, orderBy: { position: "asc" }, select: { id: true } });
  await db.$transaction(rest.map((r, i) => db.productImage.update({ where: { id: r.id }, data: { position: i } })));
  await deleteMediaIfUnused(image.mediaId);
  await audit(actorId, "product.images.remove", "Product", image.productId, { imageId });
}

export async function reorderProductImages(productId: string, orderedIds: string[], actorId: string): Promise<void> {
  const images = await db.productImage.findMany({ where: { productId }, select: { id: true } });
  const own = new Set(images.map((i) => i.id));
  if (orderedIds.length !== own.size || !orderedIds.every((id) => own.has(id))) throw new AppError("VALIDATION", "Image list is out of date. Please refresh.");
  await db.$transaction(orderedIds.map((id, i) => db.productImage.update({ where: { id }, data: { position: i } })));
  await audit(actorId, "product.images.reorder", "Product", productId);
}

export async function updateImageAlt(imageId: string, alt: string, actorId: string): Promise<void> {
  const image = await db.productImage.update({ where: { id: imageId }, data: { alt } }).catch(() => null);
  if (!image) throw new AppError("NOT_FOUND", "Image not found.");
  await audit(actorId, "product.images.alt", "Product", image.productId, { imageId });
}

export async function listMedia(page = 1) {
  const pageSize = 30;
  const total = await db.mediaAsset.count();
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const p = Math.min(Math.max(page, 1), pageCount);
  const items = await db.mediaAsset.findMany({
    orderBy: { createdAt: "desc" },
    skip: (p - 1) * pageSize,
    take: pageSize,
    include: { images: { select: { product: { select: { id: true, name: true } } } } },
  });
  return { items, total, page: p, pageCount };
}

export async function deleteMedia(mediaId: string, actorId: string): Promise<void> {
  const media = await db.mediaAsset.findUnique({ where: { id: mediaId }, include: { _count: { select: { images: true } } } });
  if (!media) throw new AppError("NOT_FOUND", "File not found.");
  if (media._count.images > 0) throw new AppError("CONFLICT", "This image is used by a product. Remove it from the product first.");
  if (media.driver === "STATIC") throw new AppError("CONFLICT", "Bundled catalogue images cannot be deleted here.");
  await deleteMediaIfUnused(mediaId);
  await audit(actorId, "media.delete", "MediaAsset", mediaId);
}
