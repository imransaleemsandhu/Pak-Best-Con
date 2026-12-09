import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { OrderDetail } from "@/components/orders/order-detail";
import { Button } from "@/components/ui/button";
import { OrderWhatsApp } from "@/features/whatsapp/order-whatsapp";
import { getCustomerSession } from "@/lib/auth/session";
import { firstParam } from "@/lib/utils";
import { getCustomerOrder, getOrderWithToken } from "@/services/orders/orders";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };

type Props = { params: Promise<{ orderNumber: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Order confirmation / status. Access: the signed-in owner, or anyone holding the secret link token. */
export default async function OrderPage({ params, searchParams }: Props) {
  const { orderNumber } = await params;
  const sp = await searchParams;
  if (!/^PBC-\d{6}-[A-Z0-9]{5}$/.test(orderNumber)) notFound();
  const user = await getCustomerSession();
  const token = firstParam(sp.t);
  const order = (user ? await getCustomerOrder(user.id, orderNumber) : null) ?? (token ? await getOrderWithToken(orderNumber, token) : null);
  // Same response for "doesn't exist" and "not yours" — no order-number enumeration.
  if (!order) notFound();
  const placed = firstParam(sp.placed) === "1";

  return (
    <div className="container-page py-8 sm:py-12">
      {placed && (
        <div className="mb-8 flex flex-col items-center rounded-[var(--radius-xl)] border border-success/30 bg-success-soft px-6 py-10 text-center">
          <CheckCircle2 className="size-12 text-success" aria-hidden />
          <h1 className="text-h1 mt-4">{order.paymentMethod === "QUOTE" ? "Quotation request received" : "Thank you — order received"}</h1>
          <p className="mt-3 max-w-xl text-ink-soft">
            Your reference is <strong className="tabular">{order.orderNumber}</strong>. Our team will contact you on {order.phone} to confirm {order.paymentMethod === "QUOTE" ? "pricing" : "your order"} before dispatch. A copy has been prepared for {order.email}.
          </p>
          {!user && <p className="mt-3 max-w-xl text-sm text-muted">Bookmark this page — its private link is how you can check your order status as a guest.</p>}
        </div>
      )}
      {!placed && <h1 className="text-h1 mb-6">Order {order.orderNumber}</h1>}
      <OrderDetail order={order} />
      <div className="mt-10 flex flex-col gap-4 rounded-[var(--radius-lg)] border border-line bg-mist p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold">Questions about this order?</p>
          <p className="text-sm text-ink-soft">Message our team with your order number.</p>
        </div>
        <OrderWhatsApp orderNumber={order.orderNumber} />
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild variant="secondary">
          <Link href="/shop">Continue shopping</Link>
        </Button>
        {user && (
          <Button asChild variant="ghost">
            <Link href="/account/orders">All my orders</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
