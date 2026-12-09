import type { Metadata } from "next";
import { ChangePasswordForm } from "@/features/account/account-forms";
import { requireCustomerPage } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Password", robots: { index: false } };

export default async function SecurityPage() {
  await requireCustomerPage("/account/security");
  return (
    <section className="rounded-[var(--radius-lg)] border border-line bg-white p-5 sm:p-8">
      <h2 className="font-display text-xl font-semibold">Change password</h2>
      <p className="mb-6 mt-1 text-sm text-muted">Changing your password signs you out on every other device.</p>
      <ChangePasswordForm />
    </section>
  );
}
