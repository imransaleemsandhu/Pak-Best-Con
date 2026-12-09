import type { Metadata } from "next";
import { ProfileForm } from "@/features/account/account-forms";
import { requireCustomerPage } from "@/lib/auth/guards";
import { formatDate } from "@/lib/utils";
import { getProfile } from "@/services/account";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default async function AccountPage() {
  const user = await requireCustomerPage("/account");
  const profile = await getProfile(user.id);
  return (
    <section className="rounded-[var(--radius-lg)] border border-line bg-white p-5 sm:p-8">
      <h2 className="font-display text-xl font-semibold">Profile</h2>
      <p className="mt-1 text-sm text-muted">Member since {formatDate(profile.createdAt)}</p>
      <div className="mt-6">
        <ProfileForm
          email={profile.email}
          defaults={{ name: profile.name, phone: profile.profile?.phone ?? "", whatsapp: profile.profile?.whatsapp ?? "", marketingOptIn: profile.profile?.marketingOptIn ?? false }}
        />
      </div>
    </section>
  );
}
