import { clientIp, jsonPost } from "@/lib/http";
import { generateOtpSchema } from "@/lib/validation/auth";
import { generatePasswordResetOtp } from "@/services/password-reset";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/generate-otp  { email } → { success, message, otpId, maskedEmail, expiresInMinutes, resendAfterSeconds }
 * Same answer for known and unknown addresses. Also used to resend (the previous code stops working).
 */
export const POST = jsonPost(generateOtpSchema, async ({ email }, request) => {
  const data = await generatePasswordResetOtp(email, clientIp(request));
  return { message: "If an account exists for this e-mail address, a verification code has been sent to it.", data: { ...data } };
});
