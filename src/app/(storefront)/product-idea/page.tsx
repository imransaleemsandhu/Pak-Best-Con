import type { Metadata } from "next";
import Link from "next/link";
import { FileLock2, ShieldCheck, Stamp } from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";
import { Reveal } from "@/components/motion/reveal";
import { ArrowLink } from "@/components/ui/arrow-link";
import { ProductIdeaForm } from "@/features/enquiries/product-idea-form";
import { countryOptions } from "@/lib/customs/countries";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = {
  title: "Submit your product idea or sample — developed and manufactured to your requirement",
  description:
    "Companies in Germany, Switzerland, Canada, Norway or any other country can send PakBestCon an idea, drawing or sample. Confidential, with an NDA on request.",
  alternates: { canonical: "/product-idea" },
};

/** Owner reference 2026-12-16 (Urdu note): the buyer's design and information stay confidential; NDA and IP protection. */
const PROMISES = [
  { icon: ShieldCheck, title: "Your design stays confidential", text: "Your idea, drawings and details are seen only by the people working on your request." },
  { icon: FileLock2, title: "NDA before the details", text: "Ask for a non-disclosure agreement and we sign it before discussing your product in full." },
  { icon: Stamp, title: "Your intellectual property stays yours", text: "We do not use, share or sell your design without your written permission." },
];

const STEPS = [
  { title: "Send your idea, drawing or sample", text: "Describe the product and attach photos or drawings. A physical sample can follow by courier." },
  { title: "Confidentiality first", text: "If you ask for an NDA, it is signed before the full details are discussed." },
  { title: "We study how to make it", text: "Our team reviews materials, manufacturing and cost with our manufacturing partners." },
  { title: "You receive a written proposal", text: "Scope, cost and timeline are agreed with you in writing before any work starts." },
];

export default async function ProductIdeaPage() {
  const settings = await getSettings();
  const email = settings.contact.email;

  return (
    <>
      <PageBanner
        title="Submit your product idea or sample"
        crumbs={[{ href: "/", label: "Home" }, { href: "/services", label: "Services & fees" }, { href: "/product-idea", label: "Submit your product idea" }]}
        intro="We do not only find products that already exist — we develop and manufacture products to your requirement. Companies in Germany, Switzerland, Canada, Norway or any other country can send us an idea, a drawing or a sample."
      />

      <section className="container-wide section-y-sm" aria-labelledby="promise-heading">
        <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
          <div>
            <p className="eyebrow">Built to your requirement</p>
            <h2 id="promise-heading" className="text-h1 mt-3.5">
              Your idea, made — in confidence
            </h2>
          </div>
          <p className="text-lead">More than 25 years of work across many different products, and long relationships with innovators and manufacturers, are the foundation of this service.</p>
        </div>
        <ul className="mt-[clamp(2rem,4vw,3rem)] grid gap-[clamp(1rem,2vw,1.75rem)] md:grid-cols-3">
          {PROMISES.map((p, i) => (
            <Reveal as="li" key={p.title} index={i} className="flex flex-col gap-3 border border-line p-7">
              <p.icon className="size-7 text-accent" aria-hidden strokeWidth={1.75} />
              <h3 className="text-xl font-semibold">{p.title}</h3>
              <p className="text-[0.9375rem] text-ink-soft">{p.text}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      <div className="container-wide pb-[clamp(3rem,6vw,5rem)] grid items-start gap-11 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="border border-line p-[clamp(1.375rem,3vw,2.5rem)]" aria-labelledby="idea-heading">
          <h2 id="idea-heading" className="text-h2">
            Tell us about your product
          </h2>
          <p className="mb-7 mt-2 text-ink-soft">Share what you are comfortable with now. If you prefer, ask for an NDA first and send the full details after it is signed.</p>
          <ProductIdeaForm countries={countryOptions()} />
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
            <h3 className="text-xl font-semibold">Looking for an existing product?</h3>
            <p className="text-[0.9375rem] text-ink-soft">If the product already exists and you need a supplier, send a sourcing requirement instead.</p>
            <ArrowLink href="/sourcing">Tell us what you need</ArrowLink>
          </div>
          {email && (
            <div className="flex flex-col gap-2.5 border border-line p-7">
              <h3 className="text-xl font-semibold">Large files or CAD drawings?</h3>
              <p className="text-[0.9375rem] text-ink-soft">
                Submit the form first, then send larger files to{" "}
                <a href={`mailto:${email}`} className="break-all text-brand hover:underline">
                  {email}
                </a>
                . You can also use the <Link href="/contact" className="text-brand hover:underline">contact page</Link>.
              </p>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
