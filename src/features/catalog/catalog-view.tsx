import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";
import { ProductGrid } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { EmptyState, Pagination } from "@/components/ui/misc";
import { getCategoryProductCounts, getCategoryTree, getDivisions, listProducts, SORTS } from "@/services/catalog/queries";
import { CatalogToolbar, FilterSidebar, type FilterCategory } from "./catalog-filters";
import { catalogHref, type CatalogParams } from "./params";

interface CatalogViewProps {
  params: CatalogParams;
  category: { id: string; slug: string; name: string; description: string | null; imagePath: string | null } | null;
  parent: { slug: string; name: string } | null;
  descendantIds?: string[];
}

export async function CatalogView({ params, category, parent, descendantIds }: CatalogViewProps) {
  const [tree, divisions, result, direct] = await Promise.all([
    getCategoryTree(),
    getDivisions(),
    listProducts({
      q: params.q || undefined,
      categoryIds: descendantIds,
      divisionSlug: params.division,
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
  const base = category ? `/shop/${category.slug}` : "/shop";
  const children = category ? tree.all.filter((c) => c.parentId === category.id) : [];
  const title = category?.name ?? (params.q ? "Search results" : "All products");

  const crumbs = [{ href: "/", label: "Home" }, { href: "/shop", label: "Shop" }];
  if (parent) crumbs.push({ href: `/shop/${parent.slug}`, label: parent.name });
  if (category) crumbs.push({ href: base, label: category.name });

  return (
    <>
      <PageBanner title={title} crumbs={crumbs} intro={category?.description ?? undefined}>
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
            <FilterSidebar params={params} categories={filterCategories} activeCategory={category?.slug ?? null} divisions={relevantDivisions} />
          </div>
        </aside>
        <div className="min-w-0">
          <CatalogToolbar params={params} categories={filterCategories} activeCategory={category?.slug ?? null} divisions={relevantDivisions} sorts={SORTS} total={result.total} />
          <div className="mt-7">
            {result.items.length > 0 ? (
              <ProductGrid products={result.items} priorityCount={4} className="md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" />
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
