import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Building2, FileText } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ProductGrid } from "@/components/products/product-card";
import { SampleNotice, SectionHeading } from "@/components/ui/misc";
import { ProductGallery } from "@/features/product/product-gallery";
import { ProductPurchase } from "@/features/product/product-purchase";
import { absoluteUrl } from "@/lib/utils";
import { getProductBySlug, getRelatedProducts } from "@/services/catalog/queries";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return { title: "Product not found" };
  const description = p.seoDescription ?? p.shortDescription;
  return {
    title: p.seoTitle ?? p.name,
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { type: "website", title: p.name, description, images: p.images.slice(0, 1).map((i) => ({ url: i.url, alt: i.alt })) },
  };
}

export default async function ProductPage({ params }: Props) {
  const product = await getProductBySlug((await params).slug);
  if (!product) notFound();
  const related = await getRelatedProducts(product.id, product.categoryId, product.divisionId, 4);
  // Edge IP country (Vercel). Only a hint for the default size system; the shopper's own choice always wins.
  const countryHint = (await headers()).get("x-vercel-ip-country")?.slice(0, 2).toUpperCase() ?? null;

  const priced = product.variants.filter((v) => v.priceMinor !== null);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription,
    sku: product.variants[0]?.sku,
    image: product.images.map((i) => absoluteUrl(i.url)),
    brand: { "@type": "Brand", name: product.brand?.name ?? product.division.name },
    category: product.category.name,
    // Offers only for real, published prices; illustrative prices are not marked up as offers.
    ...(priced.length > 0 && !product.isSamplePrice
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "PKR",
            lowPrice: (Math.min(...priced.map((v) => v.priceMinor!)) / 100).toFixed(2),
            highPrice: (Math.max(...priced.map((v) => v.priceMinor!)) / 100).toFixed(2),
            offerCount: priced.length,
            availability: product.hasStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            url: absoluteUrl(`/product/${product.slug}`),
          },
        }
      : {}),
  };

  const crumbs = [{ href: "/", label: "Home" }, { href: "/shop", label: "Shop" }, ...product.categoryTrail.map((c) => ({ href: `/shop/${c.slug}`, label: c.name })), { href: `/product/${product.slug}`, label: product.name }];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="container-wide py-6 sm:py-8">
        <Breadcrumbs items={crumbs} />
        <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <ProductGallery images={product.images} name={product.name} accent={product.division.accentColor} categoryName={product.category.name} />
          <div className="lg:pt-2">
            <Link href={`/divisions/${product.division.slug}`} className="inline-flex items-center gap-2 text-sm font-semibold hover:underline" style={{ color: product.division.accentColor }}>
              <Building2 className="size-4" aria-hidden /> {product.division.name}
            </Link>
            <h1 className="text-h1 mt-2">{product.name}</h1>
            {product.shortDescription && <p className="mt-3 text-base leading-relaxed text-ink-soft">{product.shortDescription}</p>}
            {product.isSampleData && <SampleNotice className="mt-4">Sample listing — description and details are pending business approval.</SampleNotice>}
            <div className="mt-6 border-t border-line pt-6">
              <ProductPurchase product={product} countryHint={countryHint} />
            </div>
          </div>
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <section aria-labelledby="desc-heading">
            <h2 id="desc-heading" className="font-display text-xl font-semibold">
              Description
            </h2>
            <div className="mt-4 space-y-4 whitespace-pre-line leading-relaxed text-ink-soft">{product.description || product.shortDescription}</div>
          </section>
          <section aria-labelledby="spec-heading">
            <h2 id="spec-heading" className="font-display text-xl font-semibold">
              Specifications
            </h2>
            <dl className="mt-4 divide-y divide-line overflow-hidden rounded-[var(--radius-md)] border border-line">
              {[
                { label: "SKU", value: product.variants.length > 1 ? `${product.variants[0]!.sku} (+${product.variants.length - 1} options)` : (product.variants[0]?.sku ?? "—") },
                { label: "Category", value: product.category.name },
                { label: "Company", value: product.division.name },
                ...(product.brand ? [{ label: "Brand", value: product.brand.name }] : []),
                ...product.specifications,
              ].map((s, i) => (
                <div key={`${s.label}-${i}`} className="grid grid-cols-[minmax(7rem,40%)_1fr] gap-4 px-4 py-3 text-sm odd:bg-mist/60">
                  <dt className="font-medium text-muted">{s.label}</dt>
                  <dd className="text-ink">{s.value}</dd>
                </div>
              ))}
            </dl>
            {product.category.slug.includes("chemical") || product.categoryTrail.some((c) => c.slug === "chemicals") ? (
              <p className="mt-4 flex gap-2 text-xs leading-relaxed text-muted">
                <FileText className="mt-0.5 size-4 shrink-0" aria-hidden />
                Technical data sheets and safety data sheets are provided on request. Always follow the label and your local agricultural adviser&apos;s guidance.
              </p>
            ) : null}
          </section>
        </div>

        {related.length > 0 && (
          <section className="mt-20" aria-labelledby="related-heading">
            <SectionHeading title={<span id="related-heading">You may also need</span>} />
            <ProductGrid products={related} className="mt-8" />
          </section>
        )}
      </div>
    </>
  );
}
