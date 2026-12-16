import type { Metadata } from "next";
import { FilterBar } from "@/components/admin/filter-bar";
import { AdminPageHeader, DataTable } from "@/components/admin/ui";
import { Pagination } from "@/components/ui/misc";
import { EnquiryDetailDialog, EnquiryStatusSelect } from "@/features/admin/ops-controls";
import { enquiryTypeLabel } from "@/lib/enquiry-type";
import { enumOf, hrefWith, one, pageOf, type SP } from "@/features/admin/params";
import { requireStaffPage } from "@/lib/auth/guards";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { ENQUIRY_STATUSES, listEnquiries } from "@/services/enquiries";

export const metadata: Metadata = { title: "Enquiries" };

const TYPES = ["GENERAL", "PRODUCT", "QUOTE", "DIVISION", "ORDER", "SOURCING", "PRODUCT_IDEA"] as const;

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireStaffPage("enquiries:read");
  const canWrite = can(user.role, "enquiries:write");
  const sp = await searchParams;
  const { items, total, page, pageCount } = await listEnquiries({ q: one(sp, "q"), status: enumOf(sp, "status", ENQUIRY_STATUSES), type: enumOf(sp, "type", TYPES), page: pageOf(sp) });
  return (
    <>
      <AdminPageHeader title="Enquiries" description={`${total} enquir${total === 1 ? "y" : "ies"}. WhatsApp rows record that a visitor opened a chat — the conversation itself happens in WhatsApp.`} />
      <FilterBar
        searchPlaceholder="Name, e-mail, phone, company or message"
        fields={[
          { kind: "select", name: "status", label: "Statuses", options: ENQUIRY_STATUSES.map((s) => ({ value: s, label: s.charAt(0) + s.slice(1).toLowerCase() })) },
          { kind: "select", name: "type", label: "Types", options: TYPES.map((t) => ({ value: t, label: enquiryTypeLabel(t) })) },
        ]}
      />
      <DataTable
        rows={items}
        rowKey={(q) => q.id}
        empty="No enquiries match."
        mobileTitle={(q) => q.subject || q.name || "Enquiry"}
        columns={[
          { header: "Received", cell: (q) => formatDate(q.createdAt, true) },
          { header: "From", hideOnMobile: true, cell: (q) => (<span><span className="block font-medium">{q.name ?? "—"}</span><span className="block text-xs text-muted">{q.email ?? q.phone ?? ""}</span></span>) },
          { header: "Subject", cell: (q) => <span className="line-clamp-2 max-w-72">{q.subject || q.message}</span> },
          { header: "Type", cell: (q) => `${enquiryTypeLabel(q.type)}${q.channel === "WHATSAPP" ? " · WhatsApp" : ""}${q.attachments.length ? ` · ${q.attachments.length} file${q.attachments.length === 1 ? "" : "s"}` : ""}` },
          { header: "Status", cell: (q) => <EnquiryStatusSelect id={q.id} status={q.status} canWrite={canWrite} /> },
          { header: "", className: "text-right", cell: (q) => <EnquiryDetailDialog canWrite={canWrite} enquiry={{ ...q, createdAt: formatDate(q.createdAt, true) }} /> },
        ]}
      />
      <Pagination className="mt-6" page={page} pageCount={pageCount} hrefFor={(n) => hrefWith("/admin/enquiries", sp, { page: n })} />
    </>
  );
}
