"use client";

import { useState } from "react";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ORDER_STATUS_LABEL, ORDER_TRANSITIONS } from "@/services/orders/status";
import type { OrderStatus } from "@/generated/prisma/enums";
import { recordPaymentAction, setQuotedTotalAction, updateOrderMetaAction, updateOrderStatusAction } from "./ops-actions";

interface Props {
  orderId: string;
  status: OrderStatus;
  canWrite: boolean;
  hasPendingPayment: boolean;
  isQuote: boolean;
  trackingCarrier: string | null;
  trackingNumber: string | null;
  internalNotes: string | null;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-5">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function OrderActionsPanel(p: Props) {
  const { run, pending } = useAdminAction();
  const next = ORDER_TRANSITIONS[p.status];
  const [selected, setTo] = useState<OrderStatus | "">(next[0] ?? "");
  // Only ever submit a status that is valid from the current one (defence in depth alongside the remount key).
  const to: OrderStatus | "" = selected && next.includes(selected) ? selected : (next[0] ?? "");
  const [note, setNote] = useState("");
  const [reference, setReference] = useState("");
  const [quote, setQuote] = useState("");
  const [meta, setMeta] = useState({ trackingCarrier: p.trackingCarrier ?? "", trackingNumber: p.trackingNumber ?? "", internalNotes: p.internalNotes ?? "" });

  if (!p.canWrite) return <Section title="Actions"><p className="text-sm text-muted">You have read-only access to orders.</p></Section>;

  const destructive = to === "CANCELLED" || to === "REFUNDED";
  const changeStatus = () => run(() => updateOrderStatusAction({ orderId: p.orderId, status: to, note })).then((r) => r.ok && setNote(""));

  return (
    <div className="space-y-4">
      <Section title="Update status">
        {next.length === 0 ? (
          <p className="text-sm text-muted">This order is final — no further status changes are possible.</p>
        ) : (
          <div className="space-y-3">
            <Field label="Move to" id="order-next-status">
              <Select id="order-next-status" value={to} onValueChange={(v) => setTo(v as OrderStatus)} options={next.map((s) => ({ value: s, label: ORDER_STATUS_LABEL[s] }))} />
            </Field>
            <Field label="Note to customer (optional)" hint="Shown in the customer’s order history. Use Internal notes below for private remarks." id="order-status-note">
              <Textarea id="order-status-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
            </Field>
            {to === "CANCELLED" && <p className="text-xs text-muted">Cancelling before shipment returns the items to stock automatically.</p>}
            {destructive ? (
              <ConfirmDialog
                title={`Mark this order as ${ORDER_STATUS_LABEL[to as OrderStatus].toLowerCase()}?`}
                description="This cannot be undone. The change is recorded in the order history and audit log."
                confirmLabel={`Yes, ${ORDER_STATUS_LABEL[to as OrderStatus].toLowerCase()}`}
                tone="danger"
                onConfirm={changeStatus}
                trigger={<Button variant="danger" block disabled={!to || pending}>Update status</Button>}
              />
            ) : (
              <Button block onClick={changeStatus} loading={pending} disabled={!to}>
                Update status
              </Button>
            )}
          </div>
        )}
      </Section>

      {p.hasPendingPayment && p.status !== "CANCELLED" && p.status !== "REFUNDED" && (
        <Section title="Record payment">
          <p className="mb-3 text-sm text-muted">Use when a bank transfer or cash payment has actually been received. Cash on delivery is marked paid automatically on delivery.</p>
          <div className="space-y-3">
            <Field label="Reference (optional)" id="pay-ref">
              <Input id="pay-ref" value={reference} onChange={(e) => setReference(e.target.value)} maxLength={80} placeholder="Bank reference or receipt no." />
            </Field>
            <ConfirmDialog
              title="Record this payment as received?"
              description="Revenue figures on the dashboard will include this order."
              confirmLabel="Record payment"
              tone="primary"
              onConfirm={() => run(() => recordPaymentAction(p.orderId, reference))}
              trigger={<Button variant="secondary" block disabled={pending}>Mark as paid</Button>}
            />
          </div>
        </Section>
      )}

      {p.isQuote && (p.status === "PENDING" || p.status === "CONFIRMED") && (
        <Section title="Set quoted total">
          <div className="flex gap-2">
            <Input aria-label="Quoted total in rupees" inputMode="decimal" value={quote} onChange={(e) => setQuote(e.target.value)} placeholder="Total in Rs" />
            <Button variant="secondary" onClick={() => run(() => setQuotedTotalAction(p.orderId, quote))} loading={pending}>Save</Button>
          </div>
        </Section>
      )}

      <Section title="Tracking & internal notes">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => updateOrderMetaAction({ orderId: p.orderId, ...meta }));
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            <Field label="Carrier" id="trk-carrier">
              <Input id="trk-carrier" value={meta.trackingCarrier} onChange={(e) => setMeta({ ...meta, trackingCarrier: e.target.value })} maxLength={60} placeholder="e.g. courier name" />
            </Field>
            <Field label="Tracking number" id="trk-number">
              <Input id="trk-number" value={meta.trackingNumber} onChange={(e) => setMeta({ ...meta, trackingNumber: e.target.value })} maxLength={80} />
            </Field>
          </div>
          <Field label="Internal notes" hint="Never shown to the customer." id="int-notes">
            <Textarea id="int-notes" rows={3} value={meta.internalNotes} onChange={(e) => setMeta({ ...meta, internalNotes: e.target.value })} maxLength={2000} />
          </Field>
          <Button type="submit" variant="secondary" loading={pending}>Save details</Button>
        </form>
      </Section>
    </div>
  );
}
