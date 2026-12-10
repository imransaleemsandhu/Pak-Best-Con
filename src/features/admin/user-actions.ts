"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth/guards";
import { parseOrThrow, runAction, type ActionResult } from "@/lib/errors";
import { setUserRole, setUserStatus } from "@/services/admin/users";

const userId = z.string().min(1).max(40);

/** Change a user's role. ADMIN only (users:write); the service refuses self-changes and the primary admin. */
export async function setUserRoleAction(id: string, role: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const actor = await requireStaff("users:write");
    await setUserRole(parseOrThrow(userId, id), parseOrThrow(z.enum(["CUSTOMER", "STAFF", "ADMIN"]), role), actor.id);
    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${id}`);
    return null;
  }, "Role updated. The user has been signed out and gets the new access at the next sign-in.");
}

/** Activate or deactivate any account (users:write). Deactivation signs the user out everywhere. */
export async function setUserStatusAction(id: string, status: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const actor = await requireStaff("users:write");
    const next = parseOrThrow(z.enum(["ACTIVE", "DISABLED"]), status);
    await setUserStatus(parseOrThrow(userId, id), next, actor.id);
    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${id}`);
    return null;
  }, status === "DISABLED" ? "Account deactivated and signed out everywhere." : "Account activated.");
}
