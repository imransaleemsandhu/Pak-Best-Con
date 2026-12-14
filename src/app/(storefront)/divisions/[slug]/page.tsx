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

  return (
    <>
      <section className="border-b border-line">
        <div className="container-wide grid items-center gap-10 pb-12 pt-6 sm:pb-16 sm:pt-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/divisions", label: "Our companies" }, { href: `/divisions/${division.slug}`, label: division.shortName }]} />
            <h1 className="text-h1 mt-6">{division.name}</h1>
            <p className="mt-3 text-[1.0625rem] text-ink-soft">{division.tagline}</p>
            {division.location && (
              <p className="mt-4 flex items-start gap-2 text-sm text-muted">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden /> {division.location}
              </p>
            )}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <a href="#enquire">
                  Send an enquiry <ArrowRight />
                </a>
              </Button>
              <WhatsAppButton message={`Hello PakBestCon, I have an enquiry for ${division.name}.`} enquiryType="GENERAL" size="lg" variant="secondary" label="Chat on WhatsApp" />
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)] bg-tile">
            {division.heroImage ? (
              <Image src={division.heroImage} alt={`${division.name} products`} fill priority sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="relative font-display text-4xl font-semibold text-ink-soft sm:text-5xl">
                  {division.shortName}
                </span>
              </div>
            )}
            {division.logoPath && (
              <div className="absolute bottom-4 left-4 rounded-[var(--radius-sm)] bg-white px-3 py-2">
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
                  <Check className="mt-1 size-4 shrink-0 text-ink" aria-hidden />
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
                <Link href={`/shop/${c.slug}`} className="group block">
                  <span className="zoom-frame relative block aspect-[4/3] overflow-hidden rounded-[var(--radius-md)] bg-tile">{c.imagePath && <Image src={c.imagePath} alt="" fill sizes="(min-width: 1024px) 20vw, 50vw" className="object-cover" />}</span>
                  <span className="mt-3 block text-[0.9375rem] font-medium text-ink underline-offset-4 group-hover:underline">{c.name}</span>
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
        <div className="grid gap-10 rounded-[var(--radius-lg)] bg-tile p-6 sm:p-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="eyebrow mb-3">Enquiries</p>
            <h2 className="text-h2">Contact {division.shortName}</h2>
            <p className="mt-4 text-ink-soft">Your enquiry goes directly to the {division.name} team through PakBestCon.</p>
          </div>
          <EnquiryForm type="DIVISION" divisionId={division.id} defaultSubject={`Enquiry for ${division.name}`} showQuantity />
        </div>
      </section>

      <section className="border-t border-line py-16">
        <div className="container-wide">
          <SectionHeading eyebrow="The PakBestCon group" title="Related companies" />
          <ul className="mt-6 grid border-t border-line sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3">
            {others.map((d) => (
              <li key={d.id}>
                <Link href={`/divisions/${d.slug}`} className="group flex h-full items-start gap-4 border-b border-line py-4">
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink underline-offset-4 group-hover:underline">{d.name}</span>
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
