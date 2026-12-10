import { clientIp, jsonPost } from "@/lib/http";
import { resetPasswordSchema } from "@/lib/validation/auth";
import { resetPasswordWithOtp } from "@/services/password-reset";

export const dynamic = "force-dynamic";

/** POST /api/auth/reset-password  { email, otpId, resetToken, newPassword, confirmPassword } → { success, message } */
export const POST = jsonPost(resetPasswordSchema, async (input, request) => {
  await resetPasswordWithOtp({ email: input.email, otpId: input.otpId, resetToken: input.resetToken, password: input.newPassword, ip: clientIp(request) });
  return { message: "Password reset successfully" };
});
