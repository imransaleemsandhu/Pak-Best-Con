"use server";

import { cookies } from "next/headers";
import { clientMeta, destroySession, getAdminSession } from "@/lib/auth/session";
import { clearOtpCookie, readOtpCookie, setOtpCookie } from "@/lib/auth/otp-cookie";
import { adminAllowedEmails } from "@/lib/env";
import { parseOrThrow, runAction, type ActionResult } from "@/lib/errors";
import {
  adminLoginSchema,
  ADMIN_USERNAME,
  loginSchema,
  otpCodeSchema,
  registerSchema,
  type LoginInput,
  type OtpCodeInput,
  type RegisterInput,
} from "@/lib/validation/auth";
import { authenticate, completeVerifiedSignIn, discardUnverifiedRegistration, registerCustomer } from "@/services/auth";
import { audit } from "@/services/audit";
import { CART_COOKIE, mergeGuestCart } from "@/services/cart";
import { confirmEmailVerification, resendEmailVerification, startEmailVerification } from "@/services/email-verification";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { verifyTurnstile } from "@/lib/turnstile";

/** Only allow same-site relative redirects (prevents open-redirect abuse of ?next=). */
const safeNext = safeRedirectPath;

const VERIFY_PAGE = { CUSTOMER: "/verify-email", ADMIN: "/admin/verify" } as const;

/** Start an e-mail OTP for an account whose e-mail is not verified yet; returns the verification page. */
async function startVerification(userId: string, area: "CUSTOMER" | "ADMIN", redirectTo: string, ip: string): Promise<string> {
  const token = await startEmailVerification({ userId, area, redirectTo, ip });
  await setOtpCookie(area, token);
  return VERIFY_PAGE[area];
}

export async function loginAction(input: LoginInput, next?: string, turnstileToken?: string | null): Promise<ActionResult<{ redirectTo: string }>> {
  return runAction(async () => {
    const data = parseOrThrow(loginSchema, input);
    const { ip } = await clientMeta();
    await verifyTurnstile(turnstileToken, ip, "login");
    const target = safeNext(next, "/account");
    const user = await authenticate(data.email, data.password, "CUSTOMER", ip);
    if (user.pendingVerification) return { redirectTo: await startVerification(user.id, "CUSTOMER", target, ip) };
    await mergeGuestCart(user.id);
    return { redirectTo: target };
  });
}

export async function registerAction(input: RegisterInput, next?: string, turnstileToken?: string | null): Promise<ActionResult<{ redirectTo: string }>> {
  return runAction(async () => {
    const data = parseOrThrow(registerSchema, input);
    const { ip } = await clientMeta();
    await verifyTurnstile(turnstileToken, ip, "register");
    const target = safeNext(next, "/account");
    const user = await registerCustomer(data, ip);
    // Mandatory e-mail verification: no session until the e-mailed code is entered.
    try {
      return { redirectTo: await startVerification(user.id, "CUSTOMER", target, ip) };
    } catch (error) {
      await discardUnverifiedRegistration(user.id);
      throw error;
    }
  });
}

/**
 * Customer sign-out: deletes the session row (the token stops working everywhere), clears the auth cookies
 * and any guest cart/verification cookies. The client then replaces the page with /login (full navigation,
 * so no client-side cache of account pages survives).
 */
export async function signOutAction(): Promise<{ redirectTo: string }> {
  await destroySession("CUSTOMER");
  await clearOtpCookie("CUSTOMER");
  (await cookies()).delete(CART_COOKIE);
  return { redirectTo: "/login" };
}

// Forgot password: JSON APIs in src/app/api/auth/{generate-otp,verify-otp,reset-password} (services/password-reset.ts).

// ───────────── E-mail verification (both areas) ─────────────

export async function verifyOtpAction(area: "CUSTOMER" | "ADMIN", input: OtpCodeInput): Promise<ActionResult<{ redirectTo: string }>> {
  return runAction(async () => {
    const zone = area === "ADMIN" ? "ADMIN" : "CUSTOMER";
    const { code } = parseOrThrow(otpCodeSchema, input);
    const { ip } = await clientMeta();
    const outcome = await confirmEmailVerification(await readOtpCookie(zone), zone, code, ip);
    await completeVerifiedSignIn(outcome.userId, zone, ip);
    await clearOtpCookie(zone);
    if (zone === "CUSTOMER") await mergeGuestCart(outcome.userId);
    return { redirectTo: safeNext(outcome.redirectTo, zone === "ADMIN" ? "/admin" : "/account") };
  });
}

export async function resendOtpAction(area: "CUSTOMER" | "ADMIN"): Promise<ActionResult<null>> {
  return runAction(async () => {
    const zone = area === "ADMIN" ? "ADMIN" : "CUSTOMER";
    const { ip } = await clientMeta();
    const token = await resendEmailVerification(await readOtpCookie(zone), zone, ip);
    await setOtpCookie(zone, token);
    return null;
  }, "A new code has been sent. Earlier codes no longer work.");
}

// ───────────── Admin ─────────────

export async function adminLoginAction(input: LoginInput, turnstileToken?: string | null): Promise<ActionResult<{ redirectTo: string }>> {
  return runAction(async () => {
    const data = parseOrThrow(adminLoginSchema, input);
    const { ip } = await clientMeta();
    await verifyTurnstile(turnstileToken, ip, "admin-login");
    // "admin" signs in as the authorised administrator (owner decision, also in production).
    const email = data.email === ADMIN_USERNAME ? (adminAllowedEmails()[0] ?? data.email) : data.email;
    const user = await authenticate(email, data.password, "ADMIN", ip);
    if (user.pendingVerification) return { redirectTo: await startVerification(user.id, "ADMIN", "/admin", ip) };
    return { redirectTo: "/admin" };
  });
}

/** Admin sign-out: audit, delete the admin session, clear cookies; the client replaces the page with /admin/login. */
export async function adminSignOutAction(): Promise<{ redirectTo: string }> {
  const user = await getAdminSession();
  if (user) await audit(user.id, "auth.admin.logout", "User", user.id);
  await destroySession("ADMIN");
  await clearOtpCookie("ADMIN");
  return { redirectTo: "/admin/login" };
}
