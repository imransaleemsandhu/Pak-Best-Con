import "server-only";
import { cookies } from "next/headers";

/**
 * E-mail verification: the browser keeps the `otpId` of its open code in an httpOnly cookie (one per area), so
 * the code-entry page and its actions know which record to check. The code itself is never stored in the browser.
 */
export type OtpFlow = "CUSTOMER" | "ADMIN";

const OTP_COOKIES: Record<OtpFlow, string> = { CUSTOMER: "pbc_otp", ADMIN: "pbc_admin_otp" };
const MAX_AGE_SECONDS = 30 * 60;

function options(maxAge: number) {
  return { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge };
}

export async function setOtpCookie(flow: OtpFlow, token: string): Promise<void> {
  (await cookies()).set(OTP_COOKIES[flow], token, options(MAX_AGE_SECONDS));
}

export async function readOtpCookie(flow: OtpFlow): Promise<string | undefined> {
  return (await cookies()).get(OTP_COOKIES[flow])?.value;
}

export async function clearOtpCookie(flow: OtpFlow): Promise<void> {
  (await cookies()).delete(OTP_COOKIES[flow]);
}
