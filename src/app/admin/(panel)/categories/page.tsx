import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/ui";
import { Badge } from "@/components/ui/misc";
import { CategoryDialog, CategoryRowControls } from "@/features/admin/taxonomy-forms";
import { requireStaffPage } from "@/lib/auth/guards";
import { listAdminCategories, listAdminDivisions } from "@/services/admin/taxonomy";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireStaffPage("categories:write");
  const [cats, divs] = await Promise.all([listAdminCategories(), listAdminDivisions()]);
  const divisions = divs.map((d) => ({ id: d.id, name: d.name }));
  const roots = cats.filter((c) => !c.parentId);
  const childrenOf = (id: string) => cats.filter((c) => c.parentId === id);
  const toForm = (c: (typeof cats)[number]) => ({
    id: c.id, name: c.name, slug: c.slug, description: c.description ?? "", parentId: c.parentId ?? "none", imagePath: c.imagePath ?? "",
    sortOrder: c.sortOrder, isActive: c.isActive, isDepartment: c.isDepartment, seoTitle: c.seoTitle ?? "", seoDescription: c.seoDescription ?? "",
    divisionIds: c.divisions.map((d) => d.divisionId),
  });
  const Row = ({ c, depth, isFirst, isLast }: { c: (typeof cats)[number]; depth: number; isFirst: boolean; isLast: boolean }) => (
    <li className={`flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:gap-3 ${depth ? "pl-5 sm:pl-7" : ""}`}>
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          {depth > 0 && <span className="mr-1 text-muted" aria-hidden>└</span>}
          {c.name}
        </p>
        <p className="break-all text-xs text-muted">/shop/{c.slug} · {c._count.products} product{c._count.products === 1 ? "" : "s"}</p>
      </div>
      <div className="flex items-center justify-between gap-2 sm:justify-end">
      <div className="flex flex-wrap gap-1.5">
        {c.isDepartment && <Badge tone="brand">Department</Badge>}
        {!c.isActive && <Badge tone="warning">Inactive</Badge>}
      </div>
      <div className="-mr-2 flex">
        <CategoryRowControls id={c.id} name={c.name} isFirst={isFirst} isLast={isLast} />
        <CategoryDialog category={toForm(c)} parents={roots} divisions={divisions} />
      </div>
      </div>
    </li>
  );
  return (
    <>
      <AdminPageHeader title="Categories" description="Order, nest and activate the store's categories." actions={<CategoryDialog parents={roots} divisions={divisions} />} />
      <ul className="divide-y divide-line rounded-[var(--radius-lg)] border border-line bg-white px-4 sm:px-5">
        {roots.map((r, i) => {
          const kids = childrenOf(r.id);
          return (
            <li key={r.id}>
              <ul className="divide-y divide-line/70">
                <Row c={r} depth={0} isFirst={i === 0} isLast={i === roots.length - 1} />
                {kids.map((k, j) => <Row key={k.id} c={k} depth={1} isFirst={j === 0} isLast={j === kids.length - 1} />)}
              </ul>
            </li>
          );
        })}
      </ul>
    </>
  );
}
