"use server";

import { z } from "zod";
import { parseOrThrow, runAction, type ActionResult } from "@/lib/errors";
import { SIZE_SYSTEMS } from "@/lib/sizing/catalog";
import { quantitySchema } from "@/lib/validation/common";
import { addToCart, changeCartVariant, getCart, removeCartItem, setCartQuantity, type CartView } from "@/services/cart";

const idSchema = z.string().min(1).max(40);

export async function getCartAction(): Promise<ActionResult<CartView>> {
  return runAction(() => getCart());
}

export async function addToCartAction(variantId: string, quantity: number, sizeSystem?: string | null): Promise<ActionResult<{ cart: CartView; adjusted: boolean }>> {
  return runAction(async () => {
    const input = parseOrThrow(z.object({ variantId: idSchema, quantity: quantitySchema, sizeSystem: z.enum(SIZE_SYSTEMS).nullish() }), { variantId, quantity, sizeSystem });
    return addToCart(input.variantId, input.quantity, input.sizeSystem);
  });
}

export async function setCartQuantityAction(itemId: string, quantity: number): Promise<ActionResult<{ cart: CartView; adjusted: boolean }>> {
  return runAction(async () => {
    const input = parseOrThrow(z.object({ itemId: idSchema, quantity: z.coerce.number().int().min(0).max(999) }), { itemId, quantity });
    return setCartQuantity(input.itemId, input.quantity);
  });
}

export async function changeCartVariantAction(itemId: string, variantId: string): Promise<ActionResult<CartView>> {
  return runAction(async () => {
    const input = parseOrThrow(z.object({ itemId: idSchema, variantId: idSchema }), { itemId, variantId });
    return changeCartVariant(input.itemId, input.variantId);
  });
}

export async function removeCartItemAction(itemId: string): Promise<ActionResult<CartView>> {
  return runAction(async () => removeCartItem(parseOrThrow(idSchema, itemId)));
}
