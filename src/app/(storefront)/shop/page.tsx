import type { Metadata } from "next";
import { CatalogView } from "@/features/catalog/catalog-view";
import { parseCatalogParams, type SearchParams } from "@/features/catalog/params";

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const p = parseCatalogParams(await searchParams);
  return {
    title: p.q ? `Search: ${p.q}` : "Shop all products",
    description: "Browse chemicals, agricultural seeds, padel rackets, footwear, surgical instruments, denim and sports equipment from the PakBestCon group.",
    alternates: { canonical: "/shop" },
    robots: p.q ? { index: false, follow: true } : undefined,
  };
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = parseCatalogParams(await searchParams);
  return <CatalogView params={params} category={null} parent={null} />;
}
