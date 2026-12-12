import "server-only";
import { emailProvider, isEmailDeliveryConfigured } from "@/lib/email";
import { otpEmail, type OtpEmailKind } from "@/lib/email-templates/otp";
import { AppError } from "@/lib/errors";
import { OTP_POLICY } from "@/services/otp";

/**
 * Delivery of one-time codes (kept apart from the code logic in services/otp.ts) through the configured provider
 * (src/lib/email.ts): Resend when RESEND_API_KEY is set, otherwise Gmail SMTP when EMAIL_USER/EMAIL_PASS are set.
 * Messages are marked `sensitive`, so no provider ever logs the code.
 */
export async function sendOtpEmail(input: { to: string; name: string; code: string; kind: OtpEmailKind }): Promise<boolean> {
  const minutes = OTP_POLICY.ttlMinutes[input.kind === "reset" ? "PASSWORD_RESET" : "EMAIL_VERIFICATION"];
  const message = otpEmail({ name: input.name, code: input.code, minutes, kind: input.kind });
  const { delivered } = await emailProvider().send({ to: input.to, ...message, sensitive: true });
  return delivered;
}

/** Connect and authenticate without sending (used where nothing is sent, so failures look the same). */
export async function checkOtpDelivery(): Promise<boolean> {
  return (await emailProvider().check?.()) ?? true;
}

export const EMAIL_SEND_FAILED = "We could not send the e-mail right now. Please try again in a few minutes.";

/** Refuse to start a code flow when no real e-mail provider is configured (a code that cannot arrive is useless). */
export function assertOtpDeliveryAvailable(): void {
  if (!isEmailDeliveryConfigured()) {
    throw new AppError("UNAVAILABLE", "E-mail codes are not available right now: the e-mail service is not configured. Please contact us.");
  }
}
