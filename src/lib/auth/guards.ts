import "server-only";
import { redirect } from "next/navigation";
import { can, isStaffRole, type Permission } from "@/lib/permissions";
import { AppError } from "@/lib/errors";
import { getAdminSession, getCustomerSession, type SessionUser } from "./session";

/**
 * Authorization guards. Every admin page, server action and route handler must call one of these.
 * The role always comes from the database (via the session), never from the client.
 */

/** For admin pages: redirect to the admin login when there is no valid staff session. */
export async function requireStaffPage(permission: Permission = "dashboard:read"): Promise<SessionUser> {
  const user = await getAdminSession();
  if (!user || !isStaffRole(user.role)) redirect("/admin/login");
  if (!can(user.role, permission)) redirect("/admin?denied=1");
  return user;
}

/** For admin server actions and API routes: throw instead of redirecting. */
export async function requireStaff(permission: Permission): Promise<SessionUser> {
  const user = await getAdminSession();
  if (!user || !isStaffRole(user.role)) throw new AppError("UNAUTHORIZED", "Please sign in to the admin area.");
  if (!can(user.role, permission)) throw new AppError("FORBIDDEN", "You do not have permission to do that.");
  return user;
}

/** For customer account pages. */
export async function requireCustomerPage(returnTo: string): Promise<SessionUser> {
  const user = await getCustomerSession();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}

export async function requireCustomer(): Promise<SessionUser> {
  const user = await getCustomerSession();
  if (!user) throw new AppError("UNAUTHORIZED", "Please sign in to continue.");
  return user;
}
