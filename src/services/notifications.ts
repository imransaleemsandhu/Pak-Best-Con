import "server-only";
import { emailProvider } from "@/lib/email";
import { welcomeEmail } from "@/lib/email-templates/account";
import { orderConfirmationEmail, orderStatusEmail } from "@/lib/email-templates/orders";
import { formatPrice } from "@/lib/money";
import { describeVariantLabel } from "@/lib/sizing";
import { absoluteUrl } from "@/lib/utils";
import { db } from "@/lib/db";
import { DELIVERY_METHOD_LABEL, ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL } from "@/services/orders/status";
import type { OrderStatus } from "@/generated/prisma/enums";

/** Best-effort order confirmation e-mail. Failure never affects the order itself. */
export async function sendOrderConfirmation(orderId: string, accessToken: string): Promise<void> {
  try {
    const o = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!o) return;
    const message = orderConfirmationEmail({
      customerName: o.customerName,
      orderNumber: o.orderNumber,
      lines: o.items.map((i) => ({
        name: i.productName,
        detail: i.variantLabel !== "Standard" ? describeVariantLabel(i.variantLabel) : undefined,
        quantity: i.quantity,
        amount: i.unitPriceMinor === null ? "Price on request" : formatPrice(i.lineTotalMinor),
      })),
      totals: [
        { label: "Subtotal", value: formatPrice(o.subtotalMinor) },
        { label: "Delivery", value: o.deliveryMethod === "FREIGHT_QUOTE" ? "To be quoted" : formatPrice(o.deliveryFeeMinor) },
        { label: o.hasUnpricedItems ? "Total (confirmed by quotation)" : "Total", value: formatPrice(o.totalMinor), strong: true },
      ],
      meta: [
        { label: "Payment", value: PAYMENT_METHOD_LABEL[o.paymentMethod] },
        { label: "Delivery method", value: DELIVERY_METHOD_LABEL[o.deliveryMethod] },
      ],
      link: absoluteUrl(`/order/${o.orderNumber}?t=${encodeURIComponent(accessToken)}`),
    });
    await emailProvider().send({ to: o.email, idempotencyKey: `order-confirmation/${o.id}`, ...message });
  } catch (e) {
    console.error("[notifications] order confirmation failed", (e as Error).name);
  }
}

const STATUS_MESSAGE: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: "Your order has been confirmed. We are preparing it now.",
  PROCESSING: "Your order is being prepared for dispatch.",
  SHIPPED: "Your order has been dispatched.",
  DELIVERED: "Your order has been delivered. Thank you for ordering from PakBestCon.",
  CANCELLED: "Your order has been cancelled. If you did not expect this, please contact us.",
  REFUNDED: "Your payment for this order has been refunded.",
};

/**
 * Best-effort e-mail to the customer after an admin status change. The idempotency key is the status-history row, so
 * one change sends at most one e-mail even if the request is retried. Failure never affects the order.
 */
export async function sendOrderStatusUpdate(orderId: string, historyId: string): Promise<void> {
  try {
    const o = await db.order.findUnique({
      where: { id: orderId },
      select: { email: true, customerName: true, orderNumber: true, userId: true, trackingCarrier: true, trackingNumber: true, statusHistory: { where: { id: historyId }, select: { toStatus: true, note: true } } },
    });
    const change = o?.statusHistory[0];
    if (!o || !change) return;
    const text = STATUS_MESSAGE[change.toStatus];
    if (!text) return;
    const message = orderStatusEmail({
      customerName: o.customerName,
      orderNumber: o.orderNumber,
      statusLabel: ORDER_STATUS_LABEL[change.toStatus],
      message: text,
      note: change.note,
      tracking: change.toStatus === "SHIPPED" && o.trackingNumber ? [o.trackingCarrier, o.trackingNumber].filter(Boolean).join(" ") : null,
      // Guests have no account page; their private link (token) is only in the confirmation e-mail.
      link: o.userId ? absoluteUrl(`/account/orders/${o.orderNumber}`) : null,
    });
    await emailProvider().send({ to: o.email, idempotencyKey: `order-status/${historyId}`, ...message });
  } catch (e) {
    console.error("[notifications] status update e-mail failed", (e as Error).name);
  }
}

/** Best-effort welcome e-mail after a customer's first e-mail verification (at most once per account). */
export async function sendWelcomeEmail(userId: string): Promise<void> {
  try {
    const u = await db.user.findUnique({ where: { id: userId }, select: { email: true, name: true } });
    if (!u) return;
    const message = welcomeEmail({ name: u.name, shopUrl: absoluteUrl("/shop"), accountUrl: absoluteUrl("/account") });
    await emailProvider().send({ to: u.email, idempotencyKey: `welcome/${userId}`, ...message });
  } catch (e) {
    console.error("[notifications] welcome e-mail failed", (e as Error).name);
  }
}
