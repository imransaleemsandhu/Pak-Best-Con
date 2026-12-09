import "server-only";
import { cookies } from "next/headers";
import { db, type Tx } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { getCustomerSession } from "@/lib/auth/session";
import { multiply, sum } from "@/lib/money";

export const CART_COOKIE = "pbc_cart";
const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 60; // 60 days
export const MAX_LINE_QUANTITY = 999;
export const MAX_CART_LINES = 50;

export interface CartLineView {
  id: string;
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  sku: string;
  variantLabel: string;
  imageUrl: string | null;
  imageAlt: string;
  unitPriceMinor: number | null;
  quantity: number;
  lineTotalMinor: number;
  availableQuantity: number | null; // null = not tracked
  issue: "UNAVAILABLE" | "INSUFFICIENT_STOCK" | "PRICE_ON_REQUEST" | null;
  variants: { id: string; label: string; available: boolean }[];
}

export interface CartView {
  id: string | null;
  lines: CartLineView[];
  itemCount: number;
  subtotalMinor: number;
  hasUnpricedItems: boolean;
  hasIssues: boolean;
}

export const EMPTY_CART: CartView = { id: null, lines: [], itemCount: 0, subtotalMinor: 0, hasUnpricedItems: false, hasIssues: false };

async function findCartId(): Promise<string | null> {
  const user = await getCustomerSession();
  if (user) {
    const cart = await db.cart.findUnique({ where: { userId: user.id }, select: { id: true } });
    return cart?.id ?? null;
  }
  const token = (await cookies()).get(CART_COOKIE)?.value;
  if (!token) return null;
  const cart = await db.cart.findUnique({ where: { tokenHash: hashToken(token) }, select: { id: true } });
  return cart?.id ?? null;
}

/** Find or create the cart for the current visitor. Only call from Server Actions / Route Handlers. */
async function ensureCartId(): Promise<string> {
  const user = await getCustomerSession();
  if (user) {
    const cart = await db.cart.upsert({ where: { userId: user.id }, create: { userId: user.id }, update: {}, select: { id: true } });
    return cart.id;
  }
  const jar = await cookies();
  const existing = jar.get(CART_COOKIE)?.value;
  if (existing) {
    const cart = await db.cart.findUnique({ where: { tokenHash: hashToken(existing) }, select: { id: true } });
    if (cart) return cart.id;
  }
  const token = generateToken();
  const cart = await db.cart.create({ data: { tokenHash: hashToken(token) }, select: { id: true } });
  jar.set(CART_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_COOKIE_MAX_AGE,
  });
  return cart.id;
}

export async function loadCart(cartId: string, client: Tx | typeof db = db): Promise<CartView> {
  const items = await client.cartItem.findMany({
    where: { cartId },
    orderBy: { createdAt: "asc" },
    include: {
      variant: {
        include: {
          product: {
            select: {
              id: true,
              slug: true,
              name: true,
              status: true,
              images: { orderBy: { position: "asc" }, take: 1, select: { alt: true, media: { select: { url: true } } } },
              variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { id: true, label: true, priceMinor: true, stockQuantity: true, trackInventory: true } },
            },
          },
        },
      },
    },
  });
  const lines: CartLineView[] = items.map((item) => {
    const v = item.variant;
    const p = v.product;
    const sellable = v.isActive && p.status === "ACTIVE";
    const available = v.trackInventory ? v.stockQuantity : null;
    let issue: CartLineView["issue"] = null;
    if (!sellable || (available !== null && available <= 0)) issue = "UNAVAILABLE";
    else if (v.priceMinor === null) issue = "PRICE_ON_REQUEST";
    else if (available !== null && item.quantity > available) issue = "INSUFFICIENT_STOCK";
    const unit = v.priceMinor;
    return {
      id: item.id,
      variantId: v.id,
      productId: p.id,
      productSlug: p.slug,
      productName: p.name,
      sku: v.sku,
      variantLabel: v.label,
      imageUrl: p.images[0]?.media.url ?? null,
      imageAlt: p.images[0]?.alt ?? p.name,
      unitPriceMinor: unit,
      quantity: item.quantity,
      lineTotalMinor: unit === null || issue === "UNAVAILABLE" ? 0 : multiply(unit, item.quantity),
      availableQuantity: available,
      issue,
      variants: p.variants.map((x) => ({ id: x.id, label: x.label, available: x.priceMinor !== null && (!x.trackInventory || x.stockQuantity > 0) })),
    };
  });
  return {
    id: cartId,
    lines,
    itemCount: sum(lines.map((l) => l.quantity)),
    subtotalMinor: sum(lines.map((l) => l.lineTotalMinor)),
    hasUnpricedItems: lines.some((l) => l.issue === "PRICE_ON_REQUEST"),
    hasIssues: lines.some((l) => l.issue === "UNAVAILABLE" || l.issue === "INSUFFICIENT_STOCK"),
  };
}

export async function getCart(): Promise<CartView> {
  const id = await findCartId();
  return id ? loadCart(id) : EMPTY_CART;
}

async function assertVariantSellable(variantId: string) {
  const variant = await db.productVariant.findUnique({
    where: { id: variantId },
    select: { id: true, isActive: true, trackInventory: true, stockQuantity: true, priceMinor: true, product: { select: { status: true, name: true } } },
  });
  if (!variant || !variant.isActive || variant.product.status !== "ACTIVE") throw new AppError("NOT_FOUND", "This product is no longer available.");
  return variant;
}

