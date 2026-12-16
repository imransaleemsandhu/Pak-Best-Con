import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/features/catalog/catalog-view";
import { parseCatalogParams, type SearchParams } from "@/features/catalog/params";
import { getBrandBySlug } from "@/services/catalog/queries";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const brand = await getBrandBySlug((await params).slug);
  if (!brand) return { title: "Brand not found" };
  return {
    title: `${brand.name} — brand`,
    description: brand.description ?? `Products from ${brand.name}, a brand of the PakBestCon group.`,
    alternates: { canonical: `/brands/${brand.slug}` },
  };
}

/** A brand's own page (e.g. /brands/momin-esa): its description, company and published products with the shop filters. */
export default async function BrandPage({ params, searchParams }: Props) {
  const brand = await getBrandBySlug((await params).slug);
  if (!brand) notFound();
  return <CatalogView params={parseCatalogParams(await searchParams)} category={null} parent={null} brand={brand} />;
}
