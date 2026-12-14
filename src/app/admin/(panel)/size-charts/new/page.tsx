import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/ui";
import { SizeChartForm } from "@/features/admin/size-chart-form";
import { requireStaffPage } from "@/lib/auth/guards";
import { blankRow } from "@/lib/sizing/form";
import { can } from "@/lib/permissions";

export const metadata: Metadata = { title: "New size chart" };

export default async function NewSizeChartPage() {
  const user = await requireStaffPage("sizecharts:write");
  return (
    <div className="max-w-6xl">
      <AdminPageHeader back={{ href: "/admin/size-charts", label: "Size charts" }} title="New size chart" description="Saved as a draft. An administrator approves it before shoppers see conversions." />
      <SizeChartForm
        canApprove={can(user.role, "sizecharts:approve")}
        inUse={false}
        defaults={{ name: "", category: "CLOTHING", audience: "MEN", garmentType: "", systems: ["INT", "UK", "US"], primarySystem: "INT", measurementKeys: ["chest", "waist"], source: "", notes: "", isSampleData: false, unit: "cm", rows: [blankRow(["INT", "UK", "US"], ["chest", "waist"])] }}
      />
    </div>
  );
}
