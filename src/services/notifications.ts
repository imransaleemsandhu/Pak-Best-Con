import "server-only";
import { emailProvider } from "@/lib/email";
import { formatPrice } from "@/lib/money";
import { absoluteUrl } from "@/lib/utils";
import { db } from "@/lib/db";
import { DELIVERY_METHOD_LABEL, PAYMENT_METHOD_LABEL } from "@/services/orders/status";

/** Best-effort order confirmation e-mail. Failure never affects the order itself. */
export async function sendOrderConfirmation(orderId: string, accessToken: string): Promise<void> {
  try {
    const o = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!o) return;
    const link = absoluteUrl(`/order/${o.orderNumber}?t=${encodeURIComponent(accessToken)}`);
    const lines = o.items.map((i) => `- ${i.productName}${i.variantLabel !== "Standard" ? ` (${i.variantLabel})` : ""} × ${i.quantity}: ${i.unitPriceMinor === null ? "price on request" : formatPrice(i.lineTotalMinor)}`);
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
