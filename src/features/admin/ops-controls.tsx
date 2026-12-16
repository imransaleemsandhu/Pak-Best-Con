"use client";

import { FileText } from "lucide-react";
import { useState } from "react";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { requirementLabel, serviceTitle } from "@/config/services";
import { countryName } from "@/lib/customs/countries";
import { sourcingDetailsSchema } from "@/lib/validation/sourcing";
import { productIdeaDetailsSchema } from "@/lib/validation/product-idea";
import { ideaKindLabel } from "@/config/product-idea";
import { enquiryTypeLabel } from "@/lib/enquiry-type";
import { setCustomerStatusAction, updateEnquiryAction } from "./ops-actions";

export function CustomerStatusButton({ id, status }: { id: string; status: "ACTIVE" | "DISABLED" }) {
  const { run } = useAdminAction();
  const disabling = status === "ACTIVE";
  return (
    <ConfirmDialog
      title={disabling ? "Disable this account?" : "Re-enable this account?"}
      description={disabling ? "The customer is signed out everywhere and cannot sign in. Their order history is kept." : "The customer will be able to sign in again."}
      confirmLabel={disabling ? "Disable account" : "Enable account"}
      tone={disabling ? "danger" : "primary"}
      onConfirm={() => run(() => setCustomerStatusAction(id, disabling ? "DISABLED" : "ACTIVE"))}
      trigger={<Button variant={disabling ? "danger" : "secondary"}>{disabling ? "Disable account" : "Enable account"}</Button>}
    />
  );
}

const ENQ_STATUS = [
  { value: "NEW", label: "New" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "QUOTED", label: "Quoted" },
  { value: "CONVERTED", label: "Converted" },
  { value: "CLOSED", label: "Closed" },
];

export interface EnquiryView {
  id: string;
  type: string;
  channel: string;
  status: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  subject: string | null;
  message: string;
  quantity: number | null;
  orderNumber: string | null;
  /** SOURCING enquiries: structured requirement (JSON column, parsed defensively). */
  details?: unknown;
  internalNotes: string | null;
  createdAt: string;
  product: { name: string; slug: string } | null;
  division: { shortName: string } | null;
  /** PRODUCT_IDEA enquiries: confidential files, downloaded through the guarded admin route. */
  attachments?: { id: string; fileName: string; mimeType: string; bytes: number }[];
}

export function EnquiryStatusSelect({ id, status, canWrite }: { id: string; status: string; canWrite: boolean }) {
  const { run, pending } = useAdminAction();
  return <Select size="sm" aria-label="Enquiry status" className="w-36" value={status} disabled={!canWrite || pending} onValueChange={(v) => run(() => updateEnquiryAction(id, { status: v }))} options={ENQ_STATUS} />;
}

export function EnquiryDetailDialog({ enquiry: q, canWrite }: { enquiry: EnquiryView; canWrite: boolean }) {
  const { run, pending } = useAdminAction();
  const [notes, setNotes] = useState(q.internalNotes ?? "");
  const rows: [string, React.ReactNode][] = [
    ["Received", q.createdAt],
    ["Type", `${enquiryTypeLabel(q.type)} · ${q.channel === "WHATSAPP" ? "WhatsApp click (message content not captured)" : "web form"}`],
    ["Name", q.name],
    ["E-mail", q.email && <a className="text-brand hover:underline" href={`mailto:${q.email}`}>{q.email}</a>],
    ["Phone", q.phone && <a className="text-brand hover:underline" href={`tel:${q.phone}`}>{q.phone}</a>],
    ["Company", q.company],
    ["Product", q.product && <a className="text-brand hover:underline" href={`/product/${q.product.slug}`} target="_blank" rel="noopener">{q.product.name}</a>],
    ["Group company", q.division?.shortName],
    ["Quantity", q.quantity],
    ["Order", q.orderNumber],
  ];
  const d = sourcingDetailsSchema.safeParse(q.details);
  if (d.success) {
    rows.push(
      ["Needs", requirementLabel(d.data.need)],
      ["Destination", `${countryName(d.data.destinationCountry)} (${d.data.destinationCountry})`],
      ["Quantity", d.data.quantity],
      ["Target budget", d.data.budget],
      ["Service", d.data.service && (serviceTitle(d.data.service) ?? d.data.service)],
    );
  }
  const idea = productIdeaDetailsSchema.safeParse(q.details);
  if (idea.success) {
    rows.push(
      ["Sending", ideaKindLabel(idea.data.kind)],
      ["Country", `${countryName(idea.data.country)} (${idea.data.country})`],
      ["Quantity", idea.data.quantity],
      ["Target price", idea.data.targetPrice],
      ["NDA", idea.data.ndaRequested ? <strong className="text-danger">Requested — sign before discussing details</strong> : "Not requested"],
      ["Physical sample", idea.data.physicalSample ? "Yes — send shipping instructions" : "No"],
    );
  }
  const files = q.attachments ?? [];
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">View</Button>
      </DialogTrigger>
      <DialogContent title={q.subject || "Enquiry"} size="lg">
        <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-1.5 text-sm">
          {rows.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd className="min-w-0 break-words">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 whitespace-pre-wrap rounded-[var(--radius-md)] bg-mist p-4 text-sm">{q.message}</p>
        {files.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-medium">Confidential attachments</p>
            <ul className="mt-2 divide-y divide-line rounded-[var(--radius-md)] border border-line text-sm" aria-label="Confidential attachments">
              {files.map((f) => (
                <li key={f.id}>
                  <a className="flex min-h-11 items-center gap-2.5 px-3 text-brand hover:underline" href={`/api/admin/enquiries/attachments/${f.id}`} download={f.fileName}>
                    <FileText className="size-4 shrink-0" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{f.fileName}</span>
                    <span className="shrink-0 text-xs text-muted tabular">{Math.max(1, Math.round(f.bytes / 1024))} KB</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-xs text-muted">Downloads are recorded in the audit log. Do not forward these files outside the team.</p>
          </div>
        )}
        {canWrite && (
          <form className="mt-4 space-y-2" onSubmit={(e) => { e.preventDefault(); run(() => updateEnquiryAction(q.id, { internalNotes: notes || null })); }}>
            <Field label="Internal notes">
              <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} />
            </Field>
            <div className="flex items-center justify-between gap-2">
              <EnquiryStatusSelect id={q.id} status={q.status} canWrite={canWrite} />
              <Button type="submit" variant="secondary" loading={pending}>Save notes</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
