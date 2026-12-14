import "server-only";
import { randomBytes } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { db, type Tx } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { MAX_ORDER_TOTAL_MINOR } from "@/lib/money";
import type { checkoutSchema } from "@/lib/validation/commerce";
import type { z } from "zod";
import type { Settings } from "@/services/settings";
import { loadCart } from "@/services/cart";
import { refreshProductAggregates } from "@/services/catalog/aggregates";

export type CheckoutData = z.output<typeof checkoutSchema>;

export interface PlacedOrder {
  orderId: string;
  orderNumber: string;
  accessToken: string;
  duplicate: boolean;
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

export function generateOrderNumber(now = new Date()): string {
  const y = String(now.getUTCFullYear()).slice(2);
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const bytes = randomBytes(5);
  const suffix = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
  return `PBC-${y}${m}${d}-${suffix}`;
}

export function computeDeliveryFee(subtotalMinor: number, method: CheckoutData["deliveryMethod"], commerce: Settings["commerce"]): number {
  if (method === "FREIGHT_QUOTE") return 0;
  if (commerce.freeDeliveryThresholdMinor !== null && subtotalMinor >= commerce.freeDeliveryThresholdMinor) return 0;
  return commerce.deliveryFeeMinor;
}

function paymentEnabled(method: CheckoutData["paymentMethod"], commerce: Settings["commerce"]): boolean {
  return (method === "COD" && commerce.codEnabled) || (method === "BANK_TRANSFER" && commerce.bankTransferEnabled) || (method === "QUOTE" && commerce.quoteEnabled);
}

/**
 * Create an order from a cart in a single transaction.
 * - Prices come only from the database.
 * - Stock is decremented with a conditional UPDATE (… WHERE stock >= qty) so concurrent orders cannot oversell.
 * - The idempotency key makes double submissions return the original order.
 */
export async function placeOrder(params: {
  cartId: string;
  userId: string | null;
  data: CheckoutData;
  commerce: Settings["commerce"];
}): Promise<PlacedOrder> {
  const { cartId, userId, data, commerce } = params;
  if (!paymentEnabled(data.paymentMethod, commerce)) throw new AppError("VALIDATION", "That payment option is not available.");

  const accessToken = generateToken();
  const touchedProducts = new Set<string>();

  const result = await db.$transaction(
    async (tx: Tx) => {
      const existing = await tx.order.findUnique({ where: { idempotencyKey: data.idempotencyKey }, select: { id: true, orderNumber: true, userId: true, email: true } });
      if (existing) {
        // A replay only returns the order to the same customer; a key reused by anyone else gets nothing.
        if (existing.userId !== userId || existing.email.toLowerCase() !== data.email.toLowerCase()) {
          throw new AppError("CONFLICT", "This checkout session has expired. Please reload the page and try again.");
        }
        await tx.order.update({ where: { id: existing.id }, data: { accessTokenHash: hashToken(accessToken) } });
        return { orderId: existing.id, orderNumber: existing.orderNumber, duplicate: true };
      }

      const cart = await loadCart(cartId, tx);
      if (cart.lines.length === 0) throw new AppError("VALIDATION", "Your cart is empty.");
      const blocked = cart.lines.filter((l) => l.issue === "UNAVAILABLE" || l.issue === "INSUFFICIENT_STOCK");
      if (blocked.length) {
        throw new AppError("OUT_OF_STOCK", `Please review your cart: ${blocked.map((l) => l.productName).join(", ")} ${blocked.length > 1 ? "are" : "is"} no longer available in the requested quantity.`);
      }
      if (cart.hasUnpricedItems && data.paymentMethod !== "QUOTE") {
        throw new AppError("VALIDATION", "Some items are priced on request. Please choose “Request a quotation”.");
      }

      const subtotal = cart.subtotalMinor;
      const deliveryFee = computeDeliveryFee(subtotal, data.deliveryMethod, commerce);
      const total = subtotal + deliveryFee;
      if (total > MAX_ORDER_TOTAL_MINOR) {
        throw new AppError("VALIDATION", "For orders of this size please request a quotation from our team.");
      }

      let orderNumber = generateOrderNumber();
      for (let i = 0; i < 5 && (await tx.order.findUnique({ where: { orderNumber }, select: { id: true } })); i++) {
        orderNumber = generateOrderNumber();
      }

      // Atomic stock reservation.
      for (const line of cart.lines) {
        if (line.availableQuantity === null) continue; // not tracked (e.g. made to order)
        const updated = await tx.productVariant.updateMany({
          where: { id: line.variantId, trackInventory: true, stockQuantity: { gte: line.quantity } },
          data: { stockQuantity: { decrement: line.quantity } },
        });
        if (updated.count !== 1) {
          throw new AppError("OUT_OF_STOCK", `Sorry, ${line.productName} (${line.size?.selected ?? line.variantLabel}) just sold out. Please update your cart.`);
        }
        touchedProducts.add(line.productId);
      }

      // Customs data as it stands at purchase (copied, so later reclassification never rewrites this order).
      const customs = new Map(
        (await tx.productCustomsClassification.findMany({ where: { productId: { in: [...new Set(cart.lines.map((l) => l.productId))] } } })).map((c) => [c.productId, c]),
      );

      const order = await tx.order.create({
        data: {
          orderNumber,
          idempotencyKey: data.idempotencyKey,
          accessTokenHash: hashToken(accessToken),
          userId,
          paymentMethod: data.paymentMethod,
          deliveryMethod: data.deliveryMethod,
          customerName: data.customerName,
          email: data.email,
          phone: data.phone,
          whatsapp: data.whatsapp ?? null,
          addressLine1: data.address.line1,
          addressLine2: data.address.line2 ?? null,
          city: data.address.city,
          province: data.address.province,
          postalCode: data.address.postalCode ?? null,
          notes: data.notes ?? null,
          subtotalMinor: subtotal,
          deliveryFeeMinor: deliveryFee,
          totalMinor: total,
          hasUnpricedItems: cart.hasUnpricedItems || data.deliveryMethod === "FREIGHT_QUOTE",
          items: {
            create: cart.lines.map((l) => ({
              variantId: l.variantId,
              productId: l.productId,
              productSlug: l.productSlug,
              productName: l.productName,
              sku: l.sku,
              variantLabel: l.variantLabel,
              imageUrl: l.imageUrl,
              unitPriceMinor: l.unitPriceMinor,
              quantity: l.quantity,
              lineTotalMinor: l.lineTotalMinor,
              sizeSystem: l.size?.snapshot.selectedSystem ?? null,
              sizeLabel: l.size?.snapshot.selectedLabel ?? null,
              sizeSnapshot: l.size ? (l.size.snapshot as unknown as Prisma.InputJsonValue) : undefined,
              hsCode: customs.get(l.productId)?.hsCode ?? null,
              originCountry: customs.get(l.productId)?.originCountry ?? null,
              customsDescription: customs.get(l.productId)?.customsDescription ?? null,
              materialComposition: customs.get(l.productId)?.materialComposition ?? null,
              customsStatus: customs.get(l.productId)?.status ?? "UNCLASSIFIED",
            })),
          },
          statusHistory: { create: { toStatus: "PENDING", note: "Order placed", actorId: userId } },
          payments: { create: { method: data.paymentMethod, status: "PENDING", amountMinor: total } },
        },
        select: { id: true, orderNumber: true },
      });

      for (const line of cart.lines) {
        if (line.availableQuantity === null) continue;
        const v = await tx.productVariant.findUniqueOrThrow({ where: { id: line.variantId }, select: { stockQuantity: true } });
        await tx.inventoryMovement.create({
          data: { variantId: line.variantId, delta: -line.quantity, balance: v.stockQuantity, reason: "ORDER", reference: order.orderNumber, actorId: userId },
        });
      }
      for (const productId of touchedProducts) await refreshProductAggregates(productId, tx);

      if (userId && data.saveAddress) {
        const hasDefault = await tx.address.count({ where: { userId, isDefault: true } });
        await tx.address.create({
          data: {
            userId,
            fullName: data.customerName,
            phone: data.phone,
            line1: data.address.line1,
            line2: data.address.line2 ?? null,
            city: data.address.city,
            province: data.address.province,
            postalCode: data.address.postalCode ?? null,
            isDefault: hasDefault === 0,
          },
        });
      }
      if (userId) {
        await tx.customerProfile.upsert({
          where: { userId },
          create: { userId, phone: data.phone, whatsapp: data.whatsapp ?? null },
          update: {},
        });
      }

      await tx.cartItem.deleteMany({ where: { cartId } });
      return { orderId: order.id, orderNumber: order.orderNumber, duplicate: false };
    },
    { timeout: 20_000 },
  );

  return { ...result, accessToken };
}