function clampQuantity(requested: number, variant: { trackInventory: boolean; stockQuantity: number }): number {
  const cap = variant.trackInventory ? Math.min(variant.stockQuantity, MAX_LINE_QUANTITY) : MAX_LINE_QUANTITY;
  if (cap <= 0) throw new AppError("OUT_OF_STOCK", "Sorry, this item is out of stock.");
  return Math.min(requested, cap);
}

export async function addToCart(variantId: string, quantity: number): Promise<{ cart: CartView; adjusted: boolean }> {
  const variant = await assertVariantSellable(variantId);
  const cartId = await ensureCartId();
  const existing = await db.cartItem.findUnique({ where: { cartId_variantId: { cartId, variantId } } });
  if (!existing && (await db.cartItem.count({ where: { cartId } })) >= MAX_CART_LINES) {
    throw new AppError("CONFLICT", `A cart can hold up to ${MAX_CART_LINES} different items.`);
  }
  const wanted = (existing?.quantity ?? 0) + quantity;
  const finalQty = variant.priceMinor === null ? Math.min(wanted, MAX_LINE_QUANTITY) : clampQuantity(wanted, variant);
  await db.cartItem.upsert({
    where: { cartId_variantId: { cartId, variantId } },
    create: { cartId, variantId, quantity: finalQty },
    update: { quantity: finalQty },
  });
  return { cart: await loadCart(cartId), adjusted: finalQty !== wanted };
}

async function ownedItem(itemId: string) {
  const cartId = await findCartId();
  if (!cartId) throw new AppError("NOT_FOUND", "Your cart is empty.");
  const item = await db.cartItem.findFirst({ where: { id: itemId, cartId }, include: { variant: true } });
  if (!item) throw new AppError("NOT_FOUND", "That item is no longer in your cart.");
  return { cartId, item };
}

export async function setCartQuantity(itemId: string, quantity: number): Promise<{ cart: CartView; adjusted: boolean }> {
  const { cartId, item } = await ownedItem(itemId);
  if (quantity <= 0) {
    await db.cartItem.delete({ where: { id: item.id } });
    return { cart: await loadCart(cartId), adjusted: false };
  }
  const finalQty = item.variant.priceMinor === null ? Math.min(quantity, MAX_LINE_QUANTITY) : clampQuantity(quantity, item.variant);
  await db.cartItem.update({ where: { id: item.id }, data: { quantity: finalQty } });
  return { cart: await loadCart(cartId), adjusted: finalQty !== quantity };
}

export async function changeCartVariant(itemId: string, variantId: string): Promise<CartView> {
  const { cartId, item } = await ownedItem(itemId);
  if (item.variantId === variantId) return loadCart(cartId);
  const variant = await assertVariantSellable(variantId);
  const sameProduct = await db.productVariant.count({ where: { id: variantId, productId: item.variant.productId } });
  if (!sameProduct) throw new AppError("VALIDATION", "Please choose an option of the same product.");
  await db.$transaction(async (tx) => {
    const clash = await tx.cartItem.findUnique({ where: { cartId_variantId: { cartId, variantId } } });
    const quantity = clampQuantity((clash?.quantity ?? 0) + item.quantity, variant);
    await tx.cartItem.delete({ where: { id: item.id } });
    await tx.cartItem.upsert({
      where: { cartId_variantId: { cartId, variantId } },
      create: { cartId, variantId, quantity },
      update: { quantity },
    });
  });
  return loadCart(cartId);
}

export async function removeCartItem(itemId: string): Promise<CartView> {
  const { cartId, item } = await ownedItem(itemId);
  await db.cartItem.delete({ where: { id: item.id } });
  return loadCart(cartId);
}

/** After sign-in: move the guest cart's items into the user's cart and drop the guest cart. */
export async function mergeGuestCart(userId: string): Promise<void> {
  const jar = await cookies();
  const token = jar.get(CART_COOKIE)?.value;
  if (!token) return;
  const guest = await db.cart.findUnique({ where: { tokenHash: hashToken(token) }, include: { items: true } });
  jar.delete(CART_COOKIE);
  if (!guest) return;
  await db.$transaction(async (tx) => {
    const userCart = await tx.cart.upsert({ where: { userId }, create: { userId }, update: {} });
    for (const item of guest.items) {
      const existing = await tx.cartItem.findUnique({ where: { cartId_variantId: { cartId: userCart.id, variantId: item.variantId } } });
      const quantity = Math.min((existing?.quantity ?? 0) + item.quantity, MAX_LINE_QUANTITY);
      await tx.cartItem.upsert({
        where: { cartId_variantId: { cartId: userCart.id, variantId: item.variantId } },
        create: { cartId: userCart.id, variantId: item.variantId, quantity },
        update: { quantity },
      });
    }
    await tx.cart.delete({ where: { id: guest.id } });
  });
}

export async function clearCart(cartId: string, client: Tx | typeof db = db): Promise<void> {
  await client.cartItem.deleteMany({ where: { cartId } });
}

export async function currentCartId(): Promise<string | null> {
  return findCartId();
}
