import type { Metadata } from "next";
import Link from "next/link";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { DataTable, Panel, StatCard, AdminPageHeader } from "@/components/admin/ui";
import { STATUS_TONE } from "@/components/orders/order-detail";
import { Badge } from "@/components/ui/misc";
import { requireStaffPage } from "@/lib/auth/guards";
import { formatPrice } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { getDashboardStats, getRecentEnquiries, getRecentOrders } from "@/services/admin/dashboard";
import { ORDER_STATUS_LABEL } from "@/services/orders/status";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const user = await requireStaffPage("dashboard:read");
  const [stats, orders, enquiries] = await Promise.all([getDashboardStats(), getRecentOrders(), getRecentEnquiries()]);
  const n = (v: number) => v.toLocaleString("en-PK");
  return (
    <>
      <AdminPageHeader title={`Welcome, ${user.name.split(" ")[0]}`} description="Live figures from the store database. Revenue counts recorded payments only — pending orders are excluded." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Paid revenue (30 days)" value={formatPrice(stats.revenue.last30Minor)} hint={`All time ${formatPrice(stats.revenue.allTimeMinor)}`} />
        <StatCard label="Total orders" value={n(stats.orders.total)} hint={`${n(stats.orders.delivered)} delivered · ${n(stats.orders.cancelled)} cancelled`} href="/admin/orders" />
        <StatCard label="Pending orders" value={n(stats.orders.pending)} tone={stats.orders.pending ? "warning" : "default"} hint="Awaiting confirmation" href="/admin/orders?status=PENDING" />
        <StatCard label="Confirmed / in progress" value={n(stats.orders.confirmed + stats.orders.processing + stats.orders.shipped)} hint={`${n(stats.orders.shipped)} shipped`} href="/admin/orders?status=CONFIRMED" />
        <StatCard label="Customers" value={n(stats.customers)} hint={`${n(stats.newEnquiries)} new enquiries`} href="/admin/customers" />
        <StatCard label="Products" value={n(stats.products.total)} hint={`${n(stats.products.active)} published`} href="/admin/products" />
        <StatCard label="Low stock" value={n(stats.stock.low)} tone={stats.stock.low ? "warning" : "default"} hint="Variants at or below threshold" href="/admin/inventory?filter=low" />
        <StatCard label="Out of stock" value={n(stats.stock.out)} tone={stats.stock.out ? "danger" : "default"} hint="Active variants with no stock" href="/admin/inventory?filter=out" />
      </div>

      <Panel title="Paid revenue per day · last 30 days" className="mt-6">
        <RevenueChart data={stats.trend} />
      </Panel>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Recent orders" actions={<Link href="/admin/orders" className="text-sm font-semibold text-brand hover:underline">All orders</Link>}>
          <DataTable
            rows={orders}
            rowKey={(o) => o.id}
            empty="No orders yet."
            mobileTitle={(o) => <Link href={`/admin/orders/${o.id}`} className="text-brand hover:underline">{o.orderNumber}</Link>}
            columns={[
              { header: "Order", hideOnMobile: true, cell: (o) => <Link href={`/admin/orders/${o.id}`} className="whitespace-nowrap font-mono text-[0.8125rem] font-medium text-brand hover:underline">{o.orderNumber}</Link> },
              { header: "Customer", cell: (o) => o.customerName },
              { header: "Status", cell: (o) => <Badge tone={STATUS_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge> },
              { header: "Total", className: "whitespace-nowrap text-right tabular", cell: (o) => formatPrice(o.totalMinor) },
            ]}
          />
        </Panel>
        <Panel title="Recent enquiries" actions={<Link href="/admin/enquiries" className="text-sm font-semibold text-brand hover:underline">All enquiries</Link>}>
          {enquiries.length === 0 ? (
            <p className="text-sm text-muted">No enquiries yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {enquiries.map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{e.subject || e.name || "Enquiry"}</p>
                    <p className="line-clamp-1 text-sm text-muted">{e.message}</p>
                    <p className="mt-0.5 text-xs text-muted">{e.type.toLowerCase()} · {e.channel === "WHATSAPP" ? "WhatsApp click" : "web form"} · {formatDate(e.createdAt)}</p>
                  </div>
                  <Badge tone={e.status === "NEW" ? "warning" : e.status === "CONVERTED" ? "success" : "neutral"}>{e.status.toLowerCase()}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
