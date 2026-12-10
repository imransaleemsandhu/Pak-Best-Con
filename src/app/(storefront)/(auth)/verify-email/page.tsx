import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/layout/auth-shell";
import { OtpForm } from "@/features/auth/otp-form";
import { readOtpCookie } from "@/lib/auth/otp-cookie";
import { getCustomerSession } from "@/lib/auth/session";
import { getEmailVerificationChallenge } from "@/services/email-verification";

export const metadata: Metadata = { title: "Verify your e-mail", robots: { index: false } };

/** Second sign-in step for accounts whose e-mail is not verified yet (see services/otp.ts). */
export default async function VerifyEmailPage() {
  if (await getCustomerSession()) redirect("/account");
  const challenge = await getEmailVerificationChallenge(await readOtpCookie("CUSTOMER"), "CUSTOMER");
  if (!challenge) redirect("/login");
  return (
    <AuthShell
      title="Check your e-mail"
      description={
        <>
          We sent a 6-digit code to <strong className="font-semibold text-ink">{challenge.maskedEmail}</strong>. Enter it to verify your e-mail
          address and finish signing in.
        </>
      }
      footer={
        <>
          Wrong account?{" "}
          <Link href="/login" className="font-semibold text-brand hover:underline">
            Sign in again
          </Link>
        </>
      }
    >
      <OtpForm flow="CUSTOMER" resendAvailableAt={challenge.resendAvailableAt.toISOString()} />
    </AuthShell>
  );
}
