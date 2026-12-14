import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/ui";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { CustomsPanel } from "@/features/admin/customs-panel";
import { CUSTOMS_STATUS } from "@/lib/customs/status";
import { ImageManager } from "@/features/admin/image-manager";
import { ProductForm, type ExtraTab } from "@/features/admin/product-form";
import { requireStaffPage } from "@/lib/auth/guards";
import { toMajorString } from "@/lib/money";
import { can } from "@/lib/permissions";
import { getAdminProduct, getProductFormOptions } from "@/services/admin/products";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaffPage("products:write");
  const { id } = await params;
  if (id.length > 40) notFound();
  const [product, options] = await Promise.all([getAdminProduct(id), getProductFormOptions()]);
  if (!product) notFound();
  const rupees = (m: number | null) => (m === null ? "" : toMajorString(m));
  const c = product.customs;
  const customsStatus = c?.status ?? "UNCLASSIFIED";

  const extraTabs: ExtraTab[] = [
    {
      value: "images",
      label: "Images",
      badge: <span className="text-xs font-normal text-muted">({product.images.length})</span>,
      content: can(user.role, "media:write") ? (
        <ImageManager productId={product.id} images={product.images.map((i) => ({ id: i.id, url: i.media.url, alt: i.alt, width: i.media.width, height: i.media.height }))} />
      ) : (
        <p className="text-sm text-muted">You do not have permission to manage images.</p>
      ),
    },
    {
      value: "customs",
      label: "Trade & customs",
      badge: customsStatus === "VERIFIED" || customsStatus === "NOT_APPLICABLE" ? undefined : <span className="size-2 rounded-full bg-warning" aria-label={CUSTOMS_STATUS[customsStatus].label} />,
      content: (
        <CustomsPanel
          productId={product.id}
          productName={product.name}
          canWrite={can(user.role, "customs:write")}
          canApprove={can(user.role, "customs:approve")}
          data={{
            status: customsStatus,
            hsEdition: c?.hsEdition ?? "HS2022",
            verifiedAt: c?.verifiedAt?.toISOString() ?? null,
            verifiedBy: c?.verifiedBy?.name ?? null,
            updatedAt: c ? c.updatedAt.toISOString() : null,
            updatedBy: c?.updatedBy?.name ?? null,
            tariffStatus: Object.fromEntries((c?.tariffCodes ?? []).map((t) => [t.countryCode, t.status])),
            values: {
              hsCode: c?.hsCode ?? "",
              classificationTitle: c?.classificationTitle ?? "",
              customsDescription: c?.customsDescription ?? "",
              productType: c?.productType ?? "",
              originCountry: c?.originCountry ?? null,
              manufactureCountry: c?.manufactureCountry ?? null,
              materialComposition: c?.materialComposition ?? "",
              notes: c?.notes ?? "",
              source: c?.source ?? "",
              tariffCodes: (c?.tariffCodes ?? []).map((t) => ({ countryCode: t.countryCode, code: t.code, description: t.description, source: t.source ?? "" })),
            },
          }}
        />
      ),
    },
  ];

  return (
    <div className="max-w-5xl">
      <AdminPageHeader
        back={{ href: "/admin/products", label: "Products" }}
        title={product.name}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            {product.status === "ACTIVE" ? <Badge tone="success">Published</Badge> : <Badge>{product.status.toLowerCase()}</Badge>}
            <Badge tone={CUSTOMS_STATUS[customsStatus].tone}>Customs: {CUSTOMS_STATUS[customsStatus].label.toLowerCase()}</Badge>
            {product._count.favourites} saved as favourite
          </span>
        }
        actions={
          product.status === "ACTIVE" ? (
            <a href={`/product/${product.slug}`} target="_blank" rel="noopener" className={buttonVariants({ variant: "secondary" })}>
              <ExternalLink className="size-4" /> View in store
            </a>
          ) : undefined
        }
      />
      <ProductForm
        productId={product.id}
        options={options}
        extraTabs={extraTabs}
        canManageCharts={can(user.role, "sizecharts:write")}
        existingVariants={product.variants.map((v) => ({ id: v.id, stockQuantity: v.stockQuantity }))}
        defaults={{
          name: product.name,
          slug: product.slug,
          shortDescription: product.shortDescription,
          description: product.description,
          status: product.status,
          isFeatured: product.isFeatured,
          isSampleData: product.isSampleData,
          isSamplePrice: product.isSamplePrice,
          variantLabel: product.variantLabel ?? "",
          categoryId: product.categoryId,
          divisionId: product.divisionId,
          brandId: product.brandId ?? "none",
          seoTitle: product.seoTitle ?? "",
          seoDescription: product.seoDescription ?? "",
          sizeChartId: product.sizeChartId,
          sizeSystems: product.sizeSystems,
          specifications: product.specifications.map((s) => ({ label: s.label, value: s.value })),
          variants: product.variants.map((v) => ({
            id: v.id,
            sku: v.sku,
            label: v.label,
            options: Object.entries((v.options ?? {}) as Record<string, string>).map(([key, value]) => ({ key, value: String(value) })),
            price: rupees(v.priceMinor),
            compareAt: rupees(v.compareAtMinor),
            trackInventory: v.trackInventory,
            lowStockThreshold: v.lowStockThreshold,
            initialStock: 0,
            isActive: v.isActive,
            sizeChartRowId: v.sizeChartRowId,
          })),
        }}
      />
    </div>
  );
}
