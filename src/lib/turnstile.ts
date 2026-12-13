import "server-only";
import { randomUUID } from "node:crypto";
import { AppError } from "@/lib/errors";

/**
 * Cloudflare Turnstile server-side verification (https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).
 * The browser's "success" is never trusted: every protected request carries the widget token, which is verified here
 * against Cloudflare with the secret key. Tokens are single-use and expire after 300 s (Cloudflare enforces both).
 *
 * Configuration: NEXT_PUBLIC_TURNSTILE_SITE_KEY (browser) + TURNSTILE_SECRET_KEY (server only).
 * - Production without a secret → requests are refused (the check is never silently disabled).
 * - Production with Cloudflare's public test secrets → refused (they accept every token).
 * - Development/test without a secret → the check is skipped (local work without a widget).
 */
const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TIMEOUT_MS = 5_000;
/** Cloudflare's documented dummy secrets (always pass / always fail / token already spent). */
const TEST_SECRETS = new Set(["1x0000000000000000000000000000000AA", "2x0000000000000000000000000000000AA", "3x0000000000000000000000000000000AA"]);

export type TurnstileAction = "login" | "register" | "password-reset" | "admin-login" | "enquiry";

const FAILED = "The security check did not complete. Please try it again.";

function secretKey(): string | null {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim() || null;
  if (process.env.NODE_ENV === "production") {
    if (!secret) {
      console.error("[turnstile] TURNSTILE_SECRET_KEY is not set; refusing protected requests");
      throw new AppError("UNAVAILABLE", "Sign-in protection is not available right now. Please try again later.");
    }
    if (TEST_SECRETS.has(secret)) {
      console.error("[turnstile] a Cloudflare test secret is configured in production; refusing protected requests");
      throw new AppError("UNAVAILABLE", "Sign-in protection is not available right now. Please try again later.");
    }
  }
  return secret;
}

interface SiteVerifyResponse {
  success: boolean;
  "error-codes"?: string[];
  action?: string;
  hostname?: string;
}

/** Throws a VALIDATION AppError unless `token` is a fresh, valid Turnstile token for this site. */
export async function verifyTurnstile(token: string | null | undefined, ip: string, action: TurnstileAction): Promise<void> {
  const secret = secretKey();
  if (!secret) return; // development/test without a widget
  if (!token || typeof token !== "string" || token.length > 2048) {
    throw new AppError("VALIDATION", "Please complete the security check.", { turnstile: ["Please complete the security check."] });
  }

  const body = new URLSearchParams({ secret, response: token, idempotency_key: randomUUID() });
  if (ip && ip !== "unknown") body.set("remoteip", ip);

  let result: SiteVerifyResponse;
  try {
    const res = await fetch(VERIFY_URL, { method: "POST", body, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
    result = (await res.json()) as SiteVerifyResponse;
  } catch (error) {
    console.error("[turnstile] verification request failed", error instanceof Error ? error.name : "unknown");
    throw new AppError("UNAVAILABLE", "The security check could not be verified. Please try again.");
  }

  if (!result.success) {
    // Error codes are not secret (e.g. timeout-or-duplicate, invalid-input-response); never log the token.
    console.warn("[turnstile] rejected", action, (result["error-codes"] ?? []).join(","));
    throw new AppError("VALIDATION", FAILED, { turnstile: [FAILED] });
  }
  // Test secrets return no action; real widgets echo the action set on the client.
  if (result.action && result.action !== action) {
    console.warn("[turnstile] action mismatch", action, result.action);
    throw new AppError("VALIDATION", FAILED, { turnstile: [FAILED] });
  }
}
