"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { BadgeCheck, CircleSlash, ExternalLink, Info, Plus, Search, ShieldCheck, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, FormMessage } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/misc";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { countryOptions } from "@/lib/customs/countries";
import { CUSTOMS_STATUS, type ClassificationStatus } from "@/lib/customs/status";
import { CURRENT_HS_EDITION, formatCode, normalizeCode } from "@/lib/customs/hs";
import { customsInputSchema } from "@/lib/validation/customs";
import { formatDate } from "@/lib/utils";
import type { ClassificationSuggestion, OfficialCheck } from "@/services/admin/customs";
import { approveCustomsAction, checkOfficialTariffAction, findClassificationCandidatesAction, markCustomsNotApplicableAction, saveCustomsAction } from "./sizing-customs-actions";

type In = z.input<typeof customsInputSchema>;
type Out = z.output<typeof customsInputSchema>;
type Status = ClassificationStatus;

export interface CustomsPanelData {
  status: Status;
  hsEdition: string;
  verifiedAt: string | null;
  verifiedBy: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
  tariffStatus: Record<string, Status>;
  values: In;
}

const NONE = "none";

export function CustomsPanel({ productId, productName, data, canWrite, canApprove }: { productId: string; productName: string; data: CustomsPanelData; canWrite: boolean; canApprove: boolean }) {
  const router = useRouter();
  const countries = useMemo(() => countryOptions(), []);
  const form = useForm<In, unknown, Out>({ resolver: zodResolver(customsInputSchema), defaultValues: data.values, mode: "onTouched" });
  const { register, control, handleSubmit, formState, setValue, getValues, setError } = form;
  const e = formState.errors;
  const tariffs = useFieldArray({ control, name: "tariffCodes" });
  const hsCode = useWatch({ control, name: "hsCode" }) ?? "";
  const tariffValues = useWatch({ control, name: "tariffCodes" }) ?? [];
  const [check, setCheck] = useState<OfficialCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [query, setQuery] = useState(productName);
  const [searching, setSearching] = useState(false);
  const [found, setFound] = useState<{ suggestions: ClassificationSuggestion[]; officialReachable: boolean } | null>(null);
  const [busy, setBusy] = useState<"approve" | "na" | null>(null);
  const status = CUSTOMS_STATUS[data.status];

  const save = handleSubmit(async (values) => {
    const res = await saveCustomsAction(productId, values);
    if (!res.ok) {
      for (const [k, v] of Object.entries(res.fieldErrors ?? {})) setError(k as keyof In, { message: v[0] });
      toast.error(res.error);
      return;
    }
    toast.success(res.data.status === "PENDING_REVIEW" ? "Saved — awaiting review by an administrator." : "Customs information saved.");
    form.reset(getValues());
    router.refresh();
  });

  const runCheck = async () => {
    setChecking(true);
    const gb = tariffValues.find((t) => t.countryCode === "GB" && normalizeCode(t.code ?? "").length === 10);
    const res = await checkOfficialTariffAction({ hsCode, gbCode: gb?.code ?? null });
    setChecking(false);
    if (!res.ok) return void toast.error(res.error);
    setCheck(res.data);
  };

  const search = async () => {
    setSearching(true);
    const res = await findClassificationCandidatesAction(productId, { query });
    setSearching(false);
    if (!res.ok) return void toast.error(res.error);
    setFound(res.data);
  };

  const applySuggestion = (s: ClassificationSuggestion) => {
    setValue("hsCode", s.hsCode, { shouldDirty: true, shouldValidate: true });
    setValue("classificationTitle", s.title.slice(0, 400), { shouldDirty: true });
    setValue("source", (s.origin === "uk_tariff" ? `Suggestion from ${s.detail} — to be confirmed` : `${s.detail} — to be confirmed`).slice(0, 300), { shouldDirty: true });
    if (s.ukCode && !(getValues("tariffCodes") ?? []).some((t) => t.countryCode === "GB")) tariffs.append({ countryCode: "GB", code: s.ukCode, description: null, source: "UK Trade Tariff suggestion — to be confirmed" });
    toast.info("Filled in as an unverified suggestion. Check it, save, and have it reviewed.");
  };

  const decide = async (kind: "approve" | "na") => {
    setBusy(kind);
    const res = kind === "approve" ? await approveCustomsAction(productId) : await markCustomsNotApplicableAction(productId);
    setBusy(null);
    if (!res.ok) return void toast.error(res.error);
    toast.success(res.message ?? "Saved.");
    router.refresh();
  };

  const disabled = !canWrite;
  return (
    <div className="space-y-6">
      <section className="rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">International trade & customs information</h2>
            <p className="mt-0.5 text-sm text-muted">Needed for commercial invoices and customs declarations when this product is shipped abroad.</p>
          </div>
          <div className="text-right text-sm">
            <Badge tone={status.tone}>{status.label}</Badge>
            {data.verifiedAt && (
              <p className="mt-1 text-xs text-muted">
                {data.status === "NOT_APPLICABLE" ? "Decided" : "Verified"} by {data.verifiedBy ?? "a former user"} · {formatDate(new Date(data.verifiedAt), true)}
              </p>
            )}
            {data.updatedAt && <p className="text-xs text-muted">Last edited by {data.updatedBy ?? "—"} · {formatDate(new Date(data.updatedAt), true)}</p>}
          </div>
        </div>
        <div className="mt-4">
          <FormMessage tone="info">
            Codes here are a business record, not legal advice. Never guess a code: confirm it with an official tariff, a customs broker or a binding ruling, and record the source. An administrator must verify the classification before the product is shipped internationally.
          </FormMessage>
        </div>
      </section>

      <form onSubmit={save} noValidate className="space-y-6" aria-label="Customs classification">
        <section className="rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-6">
          <h3 className="font-semibold">Classification</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field label="HS code (6 digits)" error={e.hsCode?.message} hint={`International Harmonized System, ${CURRENT_HS_EDITION === data.hsEdition ? data.hsEdition : `${data.hsEdition} (current: ${CURRENT_HS_EDITION})`}. National 8–10 digit codes go under tariff codes.`}>
              <Input {...register("hsCode")} inputMode="numeric" placeholder="e.g. 6403.99" disabled={disabled} className="font-mono" />
            </Field>
            <div className="flex flex-col justify-end gap-1.5 md:pb-6">
              <Button type="button" variant="secondary" onClick={runCheck} loading={checking} disabled={!/^\d{6}$/.test(normalizeCode(hsCode ?? ""))}>
                <ShieldCheck className="size-4" /> Check against official tariff
              </Button>
            </div>
          </div>
          {check && <OfficialCheckResult check={check} hsCode={normalizeCode(hsCode ?? "")} onUseTitle={(t) => setValue("classificationTitle", t.slice(0, 400), { shouldDirty: true })} disabled={disabled} />}
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field label="Product classification" error={e.classificationTitle?.message} hint="Official wording of the subheading.">
              <Input {...register("classificationTitle")} disabled={disabled} />
            </Field>
            <Field label="Product type / category" error={e.productType?.message} hint="e.g. Men's leather loafers">
              <Input {...register("productType")} disabled={disabled} />
            </Field>
            <Field label="Description for customs" error={e.customsDescription?.message} hint="Plain, specific description as it should appear on the invoice." className="md:col-span-2">
              <Textarea rows={2} {...register("customsDescription")} disabled={disabled} />
            </Field>
            <Field label="Material composition" error={e.materialComposition?.message} hint="e.g. Upper 100% bovine leather; outer sole rubber" className="md:col-span-2">
              <Input {...register("materialComposition")} disabled={disabled} />
            </Field>
            <Field label="Country of origin" id="c-origin" error={e.originCountry?.message}>
              <Controller control={control} name="originCountry" render={({ field }) => <Select id="c-origin" value={field.value ?? NONE} onValueChange={field.onChange} disabled={disabled} options={[{ value: NONE, label: "Not set" }, ...countries]} />} />
            </Field>
            <Field label="Country of manufacture" id="c-manufacture" hint="Only if different from the origin." error={e.manufactureCountry?.message}>
              <Controller control={control} name="manufactureCountry" render={({ field }) => <Select id="c-manufacture" value={field.value ?? NONE} onValueChange={field.onChange} disabled={disabled} options={[{ value: NONE, label: "Same as origin" }, ...countries]} />} />
            </Field>
            <Field label="Classification source" error={e.source?.message} hint="Where the code was confirmed, e.g. “Pakistan Customs Tariff 2025-26, checked 14 Dec 2026” or a broker/ruling reference." className="md:col-span-2">
              <Input {...register("source")} disabled={disabled} />
            </Field>
            <Field label="Customs notes" error={e.notes?.message} className="md:col-span-2">
              <Textarea rows={2} {...register("notes")} disabled={disabled} />
            </Field>
          </div>
        </section>

        <section className="rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-6">
          <h3 className="font-semibold">Destination tariff codes</h3>
          <p className="mt-0.5 text-sm text-muted">National codes differ per country — never copy one country&apos;s code to another. Each must start with the HS code.</p>
          <ul className="mt-4 space-y-3">
            {tariffs.fields.map((t, i) => {
              const country = tariffValues[i]?.countryCode;
              const st = country ? data.tariffStatus[country] : undefined;
              return (
                <li key={t.id} className="grid gap-2 rounded-[var(--radius-md)] border border-line bg-mist/50 p-3 md:grid-cols-[minmax(0,14rem)_minmax(0,11rem)_minmax(0,1fr)_auto] md:items-start">
                  <Field label="Country" id={`tc-${i}-country`} error={e.tariffCodes?.[i]?.countryCode?.message}>
                    <Controller control={control} name={`tariffCodes.${i}.countryCode`} render={({ field }) => <Select id={`tc-${i}-country`} value={field.value || undefined} onValueChange={field.onChange} disabled={disabled} placeholder="Choose country" options={countries} />} />
                  </Field>
                  <Field label="Tariff code" error={e.tariffCodes?.[i]?.code?.message}>
                    <Input {...register(`tariffCodes.${i}.code`)} inputMode="numeric" className="font-mono" disabled={disabled} />
                  </Field>
                  <Field label="Description / source" error={e.tariffCodes?.[i]?.source?.message}>
                    <Input {...register(`tariffCodes.${i}.source`)} placeholder="e.g. US HTSUS 2026 Rev. 3" disabled={disabled} />
                  </Field>
                  <div className="flex items-center gap-2 md:pt-7">
                    {st && <Badge tone={CUSTOMS_STATUS[st].tone}>{CUSTOMS_STATUS[st].label}</Badge>}
                    {!disabled && (
                      <Button type="button" variant="ghost" size="icon" aria-label={`Remove tariff code ${i + 1}`} onClick={() => tariffs.remove(i)}>
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {tariffs.fields.length === 0 && <p className="mt-3 text-sm text-muted">No destination tariff codes yet.</p>}
          {!disabled && (
            <Button type="button" variant="secondary" className="mt-3" onClick={() => tariffs.append({ countryCode: "", code: hsCode ?? "", description: null, source: null })}>
              <Plus className="size-4" /> Add tariff code
            </Button>
          )}
        </section>

        {canWrite && (
          <section className="rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-6" aria-labelledby="assist-h">
            <h3 id="assist-h" className="font-semibold">Classification assistance (optional)</h3>
            <p className="mt-0.5 text-sm text-muted">Describe the product — name, material and intended use. Candidates come from classifications already verified in this catalogue and from the official UK Trade Tariff search. They are unverified suggestions, not customs advice; nothing is applied automatically.</p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Input aria-label="Product description for classification search" value={query} onChange={(ev) => setQuery(ev.target.value)} onKeyDown={(ev) => { if (ev.key === "Enter") { ev.preventDefault(); void search(); } }} placeholder="e.g. men's loafers, leather upper, rubber sole" />
              <Button type="button" variant="secondary" onClick={search} loading={searching} disabled={query.trim().length < 3}>
                <Search className="size-4" /> Find candidates
              </Button>
            </div>
            {found && (
              <div className="mt-4 space-y-2" aria-live="polite">
                {!found.officialReachable && <FormMessage tone="error">The official UK Trade Tariff could not be reached — only this catalogue was searched.</FormMessage>}
                {found.suggestions.length === 0 ? (
                  <p className="text-sm text-muted">No candidates found. Try different words (material and use help most).</p>
                ) : (
                  <ul className="divide-y divide-line rounded-[var(--radius-md)] border border-line">
                    {found.suggestions.map((s, i) => (
                      <li key={`${s.origin}-${s.ukCode ?? s.hsCode}-${i}`} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 text-sm">
                          <p>
                            <span className="font-mono font-semibold">{formatCode(s.hsCode)}</span> <Badge tone="warning">Unverified</Badge>
                          </p>
                          <p className="mt-0.5 text-ink-soft">{s.title}</p>
                          <p className="text-xs text-muted">{s.detail}</p>
                        </div>
                        <Button type="button" size="sm" variant="secondary" onClick={() => applySuggestion(s)}>
                          Use as starting point
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>
        )}

        <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap justify-end gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-[var(--radius-lg)] sm:border">
          {canApprove && (
            <>
              <ConfirmDialog
                trigger={
                  <Button type="button" variant="ghost" loading={busy === "na"}>
                    <CircleSlash className="size-4" /> Not applicable
                  </Button>
                }
                title="Mark as not needing a classification?"
                description="Use this only for items that are never shipped internationally as goods (e.g. services). The decision is recorded with your name."
                confirmLabel="Mark not applicable"
                tone="primary"
                onConfirm={() => decide("na")}
              />
              <Button type="button" variant="secondary" onClick={() => decide("approve")} loading={busy === "approve"} disabled={formState.isDirty || data.status === "VERIFIED" || data.status === "UNCLASSIFIED"} title={formState.isDirty ? "Save your changes first" : undefined}>
                <BadgeCheck className="size-4" /> Verify classification
              </Button>
            </>
          )}
          {canWrite ? (
            <Button type="submit" loading={formState.isSubmitting} disabled={!formState.isDirty}>Save customs information</Button>
          ) : (
            <p className="text-sm text-muted">You can view but not edit customs information.</p>
          )}
        </div>
      </form>
    </div>
  );
}

function OfficialCheckResult({ check, hsCode, onUseTitle, disabled }: { check: OfficialCheck; hsCode: string; onUseTitle: (t: string) => void; disabled: boolean }) {
  const title = [check.hs.headingDescription, check.hs.subheadingDescription && check.hs.subheadingDescription !== check.hs.headingDescription ? check.hs.subheadingDescription : null].filter(Boolean).join(" › ");
  return (
    <div className="mt-4 rounded-[var(--radius-md)] border border-line bg-mist/60 p-4 text-sm" role="status">
      {check.hs.status === "valid" && (
        <>
          <p className="flex items-center gap-2 font-semibold text-success">
            <BadgeCheck className="size-4" aria-hidden /> {formatCode(hsCode)} exists in the official nomenclature.
          </p>
          <p className="mt-1 text-ink-soft">{title || "No description returned."}</p>
          {!disabled && title && (
            <Button type="button" size="sm" variant="ghost" className="mt-2" onClick={() => onUseTitle(title)}>
              Use this official description
            </Button>
          )}
        </>
      )}
      {check.hs.status === "not_found" && <p className="font-semibold text-danger">{formatCode(hsCode)} was not found in the official nomenclature — check the code.</p>}
      {check.hs.status === "unreachable" && <p className="font-semibold text-warning">The official tariff could not be reached. The code was not checked.</p>}
      {check.gb && (
        <p className="mt-2 text-ink-soft">
          UK commodity code: {check.gb.status === "valid" ? `valid declarable code${check.gb.description ? ` (“${check.gb.description}”)` : ""}` : check.gb.status === "not_found" ? "not a declarable UK commodity code" : "could not be checked"}.
        </p>
      )}
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
        <Info className="size-3.5" aria-hidden /> Checked {formatDate(new Date(check.checkedAt), true)} against {check.source}. Existence of a code does not confirm it is the right one for this product.{" "}
        <a href={`https://www.trade-tariff.service.gov.uk/headings/${hsCode.slice(0, 4)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
          Open heading <ExternalLink className="size-3" aria-hidden />
        </a>
      </p>
    </div>
  );
}
