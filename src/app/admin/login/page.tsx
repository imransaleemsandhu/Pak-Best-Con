import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/auth-forms";
import { getAdminSession } from "@/lib/auth/session";
import { isStaffRole } from "@/lib/permissions";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  const user = await getAdminSession();
  if (user && isStaffRole(user.role)) redirect("/admin");
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-ink p-4">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-20" aria-hidden />
      <div className="pointer-events-none absolute -right-32 -top-32 size-[30rem] rounded-full bg-brand/35 blur-3xl" aria-hidden />
      <div className="relative w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Image src="/images/brand/logo/pakbestcon-logo-on-dark.svg" alt="PakBestCon" width={232} height={40} className="h-9 w-auto" priority />
        </div>
        <div className="rounded-[var(--radius-lg)] bg-white p-6 shadow-pop sm:p-8">
          <h1 className="font-display text-xl font-semibold">Admin sign in</h1>
          <p className="mb-6 mt-1 text-sm text-muted">Authorised staff only. Activity is logged.</p>
          <LoginForm area="ADMIN" />
        </div>
      </div>
    </main>
  );
}
