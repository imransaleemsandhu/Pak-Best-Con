import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, MapPin } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Reveal } from "@/components/motion/reveal";
import { ProductGrid } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { SampleNotice, SectionHeading } from "@/components/ui/misc";
import { EnquiryForm } from "@/features/enquiries/enquiry-form";
import { WhatsAppButton } from "@/features/whatsapp/whatsapp-button";
import { getDivisionBySlug, getDivisions, getProductsForDivision, getRelatedGroupProducts } from "@/services/catalog/queries";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await getDivisionBySlug((await params).slug);
  if (!d) return { title: "Company not found" };
  return {
    title: d.name,
    description: d.tagline,
    alternates: { canonical: `/divisions/${d.slug}` },
    openGraph: d.heroImage ? { images: [{ url: d.heroImage }] } : undefined,
  };
}

export default async function DivisionPage({ params }: Props) {
  const division = await getDivisionBySlug((await params).slug);
  if (!division) notFound();
  const categories = division.categories.map((c) => c.category).filter((c) => c.isActive);
  const [own, all] = await Promise.all([getProductsForDivision(division.id, 8), getDivisions()]);
  // Products from sister companies in this division's categories (e.g. PGRs on the Rizeem page).
  const groupProducts = own.length < 4 ? await getRelatedGroupProducts(division.id, categories.map((c) => c.id), 8 - own.length) : [];
  const services = Array.isArray(division.services) ? (division.services as string[]) : [];
  const others = all.filter((d) => d.id !== division.id);
  const accent = division.accentColor;

  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-mist" style={{ ["--accent" as string]: accent }}>
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" aria-hidden />
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full opacity-20 blur-3xl" style={{ background: accent }} aria-hidden />
        <div className="container-wide relative grid items-center gap-10 py-10 sm:py-14 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/divisions", label: "Our companies" }, { href: `/divisions/${division.slug}`, label: division.shortName }]} />
            <span className="mt-6 block h-1.5 w-14 rounded-full" style={{ background: accent }} aria-hidden />
            <h1 className="text-h1 mt-4">{division.name}</h1>
            <p className="mt-4 text-lg text-ink-soft">{division.tagline}</p>
            {division.location && (
              <p className="mt-4 flex items-start gap-2 text-sm text-muted">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden /> {division.location}
              </p>
            )}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" style={{ background: accent }}>
                <a href="#enquire">
                  Send an enquiry <ArrowRight />
                </a>
              </Button>
              <WhatsAppButton message={`Hello PakBestCon, I have an enquiry for ${division.name}.`} enquiryType="GENERAL" size="lg" variant="secondary" label="Chat on WhatsApp" />
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-xl)] border border-line bg-white shadow-lift">
            {division.heroImage ? (
              <Image src={division.heroImage} alt={`${division.name} products`} fill priority sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="absolute inset-0 bg-grid" aria-hidden />
                <span className="relative font-display text-5xl font-bold sm:text-6xl" style={{ color: accent }}>
                  {division.shortName}
                </span>
              </div>
            )}
            {division.logoPath && (
              <div className="absolute bottom-4 left-4 rounded-[var(--radius-sm)] bg-white/95 px-3 py-2 shadow-card">
                <Image src={division.logoPath} alt={`${division.name} logo`} width={140} height={40} className="h-8 w-auto" />
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="container-page grid gap-10 py-16 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
        <Reveal>
          <p className="eyebrow mb-3">About the company</p>
          <p className="text-lg leading-relaxed text-ink-soft">{division.description}</p>
          {division.isSampleData && <SampleNotice className="mt-5">Company profile pending business review — details will be updated by the PakBestCon team.</SampleNotice>}
        </Reveal>
        {services.length > 0 && (
          <Reveal>
            <p className="eyebrow mb-3">Products & services</p>
            <ul className="space-y-3">
              {services.map((s) => (
                <li key={s} className="flex gap-3">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-white" style={{ background: accent }}>
                    <Check className="size-3.5" aria-hidden />
                  </span>
                  <span className="text-ink">{s}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        )}
      </section>

      {categories.length > 0 && (
        <section className="container-wide pb-16">
          <SectionHeading eyebrow="Categories" title="Shop by category" />
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-5">
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/shop/${c.slug}`} className="group lift flex h-full flex-col overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
                  <span className="relative aspect-[4/3] bg-mist">{c.imagePath && <Image src={c.imagePath} alt="" fill sizes="(min-width: 1024px) 20vw, 50vw" className="object-cover" />}</span>
                  <span className="p-4 text-sm font-semibold text-ink group-hover:text-brand">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {own.length + groupProducts.length > 0 && (
        <section className="container-wide pb-16">
          <SectionHeading
            eyebrow="Products"
            title={own.length > 0 ? `From ${division.shortName}` : "Available through the group"}
            description={own.length === 0 ? "These products are supplied by a sister company in the PakBestCon group." : undefined}
            action={
              own.length > 0 && (
                <Button asChild variant="secondary">
                  <Link href={`/shop?division=${division.slug}`}>
                    All {division.shortName} products <ArrowRight />
                  </Link>
                </Button>
              )
            }
          />
          <ProductGrid products={[...own, ...groupProducts]} className="mt-8" />
        </section>
      )}

      <section id="enquire" className="container-wide pb-16">
        <div className="grid gap-10 rounded-[var(--radius-xl)] border border-line bg-white p-6 shadow-card sm:p-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="eyebrow mb-3">Enquiries</p>
            <h2 className="text-h2">Contact {division.shortName}</h2>
            <p className="mt-4 text-ink-soft">Your enquiry goes directly to the {division.name} team through PakBestCon.</p>
          </div>
          <EnquiryForm type="DIVISION" divisionId={division.id} defaultSubject={`Enquiry for ${division.name}`} showQuantity />
        </div>
      </section>

      <section className="border-t border-line bg-mist py-16">
        <div className="container-wide">
          <SectionHeading eyebrow="The PakBestCon group" title="Related companies" />
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((d) => (
              <li key={d.id}>
                <Link href={`/divisions/${d.slug}`} className="group flex h-full items-start gap-4 rounded-[var(--radius-md)] border border-line bg-white p-4 hover:border-brand/40">
                  <span className="mt-1 h-10 w-1 shrink-0 rounded-full" style={{ background: d.accentColor }} aria-hidden />
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink group-hover:text-brand">{d.name}</span>
                    <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{d.tagline}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
