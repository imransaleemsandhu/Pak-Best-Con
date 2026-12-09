import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/layout/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/auth-forms";
import { isEmailDeliveryConfigured } from "@/lib/email";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot your password?"
      description="Enter your account e-mail and we'll send you a link to choose a new password."
      footer={
        <Link href="/login" className="font-semibold text-brand hover:underline">
          Back to sign in
        </Link>
      }
    >
      <ForgotPasswordForm emailConfigured={isEmailDeliveryConfigured()} />
    </AuthShell>
  );
}
