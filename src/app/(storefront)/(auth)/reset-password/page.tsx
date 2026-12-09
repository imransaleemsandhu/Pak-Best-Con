import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/layout/auth-shell";
import { FormMessage } from "@/components/ui/field";
import { ResetPasswordForm } from "@/features/auth/auth-forms";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false, follow: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const token = firstParam((await searchParams).token) ?? "";
  return (
    <AuthShell title="Choose a new password" description="Reset links expire after a short time and can be used once.">
      {token.length >= 20 ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="space-y-4">
          <FormMessage>This reset link is incomplete or invalid.</FormMessage>
          <Link href="/forgot-password" className="text-sm font-semibold text-brand hover:underline">
            Request a new link
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
