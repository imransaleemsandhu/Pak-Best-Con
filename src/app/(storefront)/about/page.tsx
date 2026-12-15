import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageBanner } from "@/components/layout/page-banner";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { THEME_IMAGES } from "@/config/theme-images";
import { getCategoryProductCounts, getCategoryTree, getDivisions } from "@/services/catalog/queries";

export const metadata: Metadata = {
  title: "About the PakBestCon group",
  description: "PakBestCon is a group of Pakistani companies in surgical instruments, chemicals, sports equipment, footwear, leather and denim.",
  alternates: { canonical: "/about" },
};

export const revalidate = 300;

export default async function AboutPage() {
  const [divisions, tree, direct] = await Promise.all([getDivisions(), getCategoryTree(), getCategoryProductCounts()]);
  const descendants = (id: string): string[] => [id, ...tree.all.filter((c) => c.parentId === id).flatMap((c) => descendants(c.id))];
  const countOf = (id: string) => descendants(id).reduce((s, x) => s + (direct.get(x) ?? 0), 0);
  const departments = tree.roots.map((r) => ({ ...r, count: countOf(r.id) })).filter((d) => d.count > 0);
  const productCount = departments.reduce((s, d) => s + d.count, 0);
  const pgr = tree.all.find((c) => c.slug === "plant-growth-regulators");
  const stats = [
    { n: productCount, label: "products in the catalogue" },
    { n: divisions.length, label: "companies in the group" },
    { n: departments.length, label: "departments" },
    ...(pgr && countOf(pgr.id) > 0 ? [{ n: countOf(pgr.id), label: "plant growth regulators" }] : []),
  ];

  return (
    <>
      <PageBanner title="About PakBestCon" crumbs={[{ href: "/", label: "Home" }, { href: "/about", label: "About" }]} intro="A Pakistani group of companies: manufacturer, supplier, exporter and general trader." />

      {/* ── Our story (theme: image + copy) ── */}
      <section className="container-wide section-y grid items-center gap-[clamp(2rem,5vw,4.5rem)] md:grid-cols-2" aria-labelledby="story-heading">
        <Reveal className="relative aspect-[16/9] overflow-hidden bg-tile md:aspect-[4/3]">
          <Image src={THEME_IMAGES.groupRange.src} alt={THEME_IMAGES.groupRange.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        </Reveal>
        <Reveal>
          <p className="eyebrow">Our story</p>
          <h2 id="story-heading" className="text-h1 mt-3.5">
            Specialist companies under one name.
          </h2>
          <p className="text-lead mt-5">
            PakBestCon brings several specialist Pakistani businesses together: surgical instruments from Sialkot, plant growth regulators and technical chemicals from Lahore, padel and boxing
            equipment, leather footwear and garments, and denim.
          </p>
          <p className="mt-4 text-ink-soft">
            Orders placed on this website are reviewed and confirmed by our team before dispatch. Products that need volume pricing or custom specifications are handled through quotations. Where
            product information is still being finalised, it is clearly labelled as sample information.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/shop">Browse the catalogue</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/contact">Contact us</Link>
            </Button>
          </div>
        </Reveal>
      </section>

      {/* ── Live figures ── */}
      <section className="section-y bg-ink text-white" aria-label="The group in figures">
        <dl className="container-wide grid grid-cols-[repeat(auto-fit,minmax(min(100%,12.5rem),1fr))] gap-8">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse">
              <dt className="mt-2 text-night-muted">{s.label}</dt>
              <dd className="text-[clamp(2.75rem,5vw,4.5rem)] font-semibold leading-none tracking-[-0.03em]">
                <CountUp value={s.n} />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── The companies ── */}
      <section className="container-wide section-y grid gap-10 lg:grid-cols-12 lg:gap-16" aria-labelledby="companies-heading">
        <div className="lg:col-span-4">
          <p className="eyebrow">The group</p>
          <h2 id="companies-heading" className="text-h1 mt-3.5">
            Each company keeps its own expertise
          </h2>
          <p className="mt-4 text-ink-soft">Customers source across these categories through one point of contact.</p>
          <figure className="mt-8 max-w-xs">
            <div className="relative aspect-[4/5] overflow-hidden bg-tile">
              {/* Owner-supplied photo (Related Material/Background.jpeg), cropped only — scripts/assets/prepare_person_image.py */}
              <Image src="/images/people/proprietor-portrait.webp" alt="Portrait at an office desk, Pak Bestcon Chemicals" fill sizes="20rem" className="object-cover object-[50%_30%]" />
            </div>
            <figcaption className="mt-3 text-sm text-muted">Pak Bestcon Chemicals</figcaption>
          </figure>
        </div>
        <ul className="self-start border-t border-line lg:col-span-8">
          {divisions.map((d, i) => (
            <Reveal as="li" key={d.id} index={i} className="border-b border-line">
              <Link href={`/divisions/${d.slug}`} className="group grid gap-1 py-6 sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-6">
                <span className="min-w-0">
                  <span className="block text-xl font-semibold text-ink transition-colors group-hover:text-brand">{d.name}</span>
                  <span className="mt-1 block text-[0.9375rem] text-ink-soft">{d.tagline}</span>
                </span>
                <span className="text-sm text-muted tabular">{d._count.products > 0 ? `${d._count.products} products →` : "Enquiries →"}</span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>
    </>
  );
}
