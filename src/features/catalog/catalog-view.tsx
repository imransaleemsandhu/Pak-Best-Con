import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";
import { ProductGrid } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { EmptyState, Pagination } from "@/components/ui/misc";
import { getCategoryProductCounts, getCategoryTree, getDivisions, getShopBrands, listProducts, SORTS } from "@/services/catalog/queries";
import { CatalogToolbar, FilterSidebar, type FilterCategory } from "./catalog-filters";
import { catalogHref, type CatalogParams } from "./params";

interface CatalogViewProps {
  params: CatalogParams;
  category: { id: string; slug: string; name: string; description: string | null; imagePath: string | null } | null;
  parent: { slug: string; name: string } | null;
  descendantIds?: string[];
  /** Brand page (/brands/[slug]): every listing is limited to this brand and the brand filter is hidden. */
  brand?: { slug: string; name: string; description: string | null; division: { slug: string; name: string; isActive: boolean } | null };
}

export async function CatalogView({ params, category, parent, descendantIds, brand }: CatalogViewProps) {
  const [tree, divisions, brands, result, direct] = await Promise.all([
    getCategoryTree(),
    getDivisions(),
    getShopBrands(),
    listProducts({
      q: params.q || undefined,
      categoryIds: descendantIds,
      divisionSlug: params.division,
      brandSlug: brand?.slug ?? params.brand,
      minPriceMinor: params.min !== undefined ? params.min * 100 : undefined,
      maxPriceMinor: params.max !== undefined ? params.max * 100 : undefined,
      inStockOnly: params.inStock,
      sort: params.sort,
      page: params.page,
      pageSize: 12,
    }),
    getCategoryProductCounts(),
  ]);

  // Category counts roll up to parents.
  const filterCategories: FilterCategory[] = tree.roots.flatMap((r) => {
    const rootCount = (direct.get(r.id) ?? 0) + r.children.reduce((s, c) => s + (direct.get(c.id) ?? 0), 0);
    return [{ slug: r.slug, name: r.name, depth: 0, count: rootCount }, ...r.children.map((c) => ({ slug: c.slug, name: c.name, depth: 1, count: direct.get(c.id) ?? 0 }))];
  });
  const relevantDivisions = divisions.filter((d) => d._count.products > 0).map((d) => ({ slug: d.slug, name: d.name }));
  // On a brand page the brand is fixed, so the brand filter is not offered there.
  const brandOptions = brand ? [] : brands;
  const base = brand ? `/brands/${brand.slug}` : category ? `/shop/${category.slug}` : "/shop";
  const children = category ? tree.all.filter((c) => c.parentId === category.id) : [];
  const title = brand?.name ?? category?.name ?? (params.q ? "Search results" : "All products");
  // On a brand page the sidebar's category links keep the brand (/shop/<category>?brand=<slug>).
  const filterParams = brand ? { ...params, brand: brand.slug } : params;
  const filtered = Boolean(params.q || params.min !== undefined || params.max !== undefined || params.inStock || params.division || (!brand && params.brand));

  const crumbs = [{ href: "/", label: "Home" }, { href: "/shop", label: "Shop" }];
  if (parent) crumbs.push({ href: `/shop/${parent.slug}`, label: parent.name });
  if (category) crumbs.push({ href: base, label: category.name });
  if (brand) crumbs.push({ href: base, label: brand.name });

  return (
    <>
      <PageBanner title={title} crumbs={crumbs} intro={(brand ? brand.description : category?.description) ?? undefined}>
        {brand?.division && (
          <p className="text-ink-soft">
            Brand of{" "}
            {brand.division.isActive ? (
              <Link href={`/divisions/${brand.division.slug}`} className="font-medium text-ink underline-offset-4 hover:text-brand hover:underline">
                {brand.division.name}
              </Link>
            ) : (
              <span className="font-medium text-ink">{brand.division.name}</span>
            )}
          </p>
        )}
        {children.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Sub-categories">
            {children.map((c) => (
              <li key={c.id}>
                <Link href={`/shop/${c.slug}`} className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 text-sm text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PageBanner>

      <div className="container-wide grid gap-8 py-[clamp(2.5rem,6vw,4.5rem)] lg:grid-cols-[16.875rem_1fr] lg:gap-11">
        <aside className="hidden lg:block" aria-label="Product filters">
          <div className="sticky top-[calc(var(--header-h)+1.25rem)]">
            <FilterSidebar params={filterParams} categories={filterCategories} activeCategory={category?.slug ?? null} divisions={relevantDivisions} brands={brandOptions} />
          </div>
        </aside>
        <div className="min-w-0">
          <CatalogToolbar params={filterParams} categories={filterCategories} activeCategory={category?.slug ?? null} divisions={relevantDivisions} brands={brandOptions} sorts={SORTS} total={result.total} />
          <div className="mt-7">
            {result.items.length > 0 ? (
              <ProductGrid products={result.items} priorityCount={4} className="md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" />
            ) : !filtered && (brand || category) ? (
              <EmptyState
                icon={<PackageSearch />}
                title="Products coming soon"
                action={
                  <Button asChild variant="secondary">
                    <Link href="/contact">Send an enquiry</Link>
                  </Button>
                }
              >
                {brand ? `No ${brand.name} products are listed online yet.` : `No products are listed in ${category!.name} yet.`} Contact us for availability.
              </EmptyState>
            ) : (
              <EmptyState
                icon={<PackageSearch />}
                title="No products match these filters"
                action={
                  <Button asChild variant="secondary">
                    <Link href={base}>Clear filters</Link>
                  </Button>
                }
              >
                Try removing a filter, or send us an enquiry — we supply many items that are not listed online.
              </EmptyState>
            )}
          </div>
          <Pagination className="mt-12" page={result.page} pageCount={result.pageCount} hrefFor={(page) => catalogHref(base, { ...params, page })} />
        </div>
      </div>
    </>
  );
}
