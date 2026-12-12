import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, Panel } from "@/components/admin/ui";
import { OrderDetail } from "@/components/orders/order-detail";
import { Badge } from "@/components/ui/misc";
import { OrderActionsPanel } from "@/features/admin/order-actions-panel";
import { requireStaffPage } from "@/lib/auth/guards";
import { formatPrice } from "@/lib/money";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { getAdminOrder } from "@/services/orders/orders";

export const metadata: Metadata = { title: "Order" };

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaffPage("orders:read");
  const { id } = await params;
  if (id.length > 40) notFound();
  const order = await getAdminOrder(id);
  if (!order) notFound();
  return (
    <>
      <AdminPageHeader back={{ href: "/admin/orders", label: "Orders" }} title={`Order ${order.orderNumber}`} description={`Placed ${formatDate(order.createdAt, true)}`} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <div className="rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-6">
            <OrderDetail order={order} />
          </div>
          <Panel title="Payments">
            {order.payments.length === 0 ? (
              <p className="text-sm text-muted">No payment records.</p>
            ) : (
              <ul className="divide-y divide-line text-sm">
                {order.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>{p.method.replace("_", " ").toLowerCase()} · {formatPrice(p.amountMinor)}{p.reference ? ` · ref ${p.reference}` : ""}</span>
                    <span className="flex items-center gap-2">
                      {p.paidAt && <span className="text-xs text-muted">{formatDate(p.paidAt, true)}</span>}
                      <Badge tone={p.status === "PAID" ? "success" : p.status === "FAILED" ? "danger" : "neutral"}>{p.status.toLowerCase()}</Badge>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Status history">
            <ol className="space-y-2 text-sm">
              {order.statusHistory.map((h) => (
                <li key={h.id} className="flex flex-wrap justify-between gap-2">
                  <span>
                    {h.fromStatus ? `${h.fromStatus.toLowerCase()} → ` : ""}<strong>{h.toStatus.toLowerCase()}</strong>
                    {h.note && <span className="text-muted"> — {h.note}</span>}
                  </span>
                  <span className="text-xs text-muted">{h.actor?.name ?? "Customer / system"} · {formatDate(h.createdAt, true)}</span>
                </li>
              ))}
            </ol>
          </Panel>
          <Panel title="Customer">
            <p className="text-sm">
              {order.user ? (
                <>Registered customer: <Link className="font-semibold text-brand hover:underline" href={`/admin/customers/${order.user.id}`}>{order.user.name}</Link> ({order.user.email})</>
              ) : (
                "Guest checkout — no customer account."
              )}
            </p>
          </Panel>
        </div>
        <div className="xl:sticky xl:top-6 xl:self-start">
          <OrderActionsPanel
            // Remount on every status change so the form never keeps a target that belonged to the previous status.
            key={order.status}
            orderId={order.id}
            status={order.status}
            canWrite={can(user.role, "orders:write")}
            hasPendingPayment={order.payments.some((p) => p.status === "PENDING")}
            isQuote={order.hasUnpricedItems}
            trackingCarrier={order.trackingCarrier}
            trackingNumber={order.trackingNumber}
            internalNotes={order.internalNotes}
          />
        </div>
      </div>
    </>
  );
}
