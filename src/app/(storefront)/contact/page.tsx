import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";
import { EnquiryForm } from "@/features/enquiries/enquiry-form";
import { WhatsAppButton } from "@/features/whatsapp/whatsapp-button";
import { getSettings, getWhatsAppConfig } from "@/services/settings";

export const metadata: Metadata = {
  title: "Contact & quotations",
  description: "Contact the PakBestCon group for product enquiries, quotations, bulk and export orders.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const [settings, wa] = await Promise.all([getSettings(), getWhatsAppConfig()]);
  const c = settings.contact;
  return (
    <>
      <PageBanner tone="night" title="Contact & quotations" crumbs={[{ href: "/", label: "Home" }, { href: "/contact", label: "Contact" }]} intro="Tell us what you need — product questions, bulk quantities, custom manufacturing or export. The right company in the group will reply." />
      <div className="container-wide grid gap-10 py-12 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
        <aside className="space-y-6">
          <ul className="space-y-5">
            {c.phones.length > 0 && (
              <li className="flex gap-3.5 border-b border-line pb-5">
                <span className="mt-0.5 shrink-0 text-ink"><Phone className="size-[1.125rem]" strokeWidth={1.75} aria-hidden /></span>
                <span>
                  <span className="block font-semibold">Phone</span>
                  {c.phones.map((p) => (
                    <a key={p} href={`tel:${p.replace(/[^\d+]/g, "")}`} className="block text-ink-soft hover:text-brand">{p}</a>
                  ))}
                </span>
              </li>
            )}
            {c.email && (
              <li className="flex gap-3.5 border-b border-line pb-5">
                <span className="mt-0.5 shrink-0 text-ink"><Mail className="size-[1.125rem]" strokeWidth={1.75} aria-hidden /></span>
                <span>
                  <span className="block font-semibold">E-mail</span>
                  <a href={`mailto:${c.email}`} className="break-all text-ink-soft hover:text-brand">{c.email}</a>
                </span>
              </li>
            )}
            {c.offices.map((o) => (
              <li key={o.label} className="flex gap-3.5 border-b border-line pb-5">
                <span className="mt-0.5 shrink-0 text-ink"><MapPin className="size-[1.125rem]" strokeWidth={1.75} aria-hidden /></span>
                <span>
                  <span className="block font-semibold">{o.label}</span>
                  <span className="text-ink-soft">{o.address}</span>
                </span>
              </li>
            ))}
            {c.hours && (
              <li className="flex gap-3.5 border-b border-line pb-5">
                <span className="mt-0.5 shrink-0 text-ink"><Clock className="size-[1.125rem]" strokeWidth={1.75} aria-hidden /></span>
                <span>
                  <span className="block font-semibold">Hours</span>
                  <span className="text-ink-soft">{c.hours}</span>
                </span>
              </li>
            )}
          </ul>
          {wa.number && (
            <div>
              <p className="font-semibold">Prefer WhatsApp?</p>
              <p className="mb-4 mt-1 text-sm text-ink-soft">Chat with our team directly.</p>
              <WhatsAppButton message={wa.defaultMessage} label="Chat on WhatsApp" variant="secondary" showDisclaimer />
            </div>
          )}
        </aside>
        <section className="rounded-[var(--radius-lg)] bg-tile p-6 sm:p-10">
          <h2 className="text-h3">Send an enquiry</h2>
          <p className="mb-6 mt-1 text-sm text-muted">Our team will reply by e-mail or phone.</p>
          <EnquiryForm type="GENERAL" showQuantity />
        </section>
      </div>
    </>
  );
}
