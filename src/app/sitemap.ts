import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/utils";
import { getSitemapEntries } from "@/services/catalog/queries";

// Built on request from the live catalogue (no database is needed at build time).
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, categories, divisions, brands } = await getSitemapEntries();
  const page = (path: string, priority: number, lastModified?: Date): MetadataRoute.Sitemap[number] => ({ url: absoluteUrl(path), priority, lastModified });
  return [
    page("/", 1),
    page("/shop", 0.9),
    page("/divisions", 0.8),
    page("/about", 0.5),
    page("/contact", 0.6),
    page("/services", 0.6),
    page("/sourcing", 0.6),
    page("/product-idea", 0.6),
    ...categories.map((c) => page(`/shop/${c.slug}`, 0.8, c.updatedAt)),
    ...divisions.map((d) => page(`/divisions/${d.slug}`, 0.7, d.updatedAt)),
    ...brands.map((b) => page(`/brands/${b.slug}`, 0.6, b.updatedAt)),
    ...products.map((p) => page(`/product/${p.slug}`, 0.7, p.updatedAt)),
  ];
}
