"use server";

import { clientMeta, getCustomerSession } from "@/lib/auth/session";
import { AppError, parseOrThrow, runAction, type ActionResult } from "@/lib/errors";
import { LIMITS, rateLimitShared } from "@/lib/rate-limit";
import { checkoutSchema } from "@/lib/validation/commerce";
import { currentCartId } from "@/services/cart";
import { placeOrder } from "@/services/checkout";
import { sendOrderConfirmation } from "@/services/notifications";
import { getSettings } from "@/services/settings";

/**
 * Places an order from the current cart. The client sends only customer details and choices —
 * never prices or totals; everything is recalculated from the database inside a transaction.
 */
export async function placeOrderAction(input: unknown): Promise<ActionResult<{ redirectTo: string }>> {
  return runAction(async () => {
    const { ip } = await clientMeta();
    if (!(await rateLimitShared(`checkout:${ip}`, LIMITS.checkout.limit, LIMITS.checkout.windowMs)).allowed) {
      throw new AppError("RATE_LIMITED", "Too many attempts. Please wait a few minutes and try again.");
    }
    const data = parseOrThrow(checkoutSchema, input);
    const cartId = await currentCartId();
    if (!cartId) throw new AppError("VALIDATION", "Your cart is empty.");
    const [user, settings] = await Promise.all([getCustomerSession(), getSettings()]);
    const placed = await placeOrder({ cartId, userId: user?.id ?? null, data, commerce: settings.commerce });
    if (!placed.duplicate) await sendOrderConfirmation(placed.orderId, placed.accessToken);
    return { redirectTo: `/order/${placed.orderNumber}?t=${encodeURIComponent(placed.accessToken)}&placed=1` };
  });
}
