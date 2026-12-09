import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/features/admin/product-form";
import { requireStaffPage } from "@/lib/auth/guards";
import { getProductFormOptions } from "@/services/admin/products";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  await requireStaffPage("products:write");
  const options = await getProductFormOptions();
  return (
    <div className="max-w-5xl">
      <AdminPageHeader back={{ href: "/admin/products", label: "Products" }} title="New product" description="Saved as a draft until you publish it. Images can be added after the first save." />
      <ProductForm
        options={options}
        defaults={{
          name: "", slug: "", shortDescription: "", description: "", status: "DRAFT", isFeatured: false, isSampleData: false, isSamplePrice: false,
          variantLabel: "", categoryId: "", divisionId: "", brandId: "none", seoTitle: "", seoDescription: "", specifications: [],
          variants: [{ sku: "", label: "Standard", options: [], price: "", compareAt: "", trackInventory: true, lowStockThreshold: 5, initialStock: 0, isActive: true }],
        }}
      />
    </div>
  );
}
