import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Plus, Star } from "lucide-react";
import { FilterBar } from "@/components/admin/filter-bar";
import { AdminPageHeader, DataTable } from "@/components/admin/ui";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Pagination } from "@/components/ui/misc";
import { enumOf, hrefWith, one, pageOf, type SP } from "@/features/admin/params";
import { ProductRowActions } from "@/features/admin/product-row-actions";
import { requireStaffPage } from "@/lib/auth/guards";
import { CUSTOMS_STATUS } from "@/lib/customs/status";
import { formatCode } from "@/lib/customs/hs";
import { formatPrice } from "@/lib/money";
import { listAdminProducts, getProductFormOptions } from "@/services/admin/products";

export const metadata: Metadata = { title: "Products" };

const STATUS_TONE = { ACTIVE: "success", DRAFT: "neutral", ARCHIVED: "warning" } as const;
const STATUS_LABEL = { ACTIVE: "Published", DRAFT: "Draft", ARCHIVED: "Archived" } as const;

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaffPage("products:read");
  const sp = await searchParams;
  const [{ items, total, page, pageCount }, opts] = await Promise.all([
    listAdminProducts({
      q: one(sp, "q"),
      status: enumOf(sp, "status", ["DRAFT", "ACTIVE", "ARCHIVED"] as const),
      categoryId: one(sp, "category"),
      divisionId: one(sp, "division"),
      brandId: one(sp, "brand"),
      stock: enumOf(sp, "stock", ["low", "out"] as const),
      customs: enumOf(sp, "customs", ["UNCLASSIFIED", "PENDING_REVIEW", "VERIFIED", "NOT_APPLICABLE"] as const),
      page: pageOf(sp),
    }),
    getProductFormOptions(),
  ]);
  return (
    <>
      <AdminPageHeader
        title="Products"
        description={`${total} product${total === 1 ? "" : "s"}`}
        actions={<Link href="/admin/products/new" className={buttonVariants()}><Plus className="size-4" /> New product</Link>}
      />
      <FilterBar
        searchPlaceholder="Name, slug, SKU or brand"
        fields={[
          { kind: "select", name: "status", label: "Statuses", options: [{ value: "ACTIVE", label: "Published" }, { value: "DRAFT", label: "Draft" }, { value: "ARCHIVED", label: "Archived" }] },
          { kind: "select", name: "division", label: "Companies", options: opts.divisions.map((d) => ({ value: d.id, label: d.name })) },
          { kind: "select", name: "category", label: "Categories", options: opts.categories.map((c) => ({ value: c.id, label: c.name })) },
          { kind: "select", name: "brand", label: "Brands", options: opts.brands.map((b) => ({ value: b.id, label: b.name })) },
          { kind: "select", name: "stock", label: "Stock levels", options: [{ value: "low", label: "Low stock" }, { value: "out", label: "Out of stock" }] },
          { kind: "select", name: "customs", label: "Customs", options: (Object.keys(CUSTOMS_STATUS) as (keyof typeof CUSTOMS_STATUS)[]).map((k) => ({ value: k, label: CUSTOMS_STATUS[k].label })) },
        ]}
      />
      <DataTable
        rows={items}
        rowKey={(p) => p.id}
        empty="No products match these filters."
        mobileTitle={(p) => (
          <div className="flex items-center gap-3">
            <Thumb url={p.images[0]?.media.url} />
            <Link href={`/admin/products/${p.id}`} className="min-w-0 flex-1 text-brand hover:underline">{p.name}</Link>
            <ProductRowActions id={p.id} slug={p.slug} status={p.status} isFeatured={p.isFeatured} />
          </div>
        )}
        columns={[
          {
            header: "Product",
            hideOnMobile: true,
            cell: (p) => (
              <div className="flex min-w-56 items-center gap-3">
                <Thumb url={p.images[0]?.media.url} />
                <div className="min-w-0">
                  <Link href={`/admin/products/${p.id}`} className="font-semibold hover:text-brand hover:underline">{p.name}</Link>
                  <p className="flex items-center gap-1.5 text-xs text-muted">
                    {p.isFeatured && <Star className="size-3 fill-brand-light text-brand-light" aria-label="Featured" />}
                    {p.isSampleData && "Sample data · "}
                    {p.variants.length} variant{p.variants.length === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
            ),
          },
          { header: "Company", cell: (p) => p.division.shortName },
          { header: "Category", cell: (p) => (<span><span className="block">{p.category.name}</span>{p.brand && <span className="block text-xs text-muted">{p.brand.name}</span>}</span>) },
          { header: "Price", className: "tabular whitespace-nowrap", cell: (p) => (p.minPriceMinor === null ? "On request" : `${p.variants.length > 1 ? "from " : ""}${formatPrice(p.minPriceMinor)}`) },
          {
            header: "Stock",
            className: "tabular",
            cell: (p) => {
              const tracked = p.variants.filter((v) => v.trackInventory);
              if (!tracked.length) return <span className="text-muted">Not tracked</span>;
              const qty = tracked.reduce((n, v) => n + v.stockQuantity, 0);
              const out = tracked.some((v) => v.stockQuantity <= 0);
              const low = tracked.some((v) => v.stockQuantity > 0 && v.stockQuantity <= v.lowStockThreshold);
              return <span className={out ? "font-semibold text-danger" : low ? "font-semibold text-warning" : ""}>{qty}{out ? " · some out" : low ? " · low" : ""}</span>;
            },
          },
          { header: "Status", cell: (p) => <Badge tone={STATUS_TONE[p.status]}>{STATUS_LABEL[p.status]}</Badge> },
          {
            header: "Customs",
            cell: (p) => {
              const st = p.customs?.status ?? "UNCLASSIFIED";
              return (
                <span className="inline-flex flex-col items-end gap-0.5 md:items-start">
                  <Badge tone={CUSTOMS_STATUS[st].tone}>{CUSTOMS_STATUS[st].label}</Badge>
                  {p.customs?.hsCode && <span className="font-mono text-xs text-muted">HS {formatCode(p.customs.hsCode)}</span>}
                </span>
              );
            },
          },
          { header: "", className: "w-12 text-right", hideOnMobile: true, cell: (p) => <ProductRowActions id={p.id} slug={p.slug} status={p.status} isFeatured={p.isFeatured} /> },
        ]}
      />
      <Pagination className="mt-6" page={page} pageCount={pageCount} hrefFor={(n) => hrefWith("/admin/products", sp, { page: n })} />
    </>
  );
}

function Thumb({ url }: { url?: string }) {
  return (
    <span className="relative block size-11 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-line bg-mist">
      {url && <Image src={url} alt="" fill sizes="44px" className="object-contain p-0.5" />}
    </span>
  );
}
