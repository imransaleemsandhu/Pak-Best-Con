import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, Panel } from "@/components/admin/ui";
import { STATUS_TONE } from "@/components/orders/order-detail";
import { Badge } from "@/components/ui/misc";
import { CustomerStatusButton } from "@/features/admin/ops-controls";
import { requireStaffPage } from "@/lib/auth/guards";
import { formatPrice } from "@/lib/money";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { getCustomer } from "@/services/admin/customers";
import { ORDER_STATUS_LABEL } from "@/services/orders/status";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaffPage("customers:read");
  const { id } = await params;
  if (id.length > 40) notFound();
  const c = await getCustomer(id);
  if (!c) notFound();
  return (
    <>
      <AdminPageHeader
        back={{ href: "/admin/customers", label: "Customers" }}
        title={c.name}
        description={<>Joined {formatDate(c.createdAt)} · last sign-in {c.lastLoginAt ? formatDate(c.lastLoginAt, true) : "never"} · {c.status === "ACTIVE" ? <Badge tone="success">Active</Badge> : <Badge tone="danger">Disabled</Badge>}</>}
        actions={can(user.role, "customers:write") ? <CustomerStatusButton id={c.id} status={c.status} /> : undefined}
      />
      <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Contact">
            <dl className="space-y-2 text-sm">
              <div><dt className="text-muted">E-mail</dt><dd className="break-all"><a className="text-brand hover:underline" href={`mailto:${c.email}`}>{c.email}</a></dd></div>
              <div><dt className="text-muted">Phone</dt><dd>{c.profile?.phone ?? "—"}</dd></div>
              <div><dt className="text-muted">WhatsApp</dt><dd>{c.profile?.whatsapp ?? "—"}</dd></div>
              <div><dt className="text-muted">Marketing e-mails</dt><dd>{c.profile?.marketingOptIn ? "Opted in" : "Not opted in"}</dd></div>
            </dl>
          </Panel>
          <Panel title="Addresses">
            {c.addresses.length === 0 ? <p className="text-sm text-muted">No saved addresses.</p> : (
              <ul className="space-y-3 text-sm">
                {c.addresses.map((a) => (
                  <li key={a.id}>
                    <p className="font-medium">{a.label || a.fullName} {a.isDefault && <Badge tone="brand">Default</Badge>}</p>
                    <p className="text-muted">{[a.line1, a.line2, a.city, a.province, a.postalCode].filter(Boolean).join(", ")}</p>
                    <p className="text-muted">{a.phone}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
        <div className="min-w-0 space-y-6">
          <Panel title={`Orders (${c.orders.length})`}>
            {c.orders.length === 0 ? <p className="text-sm text-muted">No orders yet.</p> : (
              <ul className="divide-y divide-line text-sm">
                {c.orders.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <Link href={`/admin/orders/${o.id}`} className="font-semibold text-brand hover:underline">{o.orderNumber}</Link>
                    <span className="text-muted">{formatDate(o.createdAt)}</span>
                    <Badge tone={STATUS_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge>
                    <span className="tabular">{formatPrice(o.totalMinor)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Enquiries">
            {c.enquiries.length === 0 ? <p className="text-sm text-muted">No enquiries.</p> : (
              <ul className="divide-y divide-line text-sm">
                {c.enquiries.map((e) => (
                  <li key={e.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                    <span>{e.subject || e.type.toLowerCase()}</span>
                    <span className="text-muted">{e.status.toLowerCase()} · {formatDate(e.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
