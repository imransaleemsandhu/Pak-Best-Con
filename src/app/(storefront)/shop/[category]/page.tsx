import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/features/catalog/catalog-view";
import { parseCatalogParams, type SearchParams } from "@/features/catalog/params";
import { getCategoryBySlug } from "@/services/catalog/queries";

type Props = { params: Promise<{ category: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getCategoryBySlug((await params).category);
  if (!found) return { title: "Category not found" };
  const c = found.category;
  return {
    title: c.seoTitle || c.name,
    description: c.seoDescription || c.description || `Shop ${c.name} from the PakBestCon group.`,
    alternates: { canonical: `/shop/${c.slug}` },
    openGraph: c.imagePath ? { images: [{ url: c.imagePath }] } : undefined,
  };
}

/** Handles /shop/chemicals, /shop/padel, /shop/shoes and every other category slug. */
export default async function CategoryPage({ params, searchParams }: Props) {
  const found = await getCategoryBySlug((await params).category);
  if (!found) notFound();
  return (
    <CatalogView
      params={parseCatalogParams(await searchParams)}
      category={found.category}
      parent={found.parent ? { slug: found.parent.slug, name: found.parent.name } : null}
      descendantIds={found.descendantIds}
    />
  );
}
