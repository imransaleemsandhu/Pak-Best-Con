import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Package } from "lucide-react";
import { STATUS_TONE } from "@/components/orders/order-detail";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/misc";
import { requireCustomerPage } from "@/lib/auth/guards";
import { formatPrice } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { listCustomerOrders } from "@/services/orders/orders";
import { ORDER_STATUS_LABEL } from "@/services/orders/status";

export const metadata: Metadata = { title: "My orders", robots: { index: false } };

export default async function OrdersPage() {
  const user = await requireCustomerPage("/account/orders");
  const orders = await listCustomerOrders(user.id);
  if (orders.length === 0)
    return (
      <EmptyState
        icon={<Package />}
        title="No orders yet"
        action={
          <Button asChild>
            <Link href="/shop">Start shopping</Link>
          </Button>
        }
      >
        Orders you place while signed in appear here.
      </EmptyState>
    );
  return (
    <section>
      <h2 className="mb-5 font-display text-xl font-semibold">Order history</h2>
      <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
        {orders.map((o) => (
          <li key={o.id}>
            <Link href={`/account/orders/${o.orderNumber}`} className="flex items-center gap-4 p-4 hover:bg-mist sm:p-5">
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold tabular">{o.orderNumber}</span>
                  <Badge tone={STATUS_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge>
                </span>
                <span className="mt-1 block text-sm text-muted">
                  {formatDate(o.createdAt)} · {o._count.items} item{o._count.items === 1 ? "" : "s"}
                </span>
              </span>
              <span className="text-right text-sm font-semibold tabular">
                {formatPrice(o.totalMinor)}
                {o.hasUnpricedItems && <span className="block text-xs font-normal text-muted">+ quotation</span>}
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
