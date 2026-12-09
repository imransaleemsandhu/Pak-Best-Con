import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { FilterBar } from "@/components/admin/filter-bar";
import { AdminPageHeader, DataTable } from "@/components/admin/ui";
import { STATUS_TONE } from "@/components/orders/order-detail";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Pagination } from "@/components/ui/misc";
import { dateOf, enumOf, hrefWith, one, pageOf, type SP } from "@/features/admin/params";
import { requireStaffPage } from "@/lib/auth/guards";
import { formatPrice } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { listAdminOrders } from "@/services/orders/orders";
import { ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL } from "@/services/orders/status";
import type { OrderStatus } from "@/generated/prisma/enums";

export const metadata: Metadata = { title: "Orders" };

const STATUSES = Object.keys(ORDER_STATUS_LABEL) as OrderStatus[];

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaffPage("orders:read");
  const sp = await searchParams;
  const filters = { q: one(sp, "q"), status: enumOf(sp, "status", STATUSES), from: dateOf(sp, "from"), to: dateOf(sp, "to", true), page: pageOf(sp) };
  const { orders, total, page, pageCount } = await listAdminOrders(filters);
  const exportHref = hrefWith("/api/admin/orders/export", sp, { page: null });
  return (
    <>
      <AdminPageHeader
        title="Orders"
        description={`${total.toLocaleString("en-PK")} order${total === 1 ? "" : "s"} match the current filters.`}
        actions={
          <a href={exportHref} className={buttonVariants({ variant: "secondary" })} download>
            <Download className="size-4" /> Export CSV
          </a>
        }
      />
      <FilterBar
        searchPlaceholder="Order number, customer, e-mail, phone or SKU"
        fields={[
          { kind: "select", name: "status", label: "Statuses", options: STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_LABEL[s] })) },
          { kind: "date", name: "from", label: "From" },
          { kind: "date", name: "to", label: "To" },
        ]}
      />
      <DataTable
        rows={orders}
        rowKey={(o) => o.id}
        empty="No orders match these filters."
        mobileTitle={(o) => <Link href={`/admin/orders/${o.id}`} className="text-brand hover:underline">{o.orderNumber}</Link>}
        columns={[
          { header: "Order", hideOnMobile: true, cell: (o) => <Link href={`/admin/orders/${o.id}`} className="font-semibold text-brand hover:underline">{o.orderNumber}</Link> },
          { header: "Placed", cell: (o) => formatDate(o.createdAt, true) },
          { header: "Customer", cell: (o) => (<span><span className="block font-medium">{o.customerName}</span><span className="block text-xs text-muted">{o.city}</span></span>) },
          { header: "Items", className: "tabular", hideOnMobile: true, cell: (o) => o._count.items },
          { header: "Payment", cell: (o) => (<span><span className="block">{PAYMENT_METHOD_LABEL[o.paymentMethod]}</span><span className="block text-xs text-muted">{o.payments.some((p) => p.status === "PAID") ? "Paid" : o.payments.some((p) => p.status === "REFUNDED") ? "Refunded" : "Not paid"}</span></span>) },
          { header: "Status", cell: (o) => <Badge tone={STATUS_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge> },
          { header: "Total", className: "text-right tabular whitespace-nowrap", cell: (o) => (o.hasUnpricedItems ? `${formatPrice(o.totalMinor)} + quote` : formatPrice(o.totalMinor)) },
        ]}
      />
      <Pagination className="mt-6" page={page} pageCount={pageCount} hrefFor={(p) => hrefWith("/admin/orders", sp, { page: p })} />
    </>
  );
}
