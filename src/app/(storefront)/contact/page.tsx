import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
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
      <section className="border-b border-line bg-mist">
        <div className="container-wide py-10 sm:py-14">
          <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/contact", label: "Contact" }]} />
          <h1 className="text-h1 mt-4">Contact & quotations</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-soft">Tell us what you need — product questions, bulk quantities, custom manufacturing or export. The right company in the group will reply.</p>
        </div>
      </section>
      <div className="container-wide grid gap-10 py-12 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
        <aside className="space-y-6">
          <ul className="space-y-5">
            {c.phones.length > 0 && (
              <li className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-brand-soft text-brand"><Phone className="size-5" aria-hidden /></span>
                <span>
                  <span className="block font-semibold">Phone</span>
                  {c.phones.map((p) => (
                    <a key={p} href={`tel:${p.replace(/[^\d+]/g, "")}`} className="block text-ink-soft hover:text-brand">{p}</a>
                  ))}
                </span>
              </li>
            )}
            {c.email && (
              <li className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-brand-soft text-brand"><Mail className="size-5" aria-hidden /></span>
                <span>
                  <span className="block font-semibold">E-mail</span>
                  <a href={`mailto:${c.email}`} className="break-all text-ink-soft hover:text-brand">{c.email}</a>
                </span>
              </li>
            )}
            {c.offices.map((o) => (
              <li key={o.label} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-brand-soft text-brand"><MapPin className="size-5" aria-hidden /></span>
                <span>
                  <span className="block font-semibold">{o.label}</span>
                  <span className="text-ink-soft">{o.address}</span>
                </span>
              </li>
            ))}
            {c.hours && (
              <li className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-brand-soft text-brand"><Clock className="size-5" aria-hidden /></span>
                <span>
                  <span className="block font-semibold">Hours</span>
                  <span className="text-ink-soft">{c.hours}</span>
                </span>
              </li>
            )}
          </ul>
          {wa.number && (
            <div className="rounded-[var(--radius-lg)] border border-line bg-white p-5">
              <p className="font-semibold">Prefer WhatsApp?</p>
              <p className="mb-4 mt-1 text-sm text-ink-soft">Chat with our team directly.</p>
              <WhatsAppButton message={wa.defaultMessage} label="Chat on WhatsApp" showDisclaimer className="[&>a]:w-full" />
            </div>
          )}
        </aside>
        <section className="rounded-[var(--radius-xl)] border border-line bg-white p-6 shadow-card sm:p-8">
          <h2 className="font-display text-xl font-semibold">Send an enquiry</h2>
          <p className="mb-6 mt-1 text-sm text-muted">Our team will reply by e-mail or phone.</p>
          <EnquiryForm type="GENERAL" showQuantity />
        </section>
      </div>
    </>
  );
}
