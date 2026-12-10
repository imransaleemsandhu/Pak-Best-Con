import { clientIp, jsonPost } from "@/lib/http";
import { verifyOtpSchema } from "@/lib/validation/auth";
import { verifyPasswordResetOtp } from "@/services/password-reset";

export const dynamic = "force-dynamic";

/** POST /api/auth/verify-otp  { otpId, otp } → { success, message, resetToken, expiresInMinutes } */
export const POST = jsonPost(verifyOtpSchema, async ({ otpId, otp }, request) => {
  const data = await verifyPasswordResetOtp(otpId, otp, clientIp(request));
  return { message: "OTP verified successfully", data: { ...data } };
});
