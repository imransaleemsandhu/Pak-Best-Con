import type { Metadata } from "next";
import Link from "next/link";
import { PageBanner } from "@/components/layout/page-banner";
import { ArrowLink } from "@/components/ui/arrow-link";
import type { ServiceOfferId } from "@/config/services";
import { SourcingRequestForm } from "@/features/enquiries/sourcing-request-form";
import { countryOptions } from "@/lib/customs/countries";
import { getServiceOffers, getSettings } from "@/services/settings";

export const metadata: Metadata = {
  title: "Tell us what you need — global product & business requirements",
  description: "Need a product, supplier, manufacturing partner or business solution in any country? Send PakBestCon your requirement.",
  alternates: { canonical: "/sourcing" },
};

const STEPS = [
  { title: "Send your requirement", text: "What you need, where it must go, the quantity and your target price." },
  { title: "We review it", text: "Our team studies the requirement and replies by e-mail or phone." },
  { title: "Agree the scope", text: "You receive the recommended service and its fee in writing before any work starts." },
];

/** "Tell us what you need" (owner reference 2026-12-16): a structured requirement form for buyers in any country. */
export default async function SourcingPage({ searchParams }: { searchParams: Promise<{ service?: string | string[] }> }) {
  const [settings, sp, all] = await Promise.all([getSettings(), searchParams, getServiceOffers()]);
  const services = all.filter((o) => o.visible).map((o) => ({ value: o.id, label: o.title }));
  const requested = typeof sp.service === "string" ? sp.service : undefined;
  const defaultService = services.some((s) => s.value === requested) ? (requested as ServiceOfferId) : undefined;
  const email = settings.contact.email;

  return (
    <>
      <PageBanner
        title="Tell us what you need"
        crumbs={[{ href: "/", label: "Home" }, { href: "/services", label: "Services & fees" }, { href: "/sourcing", label: "Tell us what you need" }]}
        intro="Do you need a product, a supplier, a manufacturing partner or a business solution in any country of the world? Tell us your requirement."
      />
      <div className="container-wide section-y-sm grid items-start gap-11 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="border border-line p-[clamp(1.375rem,3vw,2.5rem)]" aria-labelledby="req-heading">
          <h2 id="req-heading" className="text-h2">
            Global product &amp; business requirements
          </h2>
          <p className="mb-7 mt-2 text-ink-soft">The more detail you give, the faster we can find the right supplier or solution.</p>
          <SourcingRequestForm countries={countryOptions()} services={services} defaultService={defaultService} />
        </section>

        <aside className="grid content-start gap-4" aria-label="How it works">
          <div className="border border-line p-7">
            <p className="eyebrow">How it works</p>
            <ol className="mt-5 space-y-5">
              {STEPS.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[2.25rem_1fr] gap-3">
                  <span aria-hidden className="flex size-9 items-center justify-center bg-ink text-sm font-semibold text-white tabular">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block font-semibold text-ink">{s.title}</span>
                    <span className="mt-1 block text-[0.9375rem] text-ink-soft">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="flex flex-col gap-2.5 bg-tile p-7">
            <h3 className="text-xl font-semibold">Service fees</h3>
            <p className="text-[0.9375rem] text-ink-soft">Consultation, sourcing and retainer fees are published in US dollars.</p>
            <ArrowLink href="/services">See the fee schedule</ArrowLink>
          </div>
          {email && (
            <div className="flex flex-col gap-2.5 border border-line p-7">
              <h3 className="text-xl font-semibold">Prefer e-mail?</h3>
              <p className="text-[0.9375rem] text-ink-soft">
                Write to{" "}
                <a href={`mailto:${email}`} className="break-all text-brand hover:underline">
                  {email}
                </a>
                , or use the <Link href="/contact" className="text-brand hover:underline">contact page</Link>.
              </p>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
