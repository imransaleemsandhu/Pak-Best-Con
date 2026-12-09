import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/layout/auth-shell";
import { FormMessage } from "@/components/ui/field";
import { LoginForm } from "@/features/auth/auth-forms";
import { getCustomerSession } from "@/lib/auth/session";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const next = firstParam(sp.next);
  if (await getCustomerSession()) redirect(next && /^\/(?![/\\])/.test(next) ? next : "/account");
  return (
    <AuthShell
      title="Sign in"
      description="Welcome back to PakBestCon."
      footer={
        <>
          New here?{" "}
          <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="font-semibold text-brand hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {firstParam(sp.reset) === "1" && (
        <div className="mb-4">
          <FormMessage tone="success">Password updated. Please sign in with your new password.</FormMessage>
        </div>
      )}
      <LoginForm next={next} />
    </AuthShell>
  );
}
