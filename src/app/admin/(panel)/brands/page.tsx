import type { Metadata } from "next";
import { AdminPageHeader, DataTable } from "@/components/admin/ui";
import { Badge } from "@/components/ui/misc";
import { BrandDeleteButton, BrandDialog } from "@/features/admin/taxonomy-forms";
import { requireStaffPage } from "@/lib/auth/guards";
import { listAdminBrands, listAdminDivisions } from "@/services/admin/taxonomy";

export const metadata: Metadata = { title: "Brands" };

export default async function BrandsPage() {
  await requireStaffPage("brands:write");
  const [brands, divs] = await Promise.all([listAdminBrands(), listAdminDivisions()]);
  const divisions = divs.map((d) => ({ id: d.id, name: d.name }));
  return (
    <>
      <AdminPageHeader title="Brands" description="Product brands, optionally linked to a group company." actions={<BrandDialog divisions={divisions} />} />
      <DataTable
        rows={brands}
        rowKey={(b) => b.id}
        empty="No brands yet."
        mobileTitle={(b) => b.name}
        columns={[
          { header: "Brand", hideOnMobile: true, cell: (b) => <span className="font-medium">{b.name}</span> },
          { header: "Company", cell: (b) => b.division?.name ?? <span className="text-muted">—</span> },
          { header: "Products", className: "tabular", cell: (b) => b._count.products },
          { header: "Status", cell: (b) => (b.isActive ? <Badge tone="success">Active</Badge> : <Badge>Inactive</Badge>) },
          {
            header: "Actions",
            className: "text-right",
            cell: (b) => (
              <span className="inline-flex">
                <BrandDialog divisions={divisions} brand={{ id: b.id, name: b.name, slug: b.slug, description: b.description ?? "", divisionId: b.divisionId ?? "none", isActive: b.isActive }} />
                <BrandDeleteButton id={b.id} name={b.name} />
              </span>
            ),
          },
        ]}
      />
    </>
  );
}
