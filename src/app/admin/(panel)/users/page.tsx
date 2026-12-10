import type { Metadata } from "next";
import Link from "next/link";
import { FilterBar } from "@/components/admin/filter-bar";
import { AdminPageHeader, DataTable } from "@/components/admin/ui";
import { Badge, Pagination } from "@/components/ui/misc";
import { enumOf, hrefWith, one, pageOf, type SP } from "@/features/admin/params";
import { ROLE_LABEL } from "@/features/admin/user-roles";
import { requireStaffPage } from "@/lib/auth/guards";
import { formatDate } from "@/lib/utils";
import { listUsers } from "@/services/admin/users";

export const metadata: Metadata = { title: "Users" };

const ROLE_TONE = { ADMIN: "danger", STAFF: "brand", CUSTOMER: "neutral" } as const;

/** Every registered account (customers, staff, administrators). Administrators only. */
export default async function UsersPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaffPage("users:read");
  const sp = await searchParams;
  const { items, total, page, pageCount } = await listUsers({
    q: one(sp, "q"),
    role: enumOf(sp, "role", ["CUSTOMER", "STAFF", "ADMIN"] as const),
    status: enumOf(sp, "status", ["ACTIVE", "DISABLED"] as const),
    verified: enumOf(sp, "verified", ["yes", "no"] as const),
    page: pageOf(sp),
  });
  return (
    <>
      <AdminPageHeader title="Users" description={`${total} registered account${total === 1 ? "" : "s"} — customers, staff and administrators.`} />
      <FilterBar
        searchPlaceholder="Name or e-mail"
        fields={[
          { kind: "select", name: "role", label: "Roles", options: [{ value: "CUSTOMER", label: "Customers" }, { value: "STAFF", label: "Staff" }, { value: "ADMIN", label: "Administrators" }] },
          { kind: "select", name: "status", label: "Statuses", options: [{ value: "ACTIVE", label: "Active" }, { value: "DISABLED", label: "Deactivated" }] },
          { kind: "select", name: "verified", label: "E-mail", options: [{ value: "yes", label: "Verified" }, { value: "no", label: "Not verified" }] },
        ]}
      />
      <DataTable
        rows={items}
        rowKey={(u) => u.id}
        empty="No users match these filters."
        mobileTitle={(u) => <Link href={`/admin/users/${u.id}`} className="text-brand hover:underline">{u.name}</Link>}
        columns={[
          { header: "Name", hideOnMobile: true, cell: (u) => <Link href={`/admin/users/${u.id}`} className="font-semibold hover:text-brand hover:underline">{u.name}</Link> },
          { header: "E-mail", cell: (u) => <span className="break-all">{u.email}</span> },
          { header: "Role", cell: (u) => <Badge tone={ROLE_TONE[u.role]}>{ROLE_LABEL[u.role]}</Badge> },
          { header: "Registered", className: "whitespace-nowrap", cell: (u) => formatDate(u.createdAt) },
          { header: "Status", cell: (u) => (u.status === "ACTIVE" ? <Badge tone="success">Active</Badge> : <Badge tone="danger">Deactivated</Badge>) },
          { header: "E-mail verified", cell: (u) => (u.emailVerifiedAt ? <Badge tone="success">Verified</Badge> : <Badge tone="neutral">Not verified</Badge>) },
          { header: "Orders", className: "tabular", cell: (u) => u._count.orders },
        ]}
      />
      <Pagination className="mt-6" page={page} pageCount={pageCount} hrefFor={(n) => hrefWith("/admin/users", sp, { page: n })} />
    </>
  );
}
