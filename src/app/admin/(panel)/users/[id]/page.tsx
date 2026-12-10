import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, Panel } from "@/components/admin/ui";
import { Badge } from "@/components/ui/misc";
import { UserRoleControl, UserStatusButton } from "@/features/admin/user-controls";
import { ROLE_LABEL } from "@/features/admin/user-roles";
import { requireStaffPage } from "@/lib/auth/guards";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { getUserDetail } from "@/services/admin/users";

export const metadata: Metadata = { title: "User" };

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireStaffPage("users:read");
  const { id } = await params;
  if (id.length > 40) notFound();
  const u = await getUserDetail(id);
  if (!u) notFound();
  const isSelf = u.id === actor.id;
  const editable = can(actor.role, "users:write") && !isSelf && !u.isPrimaryAdmin;
  const lockReason = isSelf ? "This is your own account — another administrator must change your role or status." : u.isPrimaryAdmin ? "Primary administrator — protected from role and status changes." : null;
  const rows: [string, React.ReactNode][] = [
    ["E-mail", <a key="e" className="break-all text-brand hover:underline" href={`mailto:${u.email}`}>{u.email}</a>],
    ["E-mail verified", u.emailVerifiedAt ? `Yes, ${formatDate(u.emailVerifiedAt, true)}` : "Not verified"],
    ["Role", ROLE_LABEL[u.role]],
    ["Registered", formatDate(u.createdAt, true)],
    ["Last sign-in", u.lastLoginAt ? formatDate(u.lastLoginAt, true) : "Never"],
    ["Signed-in devices", String(u.activeSessions)],
    ["Phone", u.profile?.phone ?? "—"],
    ["WhatsApp", u.profile?.whatsapp ?? "—"],
  ];
  return (
    <>
      <AdminPageHeader
        back={{ href: "/admin/users", label: "Users" }}
        title={u.name}
        description={
          <>
            {ROLE_LABEL[u.role]} · {u.status === "ACTIVE" ? <Badge tone="success">Active</Badge> : <Badge tone="danger">Deactivated</Badge>}{" "}
            {u.emailVerifiedAt ? <Badge tone="success">E-mail verified</Badge> : <Badge tone="neutral">E-mail not verified</Badge>}
          </>
        }
        actions={editable ? <UserStatusButton id={u.id} status={u.status} /> : undefined}
      />
      <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Access">
            {editable ? <UserRoleControl id={u.id} role={u.role} name={u.name} /> : <p className="text-sm text-muted">{lockReason ?? "You can view this account but not change it."}</p>}
          </Panel>
          <Panel title="Account">
            <dl className="space-y-2 text-sm">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-muted">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        </div>
        <div className="min-w-0 space-y-6">
          <Panel title="Activity">
            <p className="mb-3 text-sm text-muted">
              {u._count.orders} order{u._count.orders === 1 ? "" : "s"} · {u._count.enquiries} enquir{u._count.enquiries === 1 ? "y" : "ies"} · {u._count.addresses} saved address{u._count.addresses === 1 ? "" : "es"} · {u._count.favourites} wishlist item{u._count.favourites === 1 ? "" : "s"}
              {u.role === "CUSTOMER" && (
                <>
                  {" "}·{" "}
                  <Link href={`/admin/customers/${u.id}`} className="font-semibold text-brand hover:underline">Orders and addresses</Link>
                </>
              )}
            </p>
            {u.recentActivity.length === 0 ? (
              <p className="text-sm text-muted">No recorded account activity.</p>
            ) : (
              <ul className="divide-y divide-line text-sm">
                {u.recentActivity.map((a) => (
                  <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                    <span className="font-mono text-xs">{a.action}</span>
                    <span className="text-muted">{a.actor?.name ?? "System"} · {formatDate(a.createdAt, true)}</span>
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
