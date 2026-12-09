import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/ui";
import { Accordion } from "@/components/ui/choice";
import { DivisionForm } from "@/features/admin/division-form";
import { requireStaffPage } from "@/lib/auth/guards";
import { listAdminDivisions } from "@/services/admin/taxonomy";

export const metadata: Metadata = { title: "Companies" };

export default async function DivisionsAdminPage() {
  await requireStaffPage("content:write");
  const divisions = await listAdminDivisions();
  return (
    <div className="max-w-4xl">
      <AdminPageHeader title="Group companies" description="Content for the seven company pages. Products are assigned to a company on the product form." />
      <div className="rounded-[var(--radius-lg)] border border-line bg-white px-4 sm:px-6">
        <Accordion
          items={divisions.map((d) => ({
            id: d.id,
            title: (
              <span className="flex items-center gap-3">
                <span className="size-3 shrink-0 rounded-full" style={{ background: d.accentColor }} aria-hidden />
                <span>{d.name}</span>
                <span className="text-xs font-normal text-muted">{d._count.products} products{d.isActive ? "" : " · hidden"}</span>
              </span>
            ),
            content: (
              <div className="pb-4">
                <DivisionForm
                  id={d.id}
                  initial={{
                    name: d.name, shortName: d.shortName, tagline: d.tagline, description: d.description, accentColor: d.accentColor,
                    location: d.location ?? "", heroImage: d.heroImage ?? "", services: Array.isArray(d.services) ? (d.services as string[]) : [],
                    isSampleData: d.isSampleData, isActive: d.isActive,
                  }}
                />
              </div>
            ),
          }))}
        />
      </div>
    </div>
  );
}
