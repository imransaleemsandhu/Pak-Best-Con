import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AdminPageHeader, DataTable } from "@/components/admin/ui";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { requireStaffPage } from "@/lib/auth/guards";
import { CATEGORY_RULES, SIZE_AUDIENCE_LABEL } from "@/lib/sizing/catalog";
import { formatDate } from "@/lib/utils";
import { listSizeCharts } from "@/services/admin/size-charts";

export const metadata: Metadata = { title: "Size charts" };

const STATUS_TONE = { APPROVED: "success", DRAFT: "warning", ARCHIVED: "neutral" } as const;

export default async function SizeChartsPage() {
  await requireStaffPage("sizecharts:write");
  const charts = await listSizeCharts();
  return (
    <>
      <AdminPageHeader
        title="Size charts"
        description="Category- and audience-specific charts. Products pick a chart; only approved charts show regional conversions to shoppers."
        actions={
          <Link href="/admin/size-charts/new" className={buttonVariants()}>
            <Plus className="size-4" /> New size chart
          </Link>
        }
      />
      <DataTable
        rows={charts}
        rowKey={(c) => c.id}
        empty="No size charts yet. Create one for each kind of sized product (e.g. men's shirts, women's footwear)."
        mobileTitle={(c) => <Link href={`/admin/size-charts/${c.id}`} className="text-brand hover:underline">{c.name}</Link>}
        columns={[
          { header: "Chart", hideOnMobile: true, cell: (c) => <Link href={`/admin/size-charts/${c.id}`} className="font-medium text-brand hover:underline">{c.name}</Link> },
          { header: "Category", cell: (c) => `${SIZE_AUDIENCE_LABEL[c.audience]} · ${CATEGORY_RULES[c.category].label}` },
          { header: "Systems", cell: (c) => <span className="font-mono text-xs">{c.systems.join(" · ")}</span> },
          { header: "Sizes", className: "tabular", cell: (c) => c._count.rows },
          { header: "Products", className: "tabular", cell: (c) => c._count.products },
          {
            header: "Status",
            cell: (c) => (
              <span className="inline-flex flex-wrap items-center justify-end gap-1 md:justify-start">
                <Badge tone={STATUS_TONE[c.status]}>{c.status.toLowerCase()}</Badge>
                {c.isSampleData && <Badge tone="signal">sample</Badge>}
                {c.approvedAt && <span className="text-xs text-muted">{c.approvedBy?.name ?? "—"}, {formatDate(c.approvedAt)}</span>}
              </span>
            ),
          },
        ]}
      />
    </>
  );
}
