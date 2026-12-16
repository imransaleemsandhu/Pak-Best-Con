import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ProductGrid } from "@/components/products/product-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/choice";
import { SampleNotice } from "@/components/ui/misc";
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
      <div className="container-wide pb-[clamp(2.25rem,5vw,4rem)] pt-6 sm:pt-8">
        <Breadcrumbs items={crumbs} />
        <div className="mt-6 grid items-start gap-[clamp(1.75rem,5vw,4.5rem)] lg:grid-cols-[1.1fr_1fr]">
          <ProductGallery images={product.images} name={product.name} accent={product.division.accentColor} categoryName={product.category.name} />
          <div>
            <p className="flex flex-wrap items-center gap-x-2 text-xs uppercase tracking-[0.09375rem] text-muted">
              <Link href={`/shop/${product.category.slug}`} className="hover:text-brand">
                {product.category.name}
              </Link>
              {product.brand && (
                <>
                  <span aria-hidden>·</span>
                  {product.brand.isActive ? (
                    <Link href={`/brands/${product.brand.slug}`} className="font-medium text-ink-soft hover:text-brand">
                      <span className="sr-only">Brand: </span>
                      {product.brand.name}
                    </Link>
                  ) : (
                    <span className="font-medium text-ink-soft">{product.brand.name}</span>
                  )}
                </>
              )}
            </p>
            <h1 className="mt-2.5 text-[clamp(1.875rem,3.4vw,2.75rem)] leading-[1.1]">{product.name}</h1>
            {product.shortDescription && <p className="text-lead mt-4">{product.shortDescription}</p>}
            {product.isSampleData && <SampleNotice className="mt-4">Sample listing — description and details are pending business approval.</SampleNotice>}
            <div className="mt-5">
              <ProductPurchase product={product} countryHint={countryHint} />
            </div>
          </div>
        </div>

        {/* Both panels are server-rendered (forceMount) so the full text is in the HTML for search engines. */}
        <Tabs defaultValue="description" className="mt-[clamp(2.25rem,5vw,4rem)]">
          <TabsList className="justify-start gap-7" aria-label="Product information">
            <TabsTrigger value="description" className="h-auto px-0 py-3.5 text-lg font-medium after:inset-x-0">Description</TabsTrigger>
            <TabsTrigger value="specifications" className="h-auto px-0 py-3.5 text-lg font-medium after:inset-x-0">Specifications</TabsTrigger>
          </TabsList>
          <TabsContent value="description" forceMount className="max-w-[51.25rem] pt-7 data-[state=inactive]:hidden">
            <h2 className="sr-only">Description</h2>
            <div className="text-lead space-y-4 whitespace-pre-line">{product.description || product.shortDescription}</div>
          </TabsContent>
          <TabsContent value="specifications" forceMount className="max-w-[51.25rem] pt-7 data-[state=inactive]:hidden">
            <h2 className="sr-only">Specifications</h2>
            <dl className="border-t border-line">
              {[
                { label: "SKU", value: product.variants.length > 1 ? `${product.variants[0]!.sku} (+${product.variants.length - 1} options)` : (product.variants[0]?.sku ?? "—") },
                { label: "Category", value: product.category.name },
                { label: "Company", value: product.division.name },
                ...(product.brand
                  ? [{ label: "Brand", value: product.brand.isActive ? <Link href={`/brands/${product.brand.slug}`} className="text-brand hover:underline">{product.brand.name}</Link> : product.brand.name }]
                  : []),
                ...product.specifications,
              ].map((s, i) => (
                <div key={`${s.label}-${i}`} className="grid grid-cols-[34%_1fr] border-b border-line">
                  <dt className="bg-tile px-4 py-3.5 font-medium text-ink">{s.label}</dt>
                  <dd className="px-4 py-3.5 text-ink-soft">{s.value}</dd>
                </div>
              ))}
            </dl>
            {product.category.slug.includes("chemical") || product.categoryTrail.some((c) => c.slug === "chemicals") ? (
              <p className="mt-4 flex gap-2 text-xs leading-relaxed text-muted">
                <FileText className="mt-0.5 size-4 shrink-0" aria-hidden />
                Technical data sheets and safety data sheets are provided on request. Always follow the label and your local agricultural adviser&apos;s guidance.
              </p>
            ) : null}
          </TabsContent>
        </Tabs>

      </div>
      {related.length > 0 && (
        <section className="section-y bg-tile" aria-labelledby="related-heading">
          <div className="container-wide">
            <h2 id="related-heading" className="text-h1 mb-[clamp(1.75rem,4vw,2.75rem)]">
              You may also like
            </h2>
            <ProductGrid products={related} />
          </div>
        </section>
      )}
    </>
  );
}
