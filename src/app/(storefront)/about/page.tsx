import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/misc";
import { getDivisions } from "@/services/catalog/queries";

export const metadata: Metadata = {
  title: "About the PakBestCon group",
  description: "PakBestCon is a group of Pakistani companies in surgical instruments, chemicals, sports equipment, footwear, leather and denim.",
  alternates: { canonical: "/about" },
};

export const revalidate = 300;

export default async function AboutPage() {
  const divisions = await getDivisions();
  return (
    <>
      <section className="relative isolate overflow-hidden bg-mist">
        <span aria-hidden className="pointer-events-none absolute -right-32 -top-32 -z-10 size-[30rem] rounded-full bg-signal/20 blur-3xl" />
        <div className="container-wide pb-16 pt-8 sm:pb-20">
          <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/about", label: "About the group" }]} />
          <div className="mt-10 grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="eyebrow">
                <span className="h-px w-6 bg-signal-strong" aria-hidden /> About the group
              </p>
              <h1 className="text-display rise mt-4 max-w-[15ch]">Specialist companies under one name</h1>
              <p className="text-lead mt-6 max-w-[58ch]">
                PakBestCon brings several specialist Pakistani businesses together. The group spans surgical instruments from Sialkot, plant growth regulators and technical chemicals from Lahore,
                padel and boxing equipment, leather footwear and garments, and denim.
              </p>
            </div>
            <figure className="relative lg:col-span-5">
              <div className="relative mx-auto aspect-[4/5] max-w-sm overflow-hidden rounded-[var(--radius-2xl)] bg-ink shadow-[var(--shadow-pop)]">
                {/* Owner-supplied photo (Related Material/Background.jpeg), cropped only — scripts/assets/prepare_person_image.py */}
                <Image src="/images/people/proprietor-portrait.webp" alt="Portrait at an office desk, Pak Bestcon Chemicals" fill priority sizes="(min-width: 1024px) 24rem, 80vw" className="object-cover object-[50%_30%]" />
              </div>
              <figcaption className="mt-4 text-center text-sm text-muted">Pak Bestcon Chemicals</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="container-wide py-20 sm:py-24" aria-labelledby="companies-heading">
        <SectionHeading eyebrow="Our companies" title={<span id="companies-heading">Each company keeps its own expertise</span>} description="Customers source across these categories through one point of contact." />
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {divisions.map((d, i) => (
            <Reveal as="li" key={d.id} index={i % 3}>
              <Link href={`/divisions/${d.slug}`} className="lift group flex h-full flex-col rounded-[var(--radius-xl)] border border-line bg-white p-6">
                <span className="grid size-12 place-items-center rounded-full font-display text-sm font-bold text-white" style={{ background: d.accentColor }} aria-hidden>
                  {d.shortName.slice(0, 2).toUpperCase()}
                </span>
                <h3 className="text-h3 mt-5 group-hover:text-brand">{d.name}</h3>
                <p className="mt-2 flex-1 text-[0.9375rem] text-ink-soft">{d.tagline}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 font-display text-sm font-semibold text-brand">
                  {d._count.products > 0 ? `${d._count.products} products` : "Enquiries"} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="container-wide pb-8" aria-labelledby="how-heading">
        <div className="grid gap-8 rounded-[var(--radius-2xl)] bg-brand-deep p-8 text-white sm:p-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow !text-signal">
              <span className="h-px w-6 bg-signal" aria-hidden /> How we work
            </p>
            <h2 id="how-heading" className="text-h2 mt-4 !text-white">
              Reviewed by people, quoted when it matters
            </h2>
          </div>
          <div className="space-y-4 text-white/80 lg:col-span-7">
            <p>
              Orders placed on this website are reviewed and confirmed by our team before dispatch. Products that need volume pricing or custom specifications are handled through quotations. Where
              product information on this site is still being finalised, it is clearly labelled as sample information.
            </p>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Button asChild variant="accent">
                <Link href="/contact">
                  Contact us <ArrowRight />
                </Link>
              </Button>
              <Button asChild className="border border-white/30 bg-transparent text-white hover:bg-white/10 hover:shadow-none">
                <Link href="/shop">Browse the catalogue</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
