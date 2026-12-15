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
  const info = "flex flex-col gap-2.5 border border-line p-7";
  const icon = "size-10 text-accent";
  return (
    <>
      <PageBanner title="Contact & quotations" crumbs={[{ href: "/", label: "Home" }, { href: "/contact", label: "Contact" }]} intro="Tell us what you need — product questions, bulk quantities, custom manufacturing or export. The right company in the group will reply." />
      <div className="container-wide section-y-sm grid items-start gap-11 lg:grid-cols-[1fr_25rem]">
        <section className="border border-line p-[clamp(1.375rem,3vw,2.25rem)]" aria-labelledby="enquiry-heading">
          <h2 id="enquiry-heading" className="text-h2">
            Send an enquiry
          </h2>
          <p className="mb-6 mt-2 text-ink-soft">Our team will reply by e-mail or phone.</p>
          <EnquiryForm type="GENERAL" showQuantity />
        </section>
        <aside className="grid content-start gap-4" aria-label="Contact details">
          {c.phones.length > 0 && (
            <div className={info}>
              <Phone className={icon} strokeWidth={1.4} aria-hidden />
              <h3 className="mt-1.5 text-xl font-semibold">Call us</h3>
              <p className="text-[0.9375rem] text-ink-soft">
                {c.phones.map((p) => (
                  <a key={p} href={`tel:${p.replace(/[^\d+]/g, "")}`} className="block w-fit hover:text-brand">
                    {p}
                  </a>
                ))}
              </p>
            </div>
          )}
          {wa.number && (
            <div className={info}>
              <h3 className="text-xl font-semibold">Prefer WhatsApp?</h3>
              <p className="text-[0.9375rem] text-ink-soft">Chat with our team directly.</p>
              <WhatsAppButton message={wa.defaultMessage} label="Chat on WhatsApp" variant="secondary" showDisclaimer />
            </div>
          )}
          {c.email && (
            <div className={info}>
              <Mail className={icon} strokeWidth={1.4} aria-hidden />
              <h3 className="mt-1.5 text-xl font-semibold">E-mail</h3>
              <p className="text-[0.9375rem] text-ink-soft">
                <a href={`mailto:${c.email}`} className="break-all hover:text-brand">
                  {c.email}
                </a>
              </p>
            </div>
          )}
          {c.offices.length > 0 && (
            <div className={info}>
              <MapPin className={icon} strokeWidth={1.4} aria-hidden />
              <h3 className="mt-1.5 text-xl font-semibold">Offices</h3>
              <ul className="space-y-3 text-[0.9375rem] text-ink-soft">
                {c.offices.map((o) => (
                  <li key={o.label}>
                    <span className="block font-medium text-ink">{o.label}</span>
                    {o.address}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {c.hours && (
            <div className={info}>
              <Clock className={icon} strokeWidth={1.4} aria-hidden />
              <h3 className="mt-1.5 text-xl font-semibold">Working hours</h3>
              <p className="text-[0.9375rem] text-ink-soft">{c.hours}</p>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
