"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowDown, ArrowUp, BadgeCheck, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox, CheckboxField } from "@/components/ui/choice";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, FormMessage } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { CATEGORY_RULES, MEASUREMENT_INFO, SIZE_AUDIENCE_LABEL, SIZE_CATEGORIES, SIZE_SYSTEM_LABEL, type MeasurementKey, type SizeCategory, type SizeSystem } from "@/lib/sizing/catalog";
import { validateChart, type ChartRowData } from "@/lib/sizing/chart";
import { parseRangeToMm, type MeasurementUnit } from "@/lib/sizing/units";
import { sizeChartInputSchema } from "@/lib/validation/sizing";
import { SizeSystemSwitch, UNIT_LABEL } from "@/features/product/size-system";
import { blankRow, convertMeasurementText, convertRows, rowsForSubmit } from "@/lib/sizing/form";
import { approveSizeChartAction, archiveSizeChartAction, deleteSizeChartAction, saveSizeChartAction } from "./sizing-customs-actions";

type In = z.input<typeof sizeChartInputSchema>;
type Out = z.output<typeof sizeChartInputSchema>;

export interface SizeChartFormProps {
  chartId?: string;
  status?: "DRAFT" | "APPROVED" | "ARCHIVED";
  defaults: In;
  canApprove: boolean;
  inUse: boolean;
}

