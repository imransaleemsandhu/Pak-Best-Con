import "server-only";
import { cookies } from "next/headers";
import { db, type Tx } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { getCustomerSession } from "@/lib/auth/session";
import { multiply, sum } from "@/lib/money";
import { isSizeSystem, type MeasurementKey, type SizeSystem } from "@/lib/sizing/catalog";
import { describeSize, labelFor, resolveSizeSystem, type SizeSnapshot } from "@/lib/sizing/chart";
import { offeredSystems } from "@/lib/sizing/product";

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
  /** Size of this line from the live chart, shown in the system the shopper chose. Null for unsized products. */
  size: { selected: string; equivalents: string; snapshot: SizeSnapshot } | null;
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
              sizeSystems: true,
              sizeChart: { select: { id: true, name: true, category: true, audience: true, status: true, primarySystem: true, systems: true } },
              variants: {
                where: { isActive: true },
                orderBy: { sortOrder: "asc" },
                select: { id: true, label: true, priceMinor: true, stockQuantity: true, trackInventory: true, sizeChartRow: { select: { labels: true } } },
              },
            },
          },
          sizeChartRow: { include: { labels: true, measurements: true } },
        },
      },
    },
  });
  const lines: CartLineView[] = items.map((item) => {
    const v = item.variant;
    const p = v.product;
    const chart = p.sizeChart;
    const offered = chart ? (chart.status === "APPROVED" ? offeredSystems(chart.systems, p.sizeSystems) : [chart.primarySystem]) : [];
    const system = chart ? resolveSizeSystem({ stored: item.sizeSystem, offered, primary: chart.primarySystem }) : null;
    const sizeName = (labels: { system: SizeSystem; label: string }[]): string | null => {
      if (!chart || !system) return null;
      const map = Object.fromEntries(labels.map((l) => [l.system, l.label])) as Partial<Record<SizeSystem, string>>;
      const own = labelFor({ labels: map }, system);
      return own ? `${system} ${own}` : map[chart.primarySystem] ? `${chart.primarySystem} ${map[chart.primarySystem]}` : null;
    };
    let size: CartLineView["size"] = null;
    if (chart && system && v.sizeChartRow) {
      const labels = Object.fromEntries(v.sizeChartRow.labels.map((l) => [l.system, l.label])) as Partial<Record<SizeSystem, string>>;
      const shownSystem = labels[system] ? system : chart.primarySystem;
      const snapshot: SizeSnapshot = {
        v: 1,
        chartId: chart.id,
        chartName: chart.name,
        category: chart.category,
        audience: chart.audience,
        chartStatus: chart.status,
        primarySystem: chart.primarySystem,
        systems: offered,
        rowId: v.sizeChartRow.id,
        labels,
        measurementsMm: Object.fromEntries(v.sizeChartRow.measurements.map((m) => [m.key, [m.minMm, m.maxMm]])) as Partial<Record<MeasurementKey, [number, number]>>,
        selectedSystem: shownSystem,
        selectedLabel: labels[shownSystem] ?? "",
      };
      size = { ...describeSize(snapshot), snapshot };
    }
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
      variants: p.variants.map((x) => ({ id: x.id, label: (x.sizeChartRow && sizeName(x.sizeChartRow.labels)) || x.label, available: x.priceMinor !== null && (!x.trackInventory || x.stockQuantity > 0) })),
      size,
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
    select: {
      id: true, isActive: true, trackInventory: true, stockQuantity: true, priceMinor: true,
      product: { select: { status: true, name: true, sizeSystems: true, sizeChart: { select: { systems: true, status: true, primarySystem: true } } } },
    },
  });
  if (!variant || !variant.isActive || variant.product.status !== "ACTIVE") throw new AppError("NOT_FOUND", "This product is no longer available.");
  return variant;
}

function clampQuantity(requested: number, variant: { trackInventory: boolean; stockQuantity: number }): number {
  const cap = variant.trackInventory ? Math.min(variant.stockQuantity, MAX_LINE_QUANTITY) : MAX_LINE_QUANTITY;
  if (cap <= 0) throw new AppError("OUT_OF_STOCK", "Sorry, this item is out of stock.");
  return Math.min(requested, cap);
}

/** Keep the shopper's display system only if this product offers it (never trust the client's value). */
function acceptedSystem(requested: string | null | undefined, product: { sizeSystems: SizeSystem[]; sizeChart: { systems: SizeSystem[]; status: string; primarySystem: SizeSystem } | null }): SizeSystem | null {
  if (!product.sizeChart || !isSizeSystem(requested)) return null;
  const offered = product.sizeChart.status === "APPROVED" ? offeredSystems(product.sizeChart.systems, product.sizeSystems) : [product.sizeChart.primarySystem];
  return offered.includes(requested) ? requested : null;
}

export async function addToCart(variantId: string, quantity: number, sizeSystem?: string | null): Promise<{ cart: CartView; adjusted: boolean }> {
  const variant = await assertVariantSellable(variantId);
  const system = acceptedSystem(sizeSystem, variant.product);
  const cartId = await ensureCartId();
  const existing = await db.cartItem.findUnique({ where: { cartId_variantId: { cartId, variantId } } });
  if (!existing && (await db.cartItem.count({ where: { cartId } })) >= MAX_CART_LINES) {
    throw new AppError("CONFLICT", `A cart can hold up to ${MAX_CART_LINES} different items.`);
  }
  const wanted = (existing?.quantity ?? 0) + quantity;
  const finalQty = variant.priceMinor === null ? Math.min(wanted, MAX_LINE_QUANTITY) : clampQuantity(wanted, variant);
  await db.cartItem.upsert({
    where: { cartId_variantId: { cartId, variantId } },
    create: { cartId, variantId, quantity: finalQty, sizeSystem: system },
    update: { quantity: finalQty, ...(system ? { sizeSystem: system } : {}) },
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
      create: { cartId, variantId, quantity, sizeSystem: item.sizeSystem },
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
        create: { cartId: userCart.id, variantId: item.variantId, quantity, sizeSystem: item.sizeSystem },
        update: { quantity, ...(item.sizeSystem ? { sizeSystem: item.sizeSystem } : {}) },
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
