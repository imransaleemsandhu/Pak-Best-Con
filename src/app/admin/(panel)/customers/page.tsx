import type { Metadata } from "next";
import Link from "next/link";
import { FilterBar } from "@/components/admin/filter-bar";
import { AdminPageHeader, DataTable } from "@/components/admin/ui";
import { Badge, Pagination } from "@/components/ui/misc";
import { hrefWith, one, pageOf, type SP } from "@/features/admin/params";
import { requireStaffPage } from "@/lib/auth/guards";
import { formatDate } from "@/lib/utils";
import { listCustomers } from "@/services/admin/customers";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaffPage("customers:read");
  const sp = await searchParams;
  const { items, total, page, pageCount } = await listCustomers({ q: one(sp, "q"), page: pageOf(sp) });
  return (
    <>
      <AdminPageHeader title="Customers" description={`${total} registered customer${total === 1 ? "" : "s"}. Guest orders appear under Orders.`} />
      <FilterBar searchPlaceholder="Name, e-mail or phone" />
      <DataTable
        rows={items}
        rowKey={(c) => c.id}
        empty="No customers found."
        mobileTitle={(c) => <Link href={`/admin/customers/${c.id}`} className="text-brand hover:underline">{c.name}</Link>}
        columns={[
          { header: "Name", hideOnMobile: true, cell: (c) => <Link href={`/admin/customers/${c.id}`} className="font-semibold hover:text-brand hover:underline">{c.name}</Link> },
          { header: "E-mail", cell: (c) => <span className="break-all">{c.email}</span> },
          { header: "Phone", cell: (c) => c.profile?.phone ?? <span className="text-muted">—</span> },
          { header: "Orders", className: "tabular", cell: (c) => c._count.orders },
          { header: "Joined", cell: (c) => formatDate(c.createdAt) },
          { header: "Status", cell: (c) => (c.status === "ACTIVE" ? <Badge tone="success">Active</Badge> : <Badge tone="danger">Disabled</Badge>) },
        ]}
      />
      <Pagination className="mt-6" page={page} pageCount={pageCount} hrefFor={(n) => hrefWith("/admin/customers", sp, { page: n })} />
    </>
  );
}
