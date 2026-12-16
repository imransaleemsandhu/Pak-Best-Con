"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";
import { CheckboxField, Switch } from "@/components/ui/choice";
import { Field } from "@/components/ui/field";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatServiceFee, type ServiceFee } from "@/config/services";
import { toMajorString, toMinor } from "@/lib/money";
import { normaliseWhatsAppNumber } from "@/lib/whatsapp";
import { saveSettingAction } from "./ops-actions";

type Key = "announcement" | "hero" | "contact" | "whatsapp" | "commerce" | "services";

function SettingsCard({ title, description, onSubmit, pending, children }: { title: string; description?: ReactNode; onSubmit: (e: FormEvent) => void; pending: boolean; children: ReactNode }) {
  return (
    <form onSubmit={onSubmit} noValidate className="rounded-[var(--radius-lg)] border border-line bg-white">
      <div className="border-b border-line px-4 py-3 sm:px-6">
        <h2 className="font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      <div className="space-y-4 p-4 sm:p-6">{children}</div>
      <div className="flex justify-end border-t border-line px-4 py-3 sm:px-6">
        <Button type="submit" loading={pending}>Save</Button>
      </div>
    </form>
  );
}

function useSettingForm<T extends object>(key: Key, initial: T) {
  const { run, pending } = useAdminAction();
  const [value, setValue] = useState<T>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof T>(k: K, v: T[K]) => setValue((s) => ({ ...s, [k]: v }));
  const save = (transform?: (v: T) => unknown) => async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    const res = await run(() => saveSettingAction(key, transform ? transform(value) : value));
    if (!res.ok) setErrors(Object.fromEntries(Object.entries(res.fieldErrors ?? {}).map(([k, v]) => [k, v[0] ?? ""])));
  };
  return { value, set, save, pending, errors };
}

export function AnnouncementForm({ initial }: { initial: { enabled: boolean; text: string; linkLabel: string; linkHref: string } }) {
  const f = useSettingForm("announcement", initial);
  return (
    <SettingsCard title="Announcement bar" description="A short message at the top of every store page." onSubmit={f.save()} pending={f.pending}>
      <div className="flex items-center gap-3">
        <Switch id="ann-enabled" checked={f.value.enabled} onCheckedChange={(v) => f.set("enabled", v)} />
        <Label htmlFor="ann-enabled">Show announcement</Label>
      </div>
      <Field label="Message" error={f.errors.text} hint="Up to 160 characters. Avoid promises you cannot verify (delivery times, certifications).">
        <Input value={f.value.text} onChange={(e) => f.set("text", e.target.value)} maxLength={160} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Link label" error={f.errors.linkLabel}><Input value={f.value.linkLabel} onChange={(e) => f.set("linkLabel", e.target.value)} maxLength={40} /></Field>
        <Field label="Link (site page)" error={f.errors.linkHref} hint="e.g. /shop/chemicals"><Input value={f.value.linkHref} onChange={(e) => f.set("linkHref", e.target.value)} maxLength={200} /></Field>
      </div>
    </SettingsCard>
  );
}

export function HeroForm({ initial }: { initial: { eyebrow: string; title: string; subtitle: string } }) {
  const f = useSettingForm("hero", initial);
  return (
    <SettingsCard title="Homepage hero" description="The main headline visitors see first." onSubmit={f.save()} pending={f.pending}>
      <Field label="Eyebrow" error={f.errors.eyebrow}><Input value={f.value.eyebrow} onChange={(e) => f.set("eyebrow", e.target.value)} maxLength={80} /></Field>
      <Field label="Headline" error={f.errors.title}><Input value={f.value.title} onChange={(e) => f.set("title", e.target.value)} maxLength={140} /></Field>
      <Field label="Supporting text" error={f.errors.subtitle}><Textarea rows={3} value={f.value.subtitle} onChange={(e) => f.set("subtitle", e.target.value)} maxLength={400} /></Field>
    </SettingsCard>
  );
}

