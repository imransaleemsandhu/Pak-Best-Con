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
import { getAdminOrder, getDestinationTariffCodes } from "@/services/orders/orders";
import { DestinationSelect } from "@/features/admin/destination-select";
import { countryName, isCountryCode } from "@/lib/customs/countries";
import { formatCode } from "@/lib/customs/hs";
import { CUSTOMS_STATUS } from "@/lib/customs/status";
import { orderLineDetail } from "@/lib/sizing/order-line";

export const metadata: Metadata = { title: "Order" };

export default async function AdminOrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ dest?: string }> }) {
  const user = await requireStaffPage("orders:read");
  const { id } = await params;
  if (id.length > 40) notFound();
  const order = await getAdminOrder(id);
  if (!order) notFound();
  const destRaw = (await searchParams).dest?.toUpperCase() ?? null;
  const dest = destRaw && isCountryCode(destRaw) ? destRaw : null;
  const productIds = [...new Set(order.items.map((i) => i.productId).filter((x): x is string => Boolean(x)))];
  const destCodes = dest ? await getDestinationTariffCodes(productIds, dest) : new Map<string, { code: string; status: string }>();
  const unverified = order.items.filter((i) => i.customsStatus !== "VERIFIED");
  return (
    <>
      <AdminPageHeader back={{ href: "/admin/orders", label: "Orders" }} title={`Order ${order.orderNumber}`} description={`Placed ${formatDate(order.createdAt, true)}`} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <div className="rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-6">
            <OrderDetail order={order} />
          </div>
          <Panel title="Customs declaration data" actions={<DestinationSelect value={dest} />}>
            <p className="mb-3 text-sm text-muted">
              Copied from each product when the order was placed. Declared values in {order.currency}. Duties and taxes are not calculated.
            </p>
            {unverified.length > 0 && (
              <p role="alert" className="mb-3 rounded-[var(--radius-md)] bg-warning-soft px-3 py-2 text-sm text-warning">
                {unverified.length} line{unverified.length === 1 ? " was" : "s were"} not verified for customs when ordered — confirm the classification before shipping internationally.
              </p>
            )}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead className="border-b border-line text-xs font-semibold text-muted">
                  <tr>
                    <th scope="col" className="py-2 pr-3">Item</th>
                    <th scope="col" className="py-2 pr-3">HS code</th>
                    {dest && <th scope="col" className="py-2 pr-3">{dest} tariff code (current)</th>}
                    <th scope="col" className="py-2 pr-3">Origin</th>
                    <th scope="col" className="py-2 pr-3 text-right">Qty</th>
                    <th scope="col" className="py-2 pr-3 text-right">Unit value</th>
                    <th scope="col" className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {order.items.map((i) => {
                    const st = i.customsStatus ?? "UNCLASSIFIED";
                    const tc = i.productId ? destCodes.get(i.productId) : undefined;
                    return (
                      <tr key={i.id} className="align-top">
                        <td className="py-2 pr-3">
                          <p className="font-medium">{i.customsDescription ?? i.productName}</p>
                          <p className="text-xs text-muted">{[orderLineDetail(i), i.materialComposition, `SKU ${i.sku}`].filter(Boolean).join(" · ")}</p>
                          <Badge tone={CUSTOMS_STATUS[st].tone}>{CUSTOMS_STATUS[st].label}</Badge>
                        </td>
                        <td className="py-2 pr-3 font-mono">{i.hsCode ? formatCode(i.hsCode) : <span className="text-muted">—</span>}</td>
                        {dest && <td className="py-2 pr-3 font-mono">{tc ? <>{formatCode(tc.code)}{tc.status !== "VERIFIED" && <span className="ml-1 font-sans text-xs text-warning">(unverified)</span>}</> : <span className="font-sans text-muted">none on file</span>}</td>}
                        <td className="py-2 pr-3">{i.originCountry ? <abbr title={countryName(i.originCountry)} className="no-underline">{i.originCountry}</abbr> : <span className="text-muted">—</span>}</td>
                        <td className="py-2 pr-3 text-right tabular">{i.quantity}</td>
                        <td className="py-2 pr-3 text-right tabular">{i.unitPriceMinor === null ? <span className="text-muted">quote</span> : formatPrice(i.unitPriceMinor)}</td>
                        <td className="py-2 text-right tabular">{i.unitPriceMinor === null ? <span className="text-muted">—</span> : formatPrice(i.lineTotalMinor)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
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
