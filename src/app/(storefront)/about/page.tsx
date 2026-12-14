import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ArrowLink } from "@/components/ui/arrow-link";
import { Button } from "@/components/ui/button";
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
      <section className="border-b border-line">
        <div className="container-wide pb-14 pt-6 sm:pb-20 sm:pt-8">
          <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/about", label: "About the group" }]} />
          <div className="mt-10 grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-7">
              <h1 className="text-display max-w-[18ch]">Specialist companies under one name</h1>
              <p className="mt-6 max-w-[58ch] text-[1.0625rem] leading-relaxed text-ink-soft">
                PakBestCon brings several specialist Pakistani businesses together. The group spans surgical instruments from Sialkot, plant growth regulators and technical chemicals from Lahore,
                padel and boxing equipment, leather footwear and garments, and denim.
              </p>
            </div>
            <figure className="lg:col-span-5">
              <div className="relative mx-auto aspect-[4/5] max-w-sm overflow-hidden rounded-[var(--radius-lg)] bg-tile">
                {/* Owner-supplied photo (Related Material/Background.jpeg), cropped only — scripts/assets/prepare_person_image.py */}
                <Image src="/images/people/proprietor-portrait.webp" alt="Portrait at an office desk, Pak Bestcon Chemicals" fill priority sizes="(min-width: 1024px) 24rem, 80vw" className="object-cover object-[50%_30%]" />
              </div>
              <figcaption className="mx-auto mt-3 max-w-sm text-sm text-muted">Pak Bestcon Chemicals</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="container-wide py-16 sm:py-20" aria-labelledby="companies-heading">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <h2 id="companies-heading" className="text-h2">
              Each company keeps its own expertise
            </h2>
            <p className="mt-3 text-ink-soft">Customers source across these categories through one point of contact.</p>
          </div>
          <ul className="border-t border-line lg:col-span-8">
            {divisions.map((d) => (
              <li key={d.id} className="border-b border-line">
                <Link href={`/divisions/${d.slug}`} className="group grid gap-1 py-5 sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-6">
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink underline-offset-4 group-hover:underline">{d.name}</span>
                    <span className="mt-1 block text-[0.9375rem] text-ink-soft">{d.tagline}</span>
                  </span>
                  <span className="text-sm text-muted tabular">{d._count.products > 0 ? `${d._count.products} products` : "Enquiries"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-night text-white" aria-labelledby="how-heading">
        <div className="container-wide grid gap-8 py-16 sm:py-20 lg:grid-cols-12 lg:gap-16">
          <h2 id="how-heading" className="text-h2 text-white! lg:col-span-5">
            Reviewed by people, quoted when it matters
          </h2>
          <div className="space-y-5 text-night-muted lg:col-span-7">
            <p className="text-[1.0625rem] leading-relaxed">
              Orders placed on this website are reviewed and confirmed by our team before dispatch. Products that need volume pricing or custom specifications are handled through quotations. Where
              product information on this site is still being finalised, it is clearly labelled as sample information.
            </p>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
              <Button asChild variant="inverse" size="lg">
                <Link href="/contact">Contact us</Link>
              </Button>
              <ArrowLink href="/shop" tone="light">
                Browse the catalogue
              </ArrowLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
