import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/ui";
import { AnnouncementForm, ContactForm, HeroForm, ServicesForm } from "@/features/admin/settings-forms";
import { requireStaffPage } from "@/lib/auth/guards";
import { getServiceOffers, getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Content" };
export const dynamic = "force-dynamic";

export default async function ContentPage() {
  await requireStaffPage("content:write");
  const [s, offers] = await Promise.all([getSettings(), getServiceOffers()]);
  return (
    <div className="max-w-4xl space-y-6">
      <AdminPageHeader title="Website content" description={<>Homepage text, announcement, contact details and the service fee schedule. Company pages are edited under <Link href="/admin/divisions" className="font-semibold text-brand hover:underline">Companies</Link>.</>} />
      <AnnouncementForm initial={s.announcement} />
      <HeroForm initial={s.hero} />
      <ContactForm initial={s.contact} />
      <ServicesForm initial={offers} />
    </div>
  );
}
