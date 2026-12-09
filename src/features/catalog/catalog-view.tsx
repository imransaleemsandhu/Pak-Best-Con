import Image from "next/image";
import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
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
      <section className="border-b border-line bg-mist">
        <div className="container-wide grid items-center gap-6 py-8 sm:py-10 md:grid-cols-[1fr_auto]">
          <div>
            <Breadcrumbs items={crumbs} />
            <h1 className="text-h1 mt-3">{title}</h1>
            {category?.description && <p className="mt-3 max-w-2xl text-ink-soft">{category.description}</p>}
            {children.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2">
                {children.map((c) => (
                  <li key={c.id}>
                    <Link href={`/shop/${c.slug}`} className="inline-flex min-h-9 items-center rounded-[var(--radius-sm)] border border-line bg-white px-3.5 text-sm font-medium text-ink hover:border-brand hover:text-brand">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {category?.imagePath && (
            <div className="relative hidden aspect-[4/3] w-64 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white shadow-card md:block lg:w-80">
              <Image src={category.imagePath} alt="" fill sizes="320px" className="object-cover" priority />
            </div>
          )}
        </div>
      </section>

      <div className="container-wide grid gap-8 py-8 lg:grid-cols-[15.5rem_1fr] lg:gap-10 lg:py-10">
        <aside className="hidden lg:block" aria-label="Product filters">
          <div className="sticky top-[calc(var(--header-h)+1.5rem)]">
            <FilterSidebar params={params} categories={filterCategories} activeCategory={category?.slug ?? null} divisions={relevantDivisions} />
          </div>
        </aside>
        <div className="min-w-0">
          <CatalogToolbar params={params} categories={filterCategories} activeCategory={category?.slug ?? null} divisions={relevantDivisions} sorts={SORTS} total={result.total} />
          <div className="mt-6">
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
          <Pagination className="mt-10" page={result.page} pageCount={result.pageCount} hrefFor={(page) => catalogHref(base, { ...params, page })} />
        </div>
      </div>
    </>
  );
}
