import { z } from "zod";

/** Upper bound for a wishlist, shared by the guest (browser) list, the merge on sign-in and the server. */
export const WISHLIST_MAX = 100;

export const productIdSchema = z.string().min(1).max(40);
export const wishlistIdsSchema = z.array(productIdSchema).max(WISHLIST_MAX);
