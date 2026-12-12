import "server-only";
import { emailProvider } from "@/lib/email";
import { formatPrice } from "@/lib/money";
import { absoluteUrl } from "@/lib/utils";
import { db } from "@/lib/db";
import { DELIVERY_METHOD_LABEL, ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL } from "@/services/orders/status";
import type { OrderStatus } from "@/generated/prisma/enums";
import { describeVariantLabel } from "@/lib/sizing";

/** Best-effort order confirmation e-mail. Failure never affects the order itself. */
export async function sendOrderConfirmation(orderId: string, accessToken: string): Promise<void> {
  try {
    const o = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!o) return;
    const link = absoluteUrl(`/order/${o.orderNumber}?t=${encodeURIComponent(accessToken)}`);
    const lines = o.items.map((i) => `- ${i.productName}${i.variantLabel !== "Standard" ? ` (${describeVariantLabel(i.variantLabel)})` : ""} × ${i.quantity}: ${i.unitPriceMinor === null ? "price on request" : formatPrice(i.lineTotalMinor)}`);
    await emailProvider().send({
      to: o.email,
      idempotencyKey: `order-confirmation/${o.id}`,
      subject: `PakBestCon order ${o.orderNumber} received`,
      text: [
        `Dear ${o.customerName},`,
        "",
        `Thank you — we have received your order ${o.orderNumber}. Our team will contact you to confirm it before dispatch.`,
        "",
        ...lines,
        "",
        `Subtotal: ${formatPrice(o.subtotalMinor)}`,
        `Delivery: ${o.deliveryMethod === "FREIGHT_QUOTE" ? "to be quoted" : formatPrice(o.deliveryFeeMinor)}`,
        `Total: ${formatPrice(o.totalMinor)}${o.hasUnpricedItems ? " (final amount confirmed by quotation)" : ""}`,
        `Payment: ${PAYMENT_METHOD_LABEL[o.paymentMethod]}`,
        `Delivery method: ${DELIVERY_METHOD_LABEL[o.deliveryMethod]}`,
        "",
        `View your order: ${link}`,
        "",
        "PakBestCon",
      ].join("\n"),
    });
  } catch (e) {
    console.error("[notifications] order confirmation failed", e);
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
      select: { email: true, customerName: true, orderNumber: true, status: true, userId: true, trackingCarrier: true, trackingNumber: true, statusHistory: { where: { id: historyId }, select: { toStatus: true, note: true } } },
    });
    const change = o?.statusHistory[0];
    if (!o || !change) return;
    const message = STATUS_MESSAGE[change.toStatus];
    if (!message) return;
    const where = o.userId
      ? `Follow your order: ${absoluteUrl(`/account/orders/${o.orderNumber}`)}`
      : "Follow your order with the link in your order confirmation e-mail.";
    const tracking = change.toStatus === "SHIPPED" && o.trackingNumber ? [`Tracking: ${[o.trackingCarrier, o.trackingNumber].filter(Boolean).join(" ")}`, ""] : [];
    await emailProvider().send({
      to: o.email,
      idempotencyKey: `order-status/${historyId}`,
      subject: `PakBestCon order ${o.orderNumber}: ${ORDER_STATUS_LABEL[change.toStatus]}`,
      text: [`Dear ${o.customerName},`, "", message, "", ...(change.note ? [`Note from our team: ${change.note}`, ""] : []), ...tracking, where, "", "PakBestCon"].join("\n"),
    });
  } catch (e) {
    console.error("[notifications] status update e-mail failed", (e as Error).name);
  }
}
