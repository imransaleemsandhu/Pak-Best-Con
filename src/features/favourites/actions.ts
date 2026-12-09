"use server";

import { requireCustomer } from "@/lib/auth/guards";
import { parseOrThrow, runAction, type ActionResult } from "@/lib/errors";
import { getProductsByIds, type ProductCardView } from "@/services/catalog/queries";
import { productIdSchema, wishlistIdsSchema } from "@/lib/validation/favourites";
import { mergeFavourites, toggleFavourite } from "@/services/favourites";

export async function toggleFavouriteAction(id: string): Promise<ActionResult<{ favourited: boolean }>> {
  return runAction(async () => {
    const parsed = parseOrThrow(productIdSchema, id);
    const user = await requireCustomer();
    return toggleFavourite(user.id, parsed);
  });
}

/** Called once after sign-in when the browser still holds a guest wishlist. */
export async function mergeFavouritesAction(ids: string[]): Promise<ActionResult<{ ids: string[] }>> {
  return runAction(async () => {
    const parsed = parseOrThrow(wishlistIdsSchema, ids);
    const user = await requireCustomer();
    return { ids: await mergeFavourites(user.id, parsed) };
  });
}

/** Public catalogue read for the guest wishlist page: active products only, same data as any product listing. */
export async function getWishlistProductsAction(ids: string[]): Promise<ActionResult<{ products: ProductCardView[] }>> {
  return runAction(async () => ({ products: await getProductsByIds(parseOrThrow(wishlistIdsSchema, ids)) }));
}
