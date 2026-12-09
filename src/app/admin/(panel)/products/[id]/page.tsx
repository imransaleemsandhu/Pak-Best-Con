import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/ui";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { ImageManager } from "@/features/admin/image-manager";
import { ProductForm } from "@/features/admin/product-form";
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
  return (
    <div className="max-w-5xl space-y-6">
      <AdminPageHeader
        back={{ href: "/admin/products", label: "Products" }}
        title={product.name}
        description={<span className="inline-flex items-center gap-2">{product.status === "ACTIVE" ? <Badge tone="success">Published</Badge> : <Badge>{product.status.toLowerCase()}</Badge>} {product._count.favourites} saved as favourite</span>}
        actions={
          product.status === "ACTIVE" ? (
            <a href={`/product/${product.slug}`} target="_blank" rel="noopener" className={buttonVariants({ variant: "secondary" })}>
              <ExternalLink className="size-4" /> View in store
            </a>
          ) : undefined
        }
      />
      {can(user.role, "media:write") ? (
        <ImageManager productId={product.id} images={product.images.map((i) => ({ id: i.id, url: i.media.url, alt: i.alt, width: i.media.width, height: i.media.height }))} />
      ) : (
        <p className="text-sm text-muted">You do not have permission to manage images.</p>
      )}
      <ProductForm
        productId={product.id}
        options={options}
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
          })),
        }}
      />
      <p className="text-sm text-muted">
        Need to change stock? Use <Link className="font-semibold text-brand hover:underline" href={`/admin/inventory?q=${encodeURIComponent(product.variants[0]?.sku ?? product.name)}`}>Inventory</Link> so every change is recorded.
      </p>
    </div>
  );
}
