import type { Metadata } from "next";
import Link from "next/link";
import { PageBanner } from "@/components/layout/page-banner";
import { Reveal } from "@/components/motion/reveal";
import { ArrowLink } from "@/components/ui/arrow-link";
import { Button } from "@/components/ui/button";
import { describeServiceFee, formatServiceFee } from "@/config/services";
import { getServiceOffers, getSettings } from "@/services/settings";

export const metadata: Metadata = {
  title: "Global business solutions & sourcing fees",
  description: "PakBestCon's international service fee schedule in US dollars: business consultation, consultancy, global product sourcing, monthly retainers and supply commission.",
  alternates: { canonical: "/services" },
};

export const revalidate = 300;

/**
 * International fee schedule (owner reference 2026-12-16): numbered services, each with a large fee and a one-line
 * scope, separated by hairlines. The first fee is highlighted as the entry point.
 */
export default async function ServicesPage() {
  const [settings, all] = await Promise.all([getSettings(), getServiceOffers()]);
  const offers = all.filter((o) => o.visible);
  const email = settings.contact.email;
  return (
    <>
      <PageBanner
        tone="night"
        title="Global business solutions & product sourcing"
        crumbs={[{ href: "/", label: "Home" }, { href: "/services", label: "Services & fees" }]}
        intro="Consultancy, supplier search and supply for buyers and businesses in any country — from the PakBestCon network."
      >
        <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
          <Button asChild size="lg" variant="inverse">
            <Link href="/sourcing">Tell us what you need</Link>
          </Button>
          {email && (
            <p className="text-night-muted">
              E-mail:{" "}
              <a href={`mailto:${email}`} className="break-all text-white underline-offset-4 hover:text-signal hover:underline">
                {email}
              </a>
            </p>
          )}
        </div>
      </PageBanner>

      <section className="container-wide section-y grid items-start gap-[clamp(2rem,5vw,4.5rem)] lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]" aria-labelledby="fees-heading">
        <Reveal className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
          <p className="eyebrow">International fee schedule</p>
          <h2 id="fees-heading" className="text-h1 mt-3.5">
            Our service fees
          </h2>
          <p className="text-lead mt-5">Launch prices in US dollars for clients worldwide.</p>
          <p className="mt-4 text-ink-soft">
            These are {`PakBestCon's`} own service fees — not government or regulated rates of any country. The scope and the final fee are confirmed with you in writing before any work starts.
          </p>
        </Reveal>

        {offers.length === 0 ? (
          <p className="border-y border-line py-10 text-ink-soft">Our service fees are being updated. Please send us your requirement and we will quote for it directly.</p>
        ) : (
          <ol className="border-t border-line" aria-label="Service fees">
            {offers.map((s, i) => (
              <Reveal as="li" key={s.id} index={i} className="grid gap-x-8 gap-y-3 border-b border-line py-[clamp(1.5rem,3vw,2.25rem)] md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <div className="min-w-0">
                  <h3 className="text-h3">
                    <span className="tabular text-muted">{i + 1}.</span> {s.title}
                  </h3>
                  <p className={`mt-2 text-[clamp(2.25rem,4vw,3rem)] font-semibold leading-none tracking-[-0.02em] tabular ${i === 0 ? "text-accent" : "text-ink"}`}>
                    <span aria-hidden>{formatServiceFee(s.fee)}</span>
                    <span className="sr-only">{describeServiceFee(s.fee)}</span>
                  </p>
                  <p className="mt-3 text-ink-soft">{s.description}</p>
                </div>
                <ArrowLink href={`/sourcing?service=${s.id}`} className="justify-self-start md:justify-self-end">
                  Request this service<span className="sr-only">: {s.title}</span>
                </ArrowLink>
              </Reveal>
            ))}
          </ol>
        )}
      </section>

      <section className="bg-ink text-white" aria-labelledby="idea-heading">
        <div className="container-wide section-y-sm grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="max-w-[44rem]">
            <p className="eyebrow text-signal!">Built to your requirement</p>
            <h2 id="idea-heading" className="text-h2 mt-3 text-white">
              Submit your product idea or sample
            </h2>
            <p className="mt-3 text-night-muted">
              Send us an idea, a drawing or a sample from any country and we develop and manufacture it for you. Your design stays confidential, your intellectual property stays yours, and we sign an NDA on request.
            </p>
          </div>
          <Button asChild size="lg" variant="inverse" className="justify-self-start">
            <Link href="/product-idea">Submit your idea</Link>
          </Button>
        </div>
      </section>

      <section className="bg-tile" aria-labelledby="need-heading">
        <div className="container-wide section-y-sm flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-[40rem]">
            <h2 id="need-heading" className="text-h2">
              Not sure which service fits?
            </h2>
            <p className="mt-3 text-ink-soft">Send us your requirement — the product, destination country, quantity and budget — and we will recommend the right service and fee.</p>
          </div>
          <Button asChild size="lg">
            <Link href="/sourcing">Tell us what you need</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
