"use server";

import { redirect } from "next/navigation";
import { clientMeta, destroySession, getAdminSession } from "@/lib/auth/session";
import { adminAllowedEmails } from "@/lib/env";
import { parseOrThrow, runAction, type ActionResult } from "@/lib/errors";
import { adminLoginSchema, DEV_ADMIN_USERNAME, forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema, type LoginInput, type RegisterInput, type ResetPasswordInput } from "@/lib/validation/auth";
import { authenticate, registerCustomer, requestPasswordReset, resetPassword } from "@/services/auth";
import { audit } from "@/services/audit";
import { mergeGuestCart } from "@/services/cart";

/** Only allow same-site relative redirects (prevents open-redirect abuse of ?next=). */
function safeNext(next: string | undefined, fallback: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

export async function loginAction(input: LoginInput, next?: string): Promise<ActionResult<{ redirectTo: string }>> {
  return runAction(async () => {
    const data = parseOrThrow(loginSchema, input);
    const { ip } = await clientMeta();
    const user = await authenticate(data.email, data.password, "CUSTOMER", ip);
    await mergeGuestCart(user.id);
    return { redirectTo: safeNext(next, "/account") };
  });
}

export async function registerAction(input: RegisterInput, next?: string): Promise<ActionResult<{ redirectTo: string }>> {
  return runAction(async () => {
    const data = parseOrThrow(registerSchema, input);
    const { ip } = await clientMeta();
    const user = await registerCustomer(data, ip);
    await mergeGuestCart(user.id);
    return { redirectTo: safeNext(next, "/account") };
  });
}

export async function signOutAction(): Promise<void> {
  await destroySession("CUSTOMER");
  redirect("/");
}

export async function forgotPasswordAction(input: { email: string }): Promise<ActionResult<null>> {
  return runAction(async () => {
    const data = parseOrThrow(forgotPasswordSchema, input);
    const { ip } = await clientMeta();
    await requestPasswordReset(data.email, ip);
    return null;
  }, "If an account exists for that e-mail, a reset link has been sent.");
}

export async function resetPasswordAction(input: ResetPasswordInput): Promise<ActionResult<null>> {
  return runAction(async () => {
    const data = parseOrThrow(resetPasswordSchema, input);
    await resetPassword(data.token, data.password);
    return null;
  }, "Your password has been updated. Please sign in.");
}

// ───────────── Admin ─────────────

export async function adminLoginAction(input: LoginInput): Promise<ActionResult<{ redirectTo: string }>> {
  return runAction(async () => {
    const data = parseOrThrow(adminLoginSchema, input);
    const { ip } = await clientMeta();
    // Local development convenience: "admin" signs in as the authorised administrator. Never in production.
    const email = data.email === DEV_ADMIN_USERNAME && process.env.NODE_ENV !== "production" ? (adminAllowedEmails()[0] ?? data.email) : data.email;
    await authenticate(email, data.password, "ADMIN", ip);
    return { redirectTo: "/admin" };
  });
}

export async function adminSignOutAction(): Promise<void> {
  const user = await getAdminSession();
  if (user) await audit(user.id, "auth.admin.logout", "User", user.id);
  await destroySession("ADMIN");
  redirect("/admin/login");
}
