import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/ui";
import { CommerceForm, WhatsAppForm } from "@/features/admin/settings-forms";
import { requireStaffPage } from "@/lib/auth/guards";
import { normaliseWhatsAppNumber } from "@/lib/whatsapp";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await requireStaffPage("settings:write");
  const s = await getSettings();
  return (
    <div className="max-w-4xl space-y-6">
      <AdminPageHeader title="Settings" description="Checkout options and WhatsApp. Secrets (database, e-mail, storage keys) are configured on the server, never here." />
      <WhatsAppForm initial={s.whatsapp} envConfigured={normaliseWhatsAppNumber(process.env.WHATSAPP_NUMBER) !== null} />
      <CommerceForm initial={s.commerce} />
    </div>
  );
}
