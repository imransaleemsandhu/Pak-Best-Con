"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Dialog as D } from "radix-ui";
import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/choice";
import { SheetContent } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { catalogHref, type CatalogParams } from "./params";

export interface FilterCategory {
  slug: string;
  name: string;
  count?: number;
  depth: number;
}

interface Props {
  params: CatalogParams;
  categories: FilterCategory[];
  activeCategory: string | null;
  divisions: { slug: string; name: string }[];
  /** Brands with published products; empty on brand pages (the brand is fixed there). */
  brands: { slug: string; name: string }[];
  sorts: Record<string, string>;
  total: number;
}

/** Filters live in the URL (shareable, back-button friendly, crawlable). */
export function CatalogToolbar({ params, categories, activeCategory, divisions, brands, sorts, total }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);
  const go = (next: Partial<CatalogParams>) => startTransition(() => router.push(catalogHref(pathname, { ...params, page: 1, ...next }), { scroll: false }));
  const activeCount = [params.min, params.max, params.inStock || undefined, params.division, brands.length ? params.brand : undefined].filter((v) => v !== undefined).length;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="mr-auto flex items-center gap-2 text-[0.9375rem] text-ink-soft" aria-live="polite">
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        <span>
          Showing <strong className="font-semibold text-ink tabular">{total}</strong> product{total === 1 ? "" : "s"}
          {params.q && (
            <>
              {" "}for “<span className="text-ink">{params.q}</span>”
            </>
          )}
        </span>
      </p>
      <D.Root open={sheetOpen} onOpenChange={setSheetOpen}>
        <D.Trigger asChild>
          <Button variant="secondary" size="md" className="lg:hidden">
            <SlidersHorizontal /> Filters
            {activeCount > 0 && <span className="rounded-full bg-brand px-1.5 text-xs text-white">{activeCount}</span>}
          </Button>
        </D.Trigger>
        <SheetContent side="left" title="Filter products">
          <div className="p-5">
            <FilterPanel {...{ params, categories, activeCategory, divisions, brands }} onApply={(n) => { setSheetOpen(false); go(n); }} />
          </div>
        </SheetContent>
      </D.Root>
      <div className="flex items-center gap-2">
        <Label htmlFor="sort" className="hidden text-sm text-muted sm:block">
          Sort
        </Label>
        <Select id="sort" size="md" value={params.sort} onValueChange={(v) => go({ sort: v as CatalogParams["sort"] })} options={Object.entries(sorts).map(([value, label]) => ({ value, label }))} className="w-48" aria-label="Sort products" />
      </div>
    </div>
  );
}

export function FilterSidebar(props: Omit<Props, "sorts" | "total">) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  return (
    <FilterPanel
      {...props}
      onApply={(next) => startTransition(() => router.push(catalogHref(pathname, { ...props.params, page: 1, ...next }), { scroll: false }))}
    />
  );
}

function FilterPanel({ params, categories, activeCategory, divisions, brands, onApply }: Omit<Props, "sorts" | "total"> & { onApply: (next: Partial<CatalogParams>) => void }) {
  const [q, setQ] = useState(params.q);
  const [min, setMin] = useState(params.min?.toString() ?? "");
  const [max, setMax] = useState(params.max?.toString() ?? "");
  const pathname = usePathname();

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    onApply({ q: q.trim() || undefined });
  };
  const submitPrice = (e: FormEvent) => {
    e.preventDefault();
    const lo = min ? Number.parseInt(min, 10) : undefined;
    const hi = max ? Number.parseInt(max, 10) : undefined;
    onApply({ min: lo, max: hi !== undefined && lo !== undefined && hi < lo ? lo : hi });
  };
  const heading = "mb-3.5 border-b border-line pb-3 text-base font-semibold text-ink";
  const hasFilters = params.q || params.min !== undefined || params.max !== undefined || params.inStock || params.division || (brands.length > 0 && params.brand);

  return (
    <div className="space-y-[1.875rem]">
      <form onSubmit={submitSearch} role="search" className="flex items-center gap-1.5 border border-line bg-white p-1 focus-within:border-ink">
        <div className="min-w-0 flex-1">
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" leading={<Search />} aria-label="Search within products" maxLength={80} className="h-10 border-0 bg-transparent shadow-none focus-visible:ring-0 focus-visible:outline-none" />
        </div>
        <Button type="submit" variant="ghost" size="sm" className="h-10 shrink-0 bg-tile px-4 hover:bg-ink hover:text-white">
          Search
        </Button>
      </form>

      <nav aria-label="Categories">
        <p className={heading}>Category</p>
        <ul className="space-y-0.5">
          <li>
            <Link href={catalogHref("/shop", { ...params, page: 1 })} className={cn("flex min-h-9 items-center text-[0.9375rem] transition-colors hover:text-brand", !activeCategory ? "font-semibold text-brand" : "text-ink")} aria-current={!activeCategory ? "page" : undefined}>
              All products
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={catalogHref(`/shop/${c.slug}`, { ...params, page: 1 })}
                aria-current={activeCategory === c.slug ? "page" : undefined}
                className={cn("flex min-h-9 items-center justify-between gap-2 text-[0.9375rem] transition-colors hover:text-brand", c.depth > 0 && "pl-4", activeCategory === c.slug ? "font-semibold text-brand" : c.depth === 0 ? "font-medium text-ink" : "text-ink-soft")}
              >
                {c.name}
                {c.count !== undefined && <span className="text-[0.8125rem] font-normal text-muted tabular">{c.count}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <form onSubmit={submitPrice}>
        <p className={heading}>Price (PKR)</p>
        <div className="flex items-center gap-2">
          <Input type="number" inputMode="numeric" min={0} placeholder="Min" value={min} onChange={(e) => setMin(e.target.value)} aria-label="Minimum price in rupees" />
          <span className="text-muted" aria-hidden>
            –
          </span>
          <Input type="number" inputMode="numeric" min={0} placeholder="Max" value={max} onChange={(e) => setMax(e.target.value)} aria-label="Maximum price in rupees" />
        </div>
        <Button type="submit" variant="secondary" size="sm" className="mt-3 w-full">
          Apply price
        </Button>
        <p className="mt-2 text-xs text-muted">Products priced on request are hidden when a price range is set.</p>
      </form>

      <div>
        <p className={heading}>Availability</p>
        <CheckboxField id={`stock-${pathname}`} label="In stock only" checked={params.inStock} onCheckedChange={(v) => onApply({ inStock: v === true })} />
      </div>

      {divisions.length > 1 && (
        <div>
          <p className={heading}>Company</p>
          <Select
            value={params.division ?? "all"}
            onValueChange={(v) => onApply({ division: v === "all" ? undefined : v })}
            options={[{ value: "all", label: "All companies" }, ...divisions.map((d) => ({ value: d.slug, label: d.name }))]}
            aria-label="Filter by company"
          />
        </div>
      )}

      {brands.length > 0 && (
        <div>
          <p className={heading}>Brand</p>
          <Select
            value={params.brand && brands.some((b) => b.slug === params.brand) ? params.brand : "all"}
            onValueChange={(v) => onApply({ brand: v === "all" ? undefined : v })}
            options={[{ value: "all", label: "All brands" }, ...brands.map((b) => ({ value: b.slug, label: b.name }))]}
            aria-label="Filter by brand"
          />
        </div>
      )}

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={() => onApply({ q: undefined, min: undefined, max: undefined, inStock: false, division: undefined, brand: undefined })}>
          <X /> Clear all filters
        </Button>
      )}
    </div>
  );
}
