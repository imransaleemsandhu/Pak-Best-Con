import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AdminShell } from "@/components/admin/admin-shell";
import { parseSidebarCookie, SIDEBAR_COOKIE } from "@/components/admin/admin-nav";
import { requireStaffPage } from "@/lib/auth/guards";
import { can, PERMISSIONS } from "@/lib/permissions";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · PakBestCon Admin" }, robots: { index: false, follow: false } };

/** Shell only. Every admin page and action calls its own guard as well — this layout is not the security boundary. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaffPage();
  const permissions = PERMISSIONS.filter((p) => can(user.role, p));
  const prefs = parseSidebarCookie((await cookies()).get(SIDEBAR_COOKIE)?.value);
  return (
    <AdminShell user={{ name: user.name, email: user.email, role: user.role }} permissions={[...permissions]} initialPrefs={prefs}>
      {children}
    </AdminShell>
  );
}
