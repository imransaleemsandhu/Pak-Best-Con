"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ImageField } from "@/components/admin/image-field";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/choice";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import type { DivisionInput } from "@/lib/validation/admin";
import { updateDivisionAction } from "./catalog-actions";

type V = { name: string; shortName: string; tagline: string; description: string; accentColor: string; location: string; heroImage: string; services: string[]; isSampleData: boolean; isActive: boolean };

export function DivisionForm({ id, initial }: { id: string; initial: V }) {
  const { run, pending } = useAdminAction();
  const [v, setV] = useState<V>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof V>(k: K, val: V[K]) => setV((s) => ({ ...s, [k]: val }));
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setErrors({});
        const payload: DivisionInput = { ...v, services: v.services.map((s) => s.trim()).filter(Boolean) };
        const res = await run(() => updateDivisionAction(id, payload));
        if (!res.ok) setErrors(Object.fromEntries(Object.entries(res.fieldErrors ?? {}).map(([k, m]) => [k, m[0] ?? ""])));
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Company name" required error={errors.name}><Input value={v.name} onChange={(e) => set("name", e.target.value)} maxLength={120} /></Field>
        <Field label="Short name" required error={errors.shortName}><Input value={v.shortName} onChange={(e) => set("shortName", e.target.value)} maxLength={40} /></Field>
      </div>
      <Field label="Tagline" required error={errors.tagline}><Input value={v.tagline} onChange={(e) => set("tagline", e.target.value)} maxLength={200} /></Field>
      <Field label="Introduction" required error={errors.description} hint="Factual description only — no unverified certifications or registrations."><Textarea rows={5} value={v.description} onChange={(e) => set("description", e.target.value)} maxLength={4000} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Accent colour" error={errors.accentColor} hint="Hex, e.g. #1D63D8">
          <div className="flex gap-2">
            <input type="color" aria-label="Pick accent colour" value={/^#[0-9a-f]{6}$/i.test(v.accentColor) ? v.accentColor : "#1D63D8"} onChange={(e) => set("accentColor", e.target.value)} className="h-11 w-12 cursor-pointer rounded-[var(--radius-sm)] border border-line bg-white p-1" />
            <Input value={v.accentColor} onChange={(e) => set("accentColor", e.target.value)} maxLength={7} />
          </div>
        </Field>
        <Field label="Location" error={errors.location} hint="Only a verified city/address."><Input value={v.location} onChange={(e) => set("location", e.target.value)} maxLength={240} /></Field>
      </div>
      <Field label="Hero image" id={`div-hero-${id}`} error={errors.heroImage}>
        <ImageField id={`div-hero-${id}`} folder="content" value={v.heroImage} onChange={(x) => set("heroImage", x)} />
      </Field>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Services / capabilities</legend>
        {v.services.map((s, i) => (
          <div key={i} className="flex gap-2">
            <Input aria-label={`Service ${i + 1}`} value={s} onChange={(e) => set("services", v.services.map((x, j) => (j === i ? e.target.value : x)))} maxLength={120} />
            <Button type="button" variant="ghost" size="icon" aria-label="Remove service" onClick={() => set("services", v.services.filter((_, j) => j !== i))}><Trash2 /></Button>
          </div>
        ))}
        {v.services.length < 12 && <Button type="button" variant="ghost" size="sm" onClick={() => set("services", [...v.services, ""])}><Plus className="size-4" /> Add service</Button>}
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <CheckboxField id={`div-active-${id}`} checked={v.isActive} onCheckedChange={(x) => set("isActive", x === true)} label="Visible on the website" />
        <CheckboxField id={`div-sample-${id}`} checked={v.isSampleData} onCheckedChange={(x) => set("isSampleData", x === true)} label="Content awaiting approval" description="Shows a ‘sample content’ notice on the page." />
      </div>
      <div className="flex justify-end">
        <Button type="submit" loading={pending}>Save company</Button>
      </div>
    </form>
  );
}
