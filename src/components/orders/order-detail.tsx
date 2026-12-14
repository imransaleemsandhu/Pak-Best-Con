import Image from "next/image";
import Link from "next/link";
import { Check, CircleX } from "lucide-react";
import { Badge } from "@/components/ui/misc";
import { formatPrice } from "@/lib/money";
import { cn, formatDate } from "@/lib/utils";
import { DELIVERY_METHOD_LABEL, ORDER_STATUS_LABEL, ORDER_STATUS_STEPS, PAYMENT_METHOD_LABEL } from "@/services/orders/status";
import type { OrderStatus } from "@/generated/prisma/enums";
import { orderLineDetail } from "@/lib/sizing/order-line";

export interface OrderDetailView {
  orderNumber: string;
  status: OrderStatus;
  createdAt: Date;
  customerName: string;
  email: string;
  phone: string;
  whatsapp: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  province: string;
  postalCode: string | null;
  notes: string | null;
  paymentMethod: keyof typeof PAYMENT_METHOD_LABEL;
  deliveryMethod: keyof typeof DELIVERY_METHOD_LABEL;
  subtotalMinor: number;
  deliveryFeeMinor: number;
  totalMinor: number;
  hasUnpricedItems: boolean;
  trackingCarrier: string | null;
  trackingNumber: string | null;
  items: { id: string; productSlug: string; productName: string; sku: string; variantLabel: string; sizeSnapshot?: unknown; imageUrl: string | null; unitPriceMinor: number | null; quantity: number; lineTotalMinor: number }[];
  statusHistory: { id: string; toStatus: OrderStatus; createdAt: Date; note: string | null }[];
  payments: { status: string }[];
}

export const STATUS_TONE: Record<OrderStatus, "neutral" | "brand" | "success" | "warning" | "danger"> = {
  PENDING: "warning",
  CONFIRMED: "brand",
  PROCESSING: "brand",
  SHIPPED: "brand",
  DELIVERED: "success",
  CANCELLED: "danger",
  REFUNDED: "neutral",
};

