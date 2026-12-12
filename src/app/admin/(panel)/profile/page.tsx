import type { Metadata } from "next";
import { AdminPageHeader, Panel } from "@/components/admin/ui";
import { ChangePasswordForm } from "@/features/account/account-forms";
import { changeAdminPasswordAction } from "@/features/admin/ops-actions";
import { requireStaffPage } from "@/lib/auth/guards";
import { formatDate } from "@/lib/utils";
import { getAuditLog } from "@/services/admin/dashboard";

export const metadata: Metadata = { title: "Profile" };

export default async function AdminProfilePage() {
  const user = await requireStaffPage("dashboard:read");
  const log = user.role === "ADMIN" ? await getAuditLog(40) : [];
  return (
    <div className="max-w-4xl space-y-6">
      <AdminPageHeader title="Your profile" description={`${user.name} · ${user.email} · ${user.role.toLowerCase()}`} />
      <Panel title="Change password">
        <div className="max-w-md">
          <ChangePasswordForm action={changeAdminPasswordAction} admin />
        </div>
      </Panel>
      <Panel title="Roles & permissions">
        <p className="text-sm text-muted">
          Roles are assigned on the server only — staff cannot raise their own permissions. <strong className="text-ink">Admin</strong> has full access. <strong className="text-ink">Staff</strong> can manage products, stock, images, orders and enquiries, and view customers; it cannot change site settings, categories or customer accounts. New administrators are only created through the server bootstrap with an allow-listed e-mail.
        </p>
      </Panel>
      {user.role === "ADMIN" && (
        <Panel title="Recent admin activity">
          {log.length === 0 ? <p className="text-sm text-muted">No activity yet.</p> : (
            <ul className="divide-y divide-line text-sm">
              {log.map((l) => (
                <li key={l.id} className="flex flex-wrap justify-between gap-2 py-2">
                  <span><code className="text-xs">{l.action}</code> <span className="text-muted">{l.entity}</span></span>
                  <span className="text-xs text-muted">{l.actor?.name ?? "System"} · {formatDate(l.createdAt, true)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </div>
  );
}