export function SizeChartForm({ chartId, status, defaults, canApprove, inUse }: SizeChartFormProps) {
  const router = useRouter();
  const form = useForm<In, unknown, Out>({ resolver: zodResolver(sizeChartInputSchema), defaultValues: defaults, mode: "onSubmit" });
  const { register, control, handleSubmit, formState, setValue, getValues } = form;
  const rows = useFieldArray({ control, name: "rows" });
  const category = (useWatch({ control, name: "category" }) ?? "CLOTHING") as SizeCategory;
  const systems = (useWatch({ control, name: "systems" }) ?? []) as SizeSystem[];
  const primary = useWatch({ control, name: "primarySystem" }) as SizeSystem;
  const keys = (useWatch({ control, name: "measurementKeys" }) ?? []) as MeasurementKey[];
  const unit = (useWatch({ control, name: "unit" }) ?? "cm") as MeasurementUnit;
  const watchedAll = useWatch({ control });
  const rules = CATEGORY_RULES[category];
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const archived = status === "ARCHIVED";

  // Live rule check (the server repeats it): errors block saving, warnings only inform.
  const live = useMemo(() => {
    const v = watchedAll as In;
    const toMm = (s?: string) => (s ? parseRangeToMm(s, (v.unit ?? "cm") as MeasurementUnit) : null);
    return validateChart({
      name: v.name ?? "",
      category: (v.category ?? "CLOTHING") as SizeCategory,
      audience: v.audience ?? "UNISEX",
      systems: (v.systems ?? []) as SizeSystem[],
      primarySystem: (v.primarySystem ?? "INT") as SizeSystem,
      measurementKeys: (v.measurementKeys ?? []) as MeasurementKey[],
      source: v.source ?? null,
      rows: (v.rows ?? []).map((r) => ({
        labels: (r?.labels ?? {}) as ChartRowData["labels"],
        measurements: Object.fromEntries(Object.entries(r?.measurements ?? {}).flatMap(([k, s]) => (toMm(s as string) ? [[k, toMm(s as string)!]] : []))),
      })),
    });
  }, [watchedAll]);

  const changeCategory = (c: SizeCategory) => {
    const r = CATEGORY_RULES[c];
    setValue("category", c, { shouldDirty: true });
    const keptSystems = getValues("systems").filter((s) => r.systems.includes(s));
    const nextSystems = keptSystems.length ? keptSystems : [r.systems[0]!];
    setValue("systems", nextSystems, { shouldDirty: true });
    if (!nextSystems.includes(getValues("primarySystem"))) setValue("primarySystem", nextSystems[0]!, { shouldDirty: true });
    setValue("measurementKeys", (getValues("measurementKeys") ?? []).filter((k) => r.measurements.includes(k)), { shouldDirty: true });
    if (!r.audiences.includes(getValues("audience"))) setValue("audience", r.audiences[0]!, { shouldDirty: true });
  };

  const toggleSystem = (s: SizeSystem, on: boolean) => {
    const next = rules.systems.filter((x) => (x === s ? on : systems.includes(x)));
    setValue("systems", next, { shouldDirty: true });
    if (!next.includes(primary) && next[0]) setValue("primarySystem", next[0], { shouldDirty: true });
  };

  const toggleKey = (k: MeasurementKey, on: boolean) => {
    setValue("measurementKeys", rules.measurements.filter((x) => (x === k ? on : keys.includes(x))), { shouldDirty: true });
  };

  /** Switching units converts what was typed, so nothing has to be re-entered. */
  // Changing the display unit is not an edit: an unchanged form is re-based on the saved values in the new unit
  // (no rounding drift); with pending edits the typed values are converted in place.
  const baseUnit = (defaults.unit ?? "cm") as MeasurementUnit;
  const changeUnit = (next: MeasurementUnit) => {
    if (next === unit) return;
    if (!formState.isDirty) {
      form.reset({ ...defaults, rows: convertRows(defaults.rows ?? [], baseUnit, next), unit: next });
      return;
    }
    const current = getValues("rows") ?? [];
    current.forEach((r, i) => {
      for (const [k, s] of Object.entries(r.measurements ?? {})) {
        if (s) setValue(`rows.${i}.measurements.${k as MeasurementKey}`, convertMeasurementText(s, unit, next), { shouldDirty: true });
      }
    });
    setValue("unit", next);
  };

  const onSubmit = handleSubmit(
    async (values) => {
      setServerErrors([]);
      const v = getValues();
      const res = await saveSizeChartAction({ ...v, unit: baseUnit, rows: rowsForSubmit(v.rows ?? [], unit, { unit: baseUnit, rows: defaults.rows ?? [] }) }, chartId);
      void values;
      if (!res.ok) {
        setServerErrors(Object.values(res.fieldErrors ?? {}).flat().length ? Object.values(res.fieldErrors ?? {}).flat() : [res.error]);
        toast.error(res.error);
        return;
      }
      if (status === "APPROVED" && res.data.status === "DRAFT") toast.info("Saved. The chart changed, so it is a draft again and needs approval.");
      else toast.success("Size chart saved.");
      form.reset(getValues());
      if (chartId) router.refresh();
      else router.push(`/admin/size-charts/${res.data.id}`);
    },
    () => toast.error("Please fix the highlighted problems."),
  );

  const act = async (kind: "approve" | "archive" | "restore" | "delete") => {
    if (!chartId) return;
    setBusy(kind);
    const res =
      kind === "approve" ? await approveSizeChartAction(chartId) : kind === "delete" ? await deleteSizeChartAction(chartId) : await archiveSizeChartAction(chartId, kind === "archive");
    setBusy(null);
    if (!res.ok) return void toast.error(res.error);
    toast.success(res.message ?? "Done.");
    if (kind === "delete") router.push("/admin/size-charts");
    else router.refresh();
  };

  const rowError = (i: number) => live.errors.filter((x) => x.path.startsWith(`rows.${i}.`));
  const addRow = () => rows.append(blankRow(systems, keys));

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6" aria-label="Size chart">
      <section className="rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-6">
        <h2 className="font-semibold">Chart</h2>
        <p className="mt-0.5 text-sm text-muted">One chart per category, audience and garment type. Values must come from an approved source (manufacturer chart or standard) — never from a general conversion table.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Field label="Name" required error={formState.errors.name?.message} hint="e.g. FS Leather men's shirts">
            <Input {...register("name")} disabled={archived} />
          </Field>
          <Field label="Garment / product type" error={formState.errors.garmentType?.message} hint="Optional, e.g. Shirts, Trousers, Loafers">
            <Input {...register("garmentType")} disabled={archived} />
          </Field>
          <Field label="Sizing category" required id="sc-category" hint={inUse ? "Fixed while products use this chart." : undefined}>
            <Select id="sc-category" value={category} onValueChange={(v) => changeCategory(v as SizeCategory)} disabled={archived || inUse} options={SIZE_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_RULES[c].label }))} />
          </Field>
          <Field label="Audience" required id="sc-audience" error={live.errors.find((x) => x.path === "audience")?.message}>
            <Controller
              control={control}
              name="audience"
              render={({ field }) => <Select id="sc-audience" value={field.value} onValueChange={field.onChange} disabled={archived || inUse} options={rules.audiences.map((a) => ({ value: a, label: SIZE_AUDIENCE_LABEL[a] }))} />}
            />
          </Field>
        </div>
        <fieldset className="mt-5">
          <legend className="text-sm font-medium">Size systems in this chart</legend>
          <p className="text-xs text-muted">Only systems used for {rules.label.toLowerCase()} are offered.</p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            {rules.systems.map((s) => (
              <label key={s} className="inline-flex min-h-11 items-center gap-2 text-sm">
                <Checkbox checked={systems.includes(s)} onCheckedChange={(v) => toggleSystem(s, v === true)} disabled={archived} aria-label={SIZE_SYSTEM_LABEL[s]} />
                <span className="font-semibold">{s}</span> <span className="text-muted">{SIZE_SYSTEM_LABEL[s]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Field label="Primary system" required id="sc-primary" hint="The system your stock is labelled in. Every size needs a label in it.">
            <Controller control={control} name="primarySystem" render={({ field }) => <Select id="sc-primary" value={field.value} onValueChange={field.onChange} disabled={archived} options={systems.map((s) => ({ value: s, label: `${s} — ${SIZE_SYSTEM_LABEL[s]}` }))} />} />
          </Field>
        </div>
        <fieldset className="mt-5">
          <legend className="text-sm font-medium">Measurements</legend>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            {rules.measurements.map((k) => (
              <label key={k} className="inline-flex min-h-11 items-center gap-2 text-sm">
                <Checkbox checked={keys.includes(k)} onCheckedChange={(v) => toggleKey(k, v === true)} disabled={archived} aria-label={MEASUREMENT_INFO[k].label} />
                {MEASUREMENT_INFO[k].label}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Sizes</h2>
            <p className="mt-0.5 text-sm text-muted">One row per size, smallest first. Leave a system blank where the source gives no value — it is shown as “—”, never guessed. Measurements: a value or a range, e.g. 96-101.</p>
          </div>
          {keys.length > 0 && <SizeSystemSwitch systems={["cm", "in"]} value={unit} onChange={(u) => changeUnit(u as MeasurementUnit)} name="chart-unit" label="Measurement unit" optionLabels={UNIT_LABEL} />}
        </div>
        <div className="relative mt-4 overflow-x-auto rounded-[var(--radius-md)] border border-line">
          <table className="w-full min-w-max text-sm">
            <thead className="bg-mist text-left text-xs font-semibold uppercase tracking-[0.06em] text-muted">
              <tr>
                <th scope="col" className="px-3 py-2">#</th>
                {systems.map((s) => (
                  <th key={s} scope="col" className="px-3 py-2">
                    {s}
                    {s === primary && <span className="text-danger" aria-label="required"> *</span>}
                  </th>
                ))}
                {keys.map((k) => (
                  <th key={k} scope="col" className="px-3 py-2 normal-case tracking-normal">
                    {MEASUREMENT_INFO[k].label} ({unit})
                  </th>
                ))}
                <th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.fields.map((r, i) => {
                const errs = rowError(i);
                return (
                  <tr key={r.id} className="border-t border-line align-top">
                    <td className="px-3 py-2 pt-4 tabular text-muted">{i + 1}</td>
                    {systems.map((s) => (
                      <td key={s} className="px-2 py-2">
                        <Input aria-label={`Size ${i + 1} ${s} label`} className="w-24" maxLength={24} {...register(`rows.${i}.labels.${s}`)} aria-invalid={errs.some((x) => x.path === `rows.${i}.labels.${s}`) || undefined} disabled={archived} />
                      </td>
                    ))}
                    {keys.map((k) => (
                      <td key={k} className="px-2 py-2">
                        <Input aria-label={`Size ${i + 1} ${MEASUREMENT_INFO[k].label} in ${unit}`} inputMode="decimal" className="w-28" {...register(`rows.${i}.measurements.${k}`)} disabled={archived} />
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-2 py-2">
                      <Button type="button" variant="ghost" size="icon" aria-label={`Move size ${i + 1} up`} disabled={i === 0 || archived} onClick={() => rows.move(i, i - 1)}><ArrowUp /></Button>
                      <Button type="button" variant="ghost" size="icon" aria-label={`Move size ${i + 1} down`} disabled={i === rows.fields.length - 1 || archived} onClick={() => rows.move(i, i + 1)}><ArrowDown /></Button>
                      <Button type="button" variant="ghost" size="icon" aria-label={`Remove size ${i + 1}`} disabled={archived} onClick={() => rows.remove(i)}><Trash2 /></Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {rows.fields.length === 0 && <p className="mt-3 text-sm text-muted">No sizes yet.</p>}
        {!archived && (
          <Button type="button" variant="secondary" className="mt-3" onClick={addRow}>
            <Plus className="size-4" /> Add size
          </Button>
        )}
        {(live.errors.length > 0 || live.warnings.length > 0 || serverErrors.length > 0) && (
          <ul className="mt-4 space-y-1 text-sm" aria-live="polite">
            {[...new Set([...serverErrors, ...live.errors.map((x) => x.message)])].map((m) => (
              <li key={m} className="flex items-start gap-1.5 text-danger"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />{m}</li>
            ))}
            {live.warnings.map((w) => (
              <li key={w.path + w.message} className="flex items-start gap-1.5 text-warning"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />{w.message}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-6">
        <h2 className="font-semibold">Source & approval</h2>
        <div className="mt-4 grid gap-4">
          <Field label="Source" error={formState.errors.source?.message} hint="Required for approval, e.g. “FS Leather size chart, March 2026 (PDF from the factory)”.">
            <Input {...register("source")} disabled={archived} />
          </Field>
          <Field label="Notes for shoppers" error={formState.errors.notes?.message} hint="Shown under the size chart, e.g. fit advice from the manufacturer.">
            <Textarea rows={2} {...register("notes")} disabled={archived} />
          </Field>
          <Controller control={control} name="isSampleData" render={({ field }) => <CheckboxField id="sc-sample" checked={Boolean(field.value)} onCheckedChange={(v) => field.onChange(v === true)} label="Sample chart" description="Labelled on the storefront as indicative until real values are confirmed." disabled={archived} />} />
          {status === "APPROVED" && <FormMessage tone="info">This chart is approved. Saving a change to its sizes, systems or source returns it to draft until it is approved again.</FormMessage>}
        </div>
      </section>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap justify-end gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-[var(--radius-lg)] sm:border">
        {chartId && !inUse && (
          <ConfirmDialog trigger={<Button type="button" variant="ghost" loading={busy === "delete"}><Trash2 className="size-4" /> Delete</Button>} title="Delete this size chart?" description="It is not used by any product. Orders keep their own copy of the sizes they were sold with." confirmLabel="Delete chart" onConfirm={() => act("delete")} />
        )}
        {chartId && !archived && !inUse && <Button type="button" variant="ghost" onClick={() => act("archive")} loading={busy === "archive"}>Archive</Button>}
        {chartId && archived && <Button type="button" variant="secondary" onClick={() => act("restore")} loading={busy === "restore"}>Restore as draft</Button>}
        {chartId && canApprove && status === "DRAFT" && (
          <Button type="button" variant="secondary" onClick={() => act("approve")} loading={busy === "approve"} disabled={formState.isDirty} title={formState.isDirty ? "Save your changes first" : undefined}>
            <BadgeCheck className="size-4" /> Approve chart
          </Button>
        )}
        {!archived && (
          <Button type="submit" loading={formState.isSubmitting} disabled={live.errors.length > 0}>
            {chartId ? "Save chart" : "Create chart"}
          </Button>
        )}
      </div>
    </form>
  );
}
