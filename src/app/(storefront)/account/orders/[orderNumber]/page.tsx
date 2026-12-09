import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { OrderDetail } from "@/components/orders/order-detail";
import { OrderWhatsApp } from "@/features/whatsapp/order-whatsapp";
import { requireCustomerPage } from "@/lib/auth/guards";
import { getCustomerOrder } from "@/services/orders/orders";

export const metadata: Metadata = { title: "Order details", robots: { index: false } };

export default async function AccountOrderPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const user = await requireCustomerPage(`/account/orders/${orderNumber}`);
  // Scoped to the signed-in customer: another customer's order number returns 404.
  const order = await getCustomerOrder(user.id, orderNumber);
  if (!order) notFound();
  return (
    <div>
      <Link href="/account/orders" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" /> All orders
      </Link>
      <OrderDetail order={order} />
      <div className="mt-8 rounded-[var(--radius-lg)] border border-line bg-mist p-5">
        <p className="mb-3 font-semibold">Questions about this order?</p>
        <OrderWhatsApp orderNumber={order.orderNumber} />
      </div>
    </div>
  );
}
