import "server-only";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { WISHLIST_MAX } from "@/lib/validation/favourites";

export async function toggleFavourite(userId: string, productId: string): Promise<{ favourited: boolean }> {
  const key = { userId_productId: { userId, productId } };
  if (await db.favourite.findUnique({ where: key })) {
    await db.favourite.delete({ where: key });
    return { favourited: false };
  }
  if (!(await db.product.count({ where: { id: productId, status: "ACTIVE" } }))) throw new AppError("NOT_FOUND", "Product not found.");
  await db.favourite.create({ data: { userId, productId } });
  return { favourited: true };
}

/**
 * Merge a guest wishlist (product ids kept in the browser) into the customer's saved favourites.
 * Unknown or inactive products are ignored; existing favourites are kept. Returns the full saved id list.
 */
export async function mergeFavourites(userId: string, productIds: string[]): Promise<string[]> {
  const unique = [...new Set(productIds)].slice(0, WISHLIST_MAX);
  if (unique.length) {
    const active = await db.product.findMany({ where: { id: { in: unique }, status: "ACTIVE" }, select: { id: true } });
    if (active.length) await db.favourite.createMany({ data: active.map((p) => ({ userId, productId: p.id })), skipDuplicates: true });
  }
  const rows = await db.favourite.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, select: { productId: true } });
  return rows.map((r) => r.productId);
}
