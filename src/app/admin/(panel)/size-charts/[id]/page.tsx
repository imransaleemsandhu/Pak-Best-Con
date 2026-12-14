import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, Panel } from "@/components/admin/ui";
import { Badge } from "@/components/ui/misc";
import { SizeChartForm } from "@/features/admin/size-chart-form";
import { rowsToInput } from "@/lib/sizing/form";
import { requireStaffPage } from "@/lib/auth/guards";
import { can } from "@/lib/permissions";
import { chartAudienceTitle, type MeasurementKey } from "@/lib/sizing/catalog";
import { formatDate } from "@/lib/utils";
import { getSizeChart } from "@/services/admin/size-charts";

export const metadata: Metadata = { title: "Size chart" };

const STATUS_TONE = { APPROVED: "success", DRAFT: "warning", ARCHIVED: "neutral" } as const;

export default async function SizeChartPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaffPage("sizecharts:write");
  const { id } = await params;
  if (id.length > 60) notFound();
  const chart = await getSizeChart(id);
  if (!chart) notFound();
  const inUse = chart.products.length > 0 || chart.rows.some((r) => r.variantCount > 0);
  return (
    <div className="max-w-6xl space-y-6">
      <AdminPageHeader
        back={{ href: "/admin/size-charts", label: "Size charts" }}
        title={chart.name}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Badge tone={STATUS_TONE[chart.status]}>{chart.status.toLowerCase()}</Badge>
            {chartAudienceTitle(chart.category, chart.audience)}
            {chart.approvedAt && <span>· approved by {chart.approvedBy?.name ?? "—"} on {formatDate(chart.approvedAt, true)}</span>}
          </span>
        }
      />
      <SizeChartForm
        // A saved version remounts the form with the server state (new row ids, status, canonical unit).
        key={`${chart.status}:${chart.updatedAt.toISOString()}:${chart.rows.map((r) => r.id).join(",")}`}
        chartId={chart.id}
        status={chart.status}
        canApprove={can(user.role, "sizecharts:approve")}
        inUse={inUse}
        defaults={{
          name: chart.name,
          category: chart.category,
          audience: chart.audience,
          garmentType: chart.garmentType ?? "",
          systems: chart.systems,
          primarySystem: chart.primarySystem,
          measurementKeys: chart.measurementKeys as MeasurementKey[],
          source: chart.source ?? "",
          notes: chart.notes ?? "",
          isSampleData: chart.isSampleData,
          unit: "cm",
          rows: rowsToInput(chart.rows, "cm", chart.systems, chart.measurementKeys as MeasurementKey[]),
        }}
      />
      <Panel title={`Products using this chart (${chart.products.length})`}>
        {chart.products.length === 0 ? (
          <p className="text-sm text-muted">No products use this chart yet. Choose it in a product&apos;s “Variants & sizes” tab.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {chart.products.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                <Link href={`/admin/products/${p.id}`} className="font-medium text-brand hover:underline">{p.name}</Link>
                <Badge>{p.status.toLowerCase()}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
