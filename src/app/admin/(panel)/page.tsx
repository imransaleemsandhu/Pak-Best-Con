import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Banknote, CheckCircle2, PackageX, ReceiptText, ShoppingBag, UserPlus } from "lucide-react";
import { DataTable, AdminPageHeader } from "@/components/admin/ui";
import { DashCard, KpiGrid, MeterList, RankedBars, StatTile } from "@/components/admin/dashboard-widgets";
import { OrdersTrend, RevenueTrend } from "@/components/admin/dashboard-charts";
import { TableView } from "@/components/admin/charts";
import { STATUS_TONE } from "@/components/orders/order-detail";
import { Badge } from "@/components/ui/misc";
import { enumOf, type SP } from "@/features/admin/params";
import { requireStaffPage } from "@/lib/auth/guards";
import { formatPrice } from "@/lib/money";
import { cn, formatDate } from "@/lib/utils";
import { DASHBOARD_RANGES, getDashboardAnalytics, getDashboardStats, getRecentEnquiries, getRecentOrders, percentChange, type DashboardRange } from "@/services/admin/dashboard";
import { ORDER_STATUS_LABEL } from "@/services/orders/status";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

const n = (v: number) => v.toLocaleString("en-PK");
const pkDate = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireStaffPage("dashboard:read");
  const sp = await searchParams;
  const range = (Number(enumOf(sp, "range", DASHBOARD_RANGES.map(String))) || 30) as DashboardRange;
  const [stats, a, orders, enquiries] = await Promise.all([getDashboardStats(), getDashboardAnalytics(range), getRecentOrders(), getRecentEnquiries(5)]);

  const period = `previous ${range} days`;
  const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" }).format(new Date());
  const open = stats.orders.pending + stats.orders.confirmed + stats.orders.processing + stats.orders.shipped;
  const inStock = Math.max(0, stats.stock.tracked - stats.stock.low - stats.stock.out);

  return (
    <>
      <AdminPageHeader title={`Welcome, ${user.name.split(" ")[0]}`} description={today} />

      {/* Current state — not affected by the date range. */}
      <section aria-labelledby="now-h" className="mb-8">
        <h2 id="now-h" className="mb-3 text-xs font-medium uppercase tracking-[0.08em] text-muted">Right now</h2>
        <div className="grid gap-4 lg:grid-cols-3">
          <DashCard title="Order pipeline" description={`${n(open)} open order${open === 1 ? "" : "s"}`} actions={<CardLink href="/admin/orders">Orders</CardLink>}>
            <MeterList
              total={open}
              empty="No open orders."
              rows={(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"] as const).map((s) => ({ id: s, label: ORDER_STATUS_LABEL[s], value: stats.orders[s.toLowerCase() as "pending"], href: `/admin/orders?status=${s}` }))}
            />
          </DashCard>
          <DashCard title="Inventory health" description={`${n(stats.stock.tracked)} stock-tracked variants on sale`} actions={<CardLink href="/admin/inventory">Inventory</CardLink>}>
            <MeterList
              total={stats.stock.tracked}
              empty="No stock-tracked variants."
              rows={[
                { id: "ok", label: "In stock", value: inStock, tone: "success", icon: CheckCircle2 },
                { id: "low", label: "Low stock", value: stats.stock.low, tone: "warning", icon: AlertTriangle, href: "/admin/inventory?filter=low" },
                { id: "out", label: "Out of stock", value: stats.stock.out, tone: "danger", icon: PackageX, href: "/admin/inventory?filter=out" },
              ]}
            />
          </DashCard>
          <DashCard title="Enquiries" description={stats.newEnquiries ? `${n(stats.newEnquiries)} awaiting a reply` : "No new enquiries"} actions={<CardLink href="/admin/enquiries">Enquiries</CardLink>}>
            {enquiries.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">No enquiries yet.</p>
            ) : (
              <ul className="-my-2 divide-y divide-line">
                {enquiries.map((e) => (
                  <li key={e.id} className="flex items-start justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm text-ink">{e.subject || e.name || "Enquiry"}</p>
                      <p className="text-xs text-muted">{e.channel === "WHATSAPP" ? "WhatsApp" : "Web form"} · {formatDate(e.createdAt)}</p>
                    </div>
                    <Badge tone={e.status === "NEW" ? "warning" : e.status === "CONVERTED" ? "success" : "neutral"}>{e.status.toLowerCase()}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </DashCard>
        </div>
      </section>

      {/* Performance — everything below is scoped by this one range control. */}
      <section aria-labelledby="perf-h">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="perf-h" className="text-xs font-medium uppercase tracking-[0.08em] text-muted">Performance</h2>
            <p className="mt-1 text-sm text-ink-soft">
              {pkDate(a.from, { day: "numeric", month: "short" })} – {pkDate(a.to, { day: "numeric", month: "short", year: "numeric" })}
            </p>
          </div>
          <nav aria-label="Date range" className="inline-flex rounded-[var(--radius-md)] border border-line bg-mist p-0.5">
            {DASHBOARD_RANGES.map((r) => (
              <Link
                key={r}
                href={r === 30 ? "/admin" : `/admin?range=${r}`}
                aria-current={r === range ? "page" : undefined}
                scroll={false}
                className={cn("grid min-h-9 min-w-[4.5rem] place-items-center rounded-[calc(var(--radius-md)-2px)] px-3 text-sm font-medium transition-colors", r === range ? "bg-white text-ink shadow-[var(--shadow-xs)]" : "text-muted hover:text-ink")}
              >
                {r} days
              </Link>
            ))}
          </nav>
        </div>

        <KpiGrid>
          <StatTile label="Paid revenue" icon={Banknote} value={formatPrice(a.current.paidRevenueMinor)} delta={{ value: percentChange(a.current.paidRevenueMinor, a.previous.paidRevenueMinor), period }} note="Recorded payments only" />
          <StatTile label="Orders placed" icon={ShoppingBag} href="/admin/orders" value={n(a.current.ordersPlaced)} delta={{ value: percentChange(a.current.ordersPlaced, a.previous.ordersPlaced), period }} note={a.current.ordersCancelled ? `${n(a.current.ordersCancelled)} cancelled or refunded` : undefined} />
          <StatTile label="Average order value" icon={ReceiptText} value={a.current.averageOrderMinor === null ? "—" : formatPrice(a.current.averageOrderMinor)} delta={a.current.averageOrderMinor === null ? undefined : { value: percentChange(a.current.averageOrderMinor, a.previous.averageOrderMinor), period }} note={a.current.averageOrderMinor === null ? "No priced orders in this period" : "Priced orders, excluding cancelled"} />
          <StatTile label="New customers" icon={UserPlus} href="/admin/customers" value={n(a.current.newCustomers)} delta={{ value: percentChange(a.current.newCustomers, a.previous.newCustomers), period }} note="Accounts registered" />
        </KpiGrid>

        <div className="mt-4 grid gap-4 xl:grid-cols-3">
          <DashCard className="xl:col-span-2" title="Paid revenue" description={`Per day · ${formatPrice(a.current.paidRevenueMinor)} in total`}>
            <RevenueTrend data={a.daily} />
          </DashCard>
          <DashCard title="Top products" description="By ordered value, excluding cancelled">
            <RankedBars
              empty="No priced orders in this period."
              format={formatPrice}
              rows={a.topProducts.map((p) => ({ id: p.id, label: p.label, value: p.valueMinor }))}
              secondary={(r) => {
                const p = a.topProducts.find((x) => x.id === r.id)!;
                return `${n(p.units)} unit${p.units === 1 ? "" : "s"}${a.orderedValueMinor ? ` · ${Math.round((p.valueMinor / a.orderedValueMinor) * 100)}%` : ""}`;
              }}
            />
          </DashCard>
          <DashCard className="xl:col-span-2" title="Orders placed" description={`Per day · ${n(a.current.ordersPlaced)} in total`}>
            <OrdersTrend data={a.daily} />
          </DashCard>
          <DashCard title="Sales by category" description="By ordered value, excluding cancelled">
            <RankedBars empty="No priced orders in this period." format={formatPrice} rows={a.categories.map((c) => ({ id: c.id, label: c.label, value: c.valueMinor }))} />
            {a.categories.length > 0 && (
              <TableView caption="Sales by category" headers={["Category", "Units", "Ordered value"]} rows={a.categories.map((c) => [c.label, n(c.units), formatPrice(c.valueMinor)])} />
            )}
          </DashCard>
        </div>
      </section>

      <DashCard className="mt-8" title="Latest orders" description="Most recent, any status" actions={<CardLink href="/admin/orders">All orders</CardLink>}>
        <DataTable
          rows={orders}
          rowKey={(o) => o.id}
          empty="No orders yet."
          mobileTitle={(o) => <Link href={`/admin/orders/${o.id}`} className="text-brand hover:underline">{o.orderNumber}</Link>}
          columns={[
            { header: "Order", hideOnMobile: true, cell: (o) => <Link href={`/admin/orders/${o.id}`} className="whitespace-nowrap font-mono text-[0.8125rem] font-medium text-brand hover:underline">{o.orderNumber}</Link> },
            { header: "Customer", cell: (o) => o.customerName },
            { header: "Status", cell: (o) => <Badge tone={STATUS_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge> },
            { header: "Placed", className: "whitespace-nowrap", cell: (o) => formatDate(o.createdAt, true) },
            { header: "Total", className: "whitespace-nowrap text-right tabular", cell: (o) => formatPrice(o.totalMinor) },
          ]}
        />
      </DashCard>
    </>
  );
}

function CardLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-8 items-center rounded-[var(--radius-sm)] border border-line px-2.5 text-xs font-medium text-ink-soft hover:bg-mist hover:text-ink">
      {children}
    </Link>
  );
}