/** Customer-facing order view (shared by the confirmation page and account order history). */
export function OrderDetail({ order }: { order: OrderDetailView }) {
  const stepIndex = ORDER_STATUS_STEPS.indexOf(order.status);
  const terminal = order.status === "CANCELLED" || order.status === "REFUNDED";
  return (
    <div className="space-y-8">
      <div className="rounded-[var(--radius-lg)] border border-line bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted">Order placed {formatDate(order.createdAt, true)}</p>
            <p className="font-display text-xl font-semibold tabular">{order.orderNumber}</p>
          </div>
          <Badge tone={STATUS_TONE[order.status]}>{ORDER_STATUS_LABEL[order.status]}</Badge>
        </div>
        {terminal ? (
          <p className="mt-5 flex items-center gap-2 text-sm text-danger">
            <CircleX className="size-4" aria-hidden /> This order was {ORDER_STATUS_LABEL[order.status].toLowerCase()}.
          </p>
        ) : (
          <ol className="mt-6 grid grid-cols-5 gap-1" aria-label="Order progress">
            {ORDER_STATUS_STEPS.map((s, i) => {
              const done = i <= stepIndex;
              return (
                <li key={s} className="flex flex-col items-center gap-2 text-center" aria-current={i === stepIndex ? "step" : undefined}>
                  <span className="relative flex w-full items-center justify-center">
                    {i > 0 && <span className={cn("absolute right-1/2 top-1/2 h-0.5 w-full -translate-y-1/2", i <= stepIndex ? "bg-brand" : "bg-line")} aria-hidden />}
                    <span className={cn("relative flex size-7 items-center justify-center rounded-full border-2 text-xs font-semibold", done ? "border-brand bg-brand text-white" : "border-line bg-white text-muted")}>
                      {done ? <Check className="size-3.5" aria-hidden /> : i + 1}
                    </span>
                  </span>
                  <span className={cn("text-[0.6875rem] font-medium sm:text-xs", done ? "text-ink" : "text-muted")}>{ORDER_STATUS_LABEL[s]}</span>
                </li>
              );
            })}
          </ol>
        )}
        {order.trackingNumber && (
          <p className="mt-5 rounded-[var(--radius-sm)] bg-mist p-3 text-sm">
            Tracking: <strong>{order.trackingCarrier ? `${order.trackingCarrier} · ` : ""}{order.trackingNumber}</strong>
          </p>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <section aria-labelledby="items-h">
          <h2 id="items-h" className="font-display text-lg font-semibold">
            Items
          </h2>
          <ul className="mt-3 divide-y divide-line rounded-[var(--radius-lg)] border border-line bg-white px-4">
            {order.items.map((i) => (
              <li key={i.id} className="flex gap-4 py-4">
                <span className="relative size-16 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-line bg-mist">{i.imageUrl && <Image src={i.imageUrl} alt="" fill sizes="64px" className="object-contain p-1" />}</span>
                <span className="min-w-0 flex-1 text-sm">
                  <Link href={`/product/${i.productSlug}`} className="font-semibold text-ink hover:text-brand">
                    {i.productName}
                  </Link>
                  <span className="block text-xs text-muted">
                    {orderLineDetail(i) && `${orderLineDetail(i)} · `}SKU {i.sku} · Qty {i.quantity}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold tabular">{i.unitPriceMinor === null ? "Quote" : formatPrice(i.lineTotalMinor)}</span>
              </li>
            ))}
          </ul>
        </section>
        <div className="space-y-6">
          <section className="rounded-[var(--radius-lg)] border border-line bg-white p-5 text-sm">
            <dl className="space-y-2">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular">{formatPrice(order.subtotalMinor)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="tabular">{order.deliveryMethod === "FREIGHT_QUOTE" ? "Quoted" : formatPrice(order.deliveryFeeMinor)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 font-semibold"><dt>Total</dt><dd className="tabular">{formatPrice(order.totalMinor)}</dd></div>
            </dl>
            {order.hasUnpricedItems && <p className="mt-2 text-xs text-muted">Final amount will be confirmed by quotation.</p>}
            <p className="mt-4 text-muted">Payment: <span className="text-ink">{PAYMENT_METHOD_LABEL[order.paymentMethod]}</span> ({order.payments[0]?.status.toLowerCase() ?? "pending"})</p>
            <p className="text-muted">Delivery: <span className="text-ink">{DELIVERY_METHOD_LABEL[order.deliveryMethod]}</span></p>
          </section>
          <section className="rounded-[var(--radius-lg)] border border-line bg-white p-5 text-sm">
            <h2 className="font-semibold">Delivery details</h2>
            <address className="mt-2 not-italic leading-relaxed text-ink-soft">
              {order.customerName}
              <br />
              {order.addressLine1}
              {order.addressLine2 && (<><br />{order.addressLine2}</>)}
              <br />
              {order.city}, {order.province} {order.postalCode}
              <br />
              {order.phone}
              <br />
              <span className="break-all">{order.email}</span>
            </address>
            {order.notes && <p className="mt-3 text-ink-soft"><span className="font-medium text-ink">Notes:</span> {order.notes}</p>}
          </section>
        </div>
      </div>

      <section aria-labelledby="history-h">
        <h2 id="history-h" className="font-display text-lg font-semibold">
          History
        </h2>
        <ol className="mt-3 space-y-3 border-l-2 border-line pl-5">
          {order.statusHistory.map((h) => (
            <li key={h.id} className="relative text-sm">
              <span className="absolute -left-[1.6rem] top-1 size-2.5 rounded-full bg-brand" aria-hidden />
              <span className="font-semibold">{ORDER_STATUS_LABEL[h.toStatus]}</span> <span className="text-muted">· {formatDate(h.createdAt, true)}</span>
              {h.note && <p className="text-ink-soft">{h.note}</p>}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