export function ContactForm({ initial }: { initial: { email: string; phones: string[]; offices: { label: string; address: string }[]; hours: string } }) {
  const f = useSettingForm("contact", initial);
  return (
    <SettingsCard
      title="Contact details"
      description="Shown on the contact page and footer. Enter only real, verified details — leave fields empty rather than guessing."
      onSubmit={f.save((v) => ({ ...v, phones: v.phones.map((p) => p.trim()).filter(Boolean), offices: v.offices.filter((o) => o.label.trim() && o.address.trim()) }))}
      pending={f.pending}
    >
      <Field label="Contact e-mail" error={f.errors.email}><Input type="email" value={f.value.email} onChange={(e) => f.set("email", e.target.value)} /></Field>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Phone numbers</legend>
        {f.value.phones.map((p, i) => (
          <div key={i} className="flex gap-2">
            <Input aria-label={`Phone ${i + 1}`} value={p} onChange={(e) => f.set("phones", f.value.phones.map((x, j) => (j === i ? e.target.value : x)))} maxLength={30} />
            <Button type="button" variant="ghost" size="icon" aria-label="Remove phone" onClick={() => f.set("phones", f.value.phones.filter((_, j) => j !== i))}><Trash2 /></Button>
          </div>
        ))}
        {f.value.phones.length < 4 && <Button type="button" variant="ghost" size="sm" onClick={() => f.set("phones", [...f.value.phones, ""])}><Plus className="size-4" /> Add phone</Button>}
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Offices</legend>
        {f.value.offices.map((o, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[12rem_1fr_auto]">
            <Input aria-label={`Office ${i + 1} label`} placeholder="Label" value={o.label} onChange={(e) => f.set("offices", f.value.offices.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} maxLength={80} />
            <Input aria-label={`Office ${i + 1} address`} placeholder="Address" value={o.address} onChange={(e) => f.set("offices", f.value.offices.map((x, j) => (j === i ? { ...x, address: e.target.value } : x)))} maxLength={240} />
            <Button type="button" variant="ghost" size="icon" aria-label="Remove office" onClick={() => f.set("offices", f.value.offices.filter((_, j) => j !== i))}><Trash2 /></Button>
          </div>
        ))}
        {f.value.offices.length < 6 && <Button type="button" variant="ghost" size="sm" onClick={() => f.set("offices", [...f.value.offices, { label: "", address: "" }])}><Plus className="size-4" /> Add office</Button>}
      </fieldset>
      <Field label="Business hours" error={f.errors.hours}><Input value={f.value.hours} onChange={(e) => f.set("hours", e.target.value)} maxLength={120} /></Field>
    </SettingsCard>
  );
}

export function WhatsAppForm({ initial, envConfigured }: { initial: { number: string; defaultMessage: string }; envConfigured: boolean }) {
  const f = useSettingForm("whatsapp", initial);
  const valid = !f.value.number || normaliseWhatsAppNumber(f.value.number) !== null;
  return (
    <SettingsCard
      title="WhatsApp click-to-chat"
      description={<>Used for product, cart and order enquiry buttons. {envConfigured ? "A number is also set in the server environment; this setting overrides it when filled." : "No number is set in the server environment."} Opening a chat never places an order.</>}
      onSubmit={f.save()}
      pending={f.pending}
    >
      <Field label="Business WhatsApp number" error={f.errors.number ?? (!valid ? "Use international format without +, e.g. 923001234567" : undefined)} hint="International format, digits only. Leave empty to use the server setting or disable WhatsApp buttons.">
        <Input inputMode="tel" value={f.value.number} onChange={(e) => f.set("number", e.target.value)} maxLength={20} />
      </Field>
      <Field label="Default greeting" error={f.errors.defaultMessage}><Textarea rows={2} value={f.value.defaultMessage} onChange={(e) => f.set("defaultMessage", e.target.value)} maxLength={300} /></Field>
      {f.value.number && valid && (
        <a className="text-sm font-semibold text-brand hover:underline" href={`https://wa.me/${normaliseWhatsAppNumber(f.value.number)}`} target="_blank" rel="noopener">Test this number in WhatsApp ↗</a>
      )}
    </SettingsCard>
  );
}

interface Commerce {
  deliveryFeeMinor: number;
  freeDeliveryThresholdMinor: number | null;
  deliveryFeeIsSample: boolean;
  codEnabled: boolean;
  bankTransferEnabled: boolean;
  quoteEnabled: boolean;
  bankTransferInstructions: string;
}

export function CommerceForm({ initial }: { initial: Commerce }) {
  const f = useSettingForm("commerce", { ...initial, fee: toMajorString(initial.deliveryFeeMinor), threshold: initial.freeDeliveryThresholdMinor === null ? "" : toMajorString(initial.freeDeliveryThresholdMinor) });
  const money = /^\d{1,7}(\.\d{1,2})?$/;
  const feeOk = money.test(f.value.fee.trim());
  const thrOk = f.value.threshold.trim() === "" || money.test(f.value.threshold.trim());
  return (
    <SettingsCard
      title="Checkout & delivery"
      description="Payment options offered at checkout. Online card payments are not enabled — no gateway is integrated."
      onSubmit={(e) => {
        if (!feeOk || !thrOk) return void e.preventDefault();
        return f.save(({ fee, threshold, ...rest }) => ({ ...rest, deliveryFeeMinor: toMinor(fee.trim()), freeDeliveryThresholdMinor: threshold.trim() ? toMinor(threshold.trim()) : null }))(e);
      }}
      pending={f.pending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Standard delivery fee (Rs)" error={!feeOk ? "Enter an amount, e.g. 250" : f.errors.deliveryFeeMinor}><Input inputMode="decimal" value={f.value.fee} onChange={(e) => f.set("fee", e.target.value)} /></Field>
        <Field label="Free delivery from (Rs)" hint="Leave empty for no free delivery." error={!thrOk ? "Enter an amount or leave empty" : f.errors.freeDeliveryThresholdMinor}><Input inputMode="decimal" value={f.value.threshold} onChange={(e) => f.set("threshold", e.target.value)} /></Field>
      </div>
      <CheckboxField id="fee-sample" checked={f.value.deliveryFeeIsSample} onCheckedChange={(v) => f.set("deliveryFeeIsSample", v === true)} label="Delivery fee is illustrative" description="Shows a note at checkout that the fee will be confirmed." />
      <div className="grid gap-3 sm:grid-cols-3">
        <CheckboxField id="pm-cod" checked={f.value.codEnabled} onCheckedChange={(v) => f.set("codEnabled", v === true)} label="Cash on delivery" />
        <CheckboxField id="pm-bank" checked={f.value.bankTransferEnabled} onCheckedChange={(v) => f.set("bankTransferEnabled", v === true)} label="Bank transfer" />
        <CheckboxField id="pm-quote" checked={f.value.quoteEnabled} onCheckedChange={(v) => f.set("quoteEnabled", v === true)} label="Request a quotation" />
      </div>
      <Field label="Bank transfer instructions" hint="Shown after an order is placed with bank transfer. Enter real account details only." error={f.errors.bankTransferInstructions}>
        <Textarea rows={4} value={f.value.bankTransferInstructions} onChange={(e) => f.set("bankTransferInstructions", e.target.value)} maxLength={1000} />
      </Field>
    </SettingsCard>
  );
}

interface ServiceOfferValue {
  id: string;
  title: string;
  fee: ServiceFee;
  description: string;
  visible: boolean;
}

interface ServiceRow {
  id: string;
  title: string;
  kind: ServiceFee["kind"];
  from: string;
  to: string;
  description: string;
  visible: boolean;
}

const FEE_KINDS = [
  { value: "usd", label: "US dollars" },
  { value: "percent", label: "Percent" },
];
const amountRe = { usd: /^\d{1,6}(\.\d{1,2})?$/, percent: /^\d{1,2}(\.\d{1,2})?$|^100$/ } as const;

function toRow(o: ServiceOfferValue): ServiceRow {
  const show = (v: number) => (o.fee.kind === "usd" ? toMajorString(v) : String(v));
  return { id: o.id, title: o.title, kind: o.fee.kind, from: show(o.fee.min), to: o.fee.max === undefined ? "" : show(o.fee.max), description: o.description, visible: o.visible };
}

/** Parse a row's fee; null when the amounts are invalid. US dollars are stored in cents. */
function rowFee(r: ServiceRow): ServiceFee | null {
  const from = r.from.trim();
  const to = r.to.trim();
  if (!amountRe[r.kind].test(from) || (to && !amountRe[r.kind].test(to))) return null;
  const val = (v: string) => (r.kind === "usd" ? toMinor(v) : Number(v));
  const fee = { kind: r.kind, min: val(from), ...(to ? { max: val(to) } : {}) } as ServiceFee;
  return fee.max !== undefined && fee.max <= fee.min ? null : fee;
}

/** International fee schedule shown on /services and offered on the "Tell us what you need" form. */
export function ServicesForm({ initial }: { initial: ServiceOfferValue[] }) {
  const f = useSettingForm("services", { rows: initial.map(toRow) });
  const setRow = (i: number, patch: Partial<ServiceRow>) => f.set("rows", f.value.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const fees = f.value.rows.map(rowFee);
  return (
    <SettingsCard
      title="Services & fees"
      description="The international fee schedule on the Services page (your own service fees, not regulated rates). Hidden services are also removed from the requirement form."
      onSubmit={(e) => {
        if (fees.some((x) => x === null)) return void e.preventDefault();
        return f.save(({ rows }) => ({ offers: rows.map((r, i) => ({ id: r.id, title: r.title, description: r.description, visible: r.visible, fee: fees[i] })) }))(e);
      }}
      pending={f.pending}
    >
      {f.value.rows.map((r, i) => (
        <fieldset key={r.id} className="space-y-3 border-b border-line pb-5 last:border-0 last:pb-0">
          <legend className="sr-only">Service {i + 1}</legend>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold">
              {i + 1}. {fees[i] ? formatServiceFee(fees[i]) : "—"}
            </span>
            <CheckboxField id={`svc-${r.id}-visible`} checked={r.visible} onCheckedChange={(v) => setRow(i, { visible: v === true })} label="Show on the website" />
          </div>
          <Field label="Title" error={f.errors[`offers.${i}.title`]}>
            <Input value={r.title} onChange={(e) => setRow(i, { title: e.target.value })} maxLength={80} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field id={`svc-${r.id}-kind`} label="Fee in">
              <Select id={`svc-${r.id}-kind`} value={r.kind} onValueChange={(v) => setRow(i, { kind: v as ServiceRow["kind"] })} options={FEE_KINDS} />
            </Field>
            <Field label={r.kind === "usd" ? "From (US$)" : "From (%)"} error={!fees[i] ? "Check the amounts: numbers only, upper above lower" : undefined}>
              <Input inputMode="decimal" value={r.from} onChange={(e) => setRow(i, { from: e.target.value })} />
            </Field>
            <Field label={r.kind === "usd" ? "To (US$)" : "To (%)"} hint="Leave empty for a single fee.">
              <Input inputMode="decimal" value={r.to} onChange={(e) => setRow(i, { to: e.target.value })} />
            </Field>
          </div>
          <Field label="What is included" error={f.errors[`offers.${i}.description`]}>
            <Textarea rows={2} value={r.description} onChange={(e) => setRow(i, { description: e.target.value })} maxLength={240} />
          </Field>
        </fieldset>
      ))}
    </SettingsCard>
  );
}
