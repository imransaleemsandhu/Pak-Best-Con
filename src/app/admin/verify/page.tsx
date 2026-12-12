import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OtpForm } from "@/features/auth/otp-form";
import { readOtpCookie } from "@/lib/auth/otp-cookie";
import { getAdminSession } from "@/lib/auth/session";
import { isStaffRole } from "@/lib/permissions";
import { getEmailVerificationChallenge } from "@/services/email-verification";

export const metadata: Metadata = { title: "Verify your e-mail", robots: { index: false, follow: false } };

/** Admin second step for staff accounts whose e-mail is not verified yet. Same layout as /admin/login. */
export default async function AdminVerifyPage() {
  const user = await getAdminSession();
  if (user && isStaffRole(user.role)) redirect("/admin");
  const challenge = await getEmailVerificationChallenge(await readOtpCookie("ADMIN"), "ADMIN");
  if (!challenge) redirect("/admin/login");
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-brand-deep p-4">
      <div className="relative w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo variant="dark" priority className="h-20" />
        </div>
        <div className="rounded-[var(--radius-lg)] bg-white p-6 shadow-pop sm:p-8">
          <h1 className="font-display text-xl font-semibold">Verify your e-mail</h1>
          <p className="mb-6 mt-1 text-sm text-muted">
            We sent a 6-digit code to <strong className="font-semibold text-ink">{challenge.maskedEmail}</strong>.
          </p>
          <OtpForm flow="ADMIN" resendAvailableAt={challenge.resendAvailableAt.toISOString()} />
          <p className="mt-4 text-center text-sm">
            <Link href="/admin/login" className="font-semibold text-brand hover:underline">Back to sign in</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
