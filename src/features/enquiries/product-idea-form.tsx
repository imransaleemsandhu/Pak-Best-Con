"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, FileText, ImageIcon, Paperclip, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/choice";
import { Field, FormMessage } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Select, type SelectOption } from "@/components/ui/select";
import { Turnstile, TURNSTILE_PENDING, useTurnstileGate } from "@/components/ui/turnstile";
import { IDEA_FILES, IDEA_KINDS } from "@/config/product-idea";
import { productIdeaSchema, type ProductIdeaData, type ProductIdeaInput } from "@/lib/validation/product-idea";
import { submitProductIdeaAction } from "./actions";

const ACCEPTED = /\.(jpe?g|png|webp|pdf)$/i;

function formatBytes(n: number): string {
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

/**
 * "Submit your product idea / sample": idea, drawing or sample details plus up to three confidential files, sent as
 * one FormData request. The server re-checks every file; the browser checks only give quick feedback.
 */
export function ProductIdeaForm({ countries }: { countries: SelectOption[] }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const filesId = useId();
  const form = useForm<ProductIdeaInput, unknown, ProductIdeaData>({
    resolver: zodResolver(productIdeaSchema),
    defaultValues: { kind: undefined, title: "", description: "", country: "", quantity: "", targetPrice: "", ndaRequested: false, physicalSample: false, name: "", company: "", email: "", phone: "", website: "" },
  });
  const { register, handleSubmit, control, formState } = form;
  const err = (k: keyof ProductIdeaInput) => formState.errors[k]?.message as string | undefined;
  const gate = useTurnstileGate();

  function addFiles(list: FileList | null) {
    setFileError(null);
    const picked = [...(list ?? [])];
    const bad = picked.find((f) => !ACCEPTED.test(f.name));
    if (bad) return void setFileError(`"${bad.name}" is not a ${IDEA_FILES.label} file.`);
    const next = [...files, ...picked];
    if (next.length > IDEA_FILES.maxFiles) return void setFileError(`Attach up to ${IDEA_FILES.maxFiles} files.`);
    if (next.reduce((n, f) => n + f.size, 0) > IDEA_FILES.maxTotalBytes) return void setFileError("Attachments must be 4 MB or smaller in total. Larger files can follow by e-mail.");
    setFiles(next);
  }

  const onSubmit = handleSubmit(async () => {
    setServerError(null);
    const token = await gate.take();
    if (token === false) return void setServerError(TURNSTILE_PENDING);
    const values = form.getValues();
    const fd = new FormData();
    fd.append("data", JSON.stringify(values));
    if (token) fd.append("token", token);
    for (const f of files) fd.append("files", f);
    const res = await submitProductIdeaAction(fd).catch(() => null);
    gate.reset();
    if (!res) return void setServerError("The request could not be sent. Please check your connection and try again.");
    if (!res.ok) {
      setServerError(res.error);
      for (const [k, v] of Object.entries(res.fieldErrors ?? {})) form.setError(k as keyof ProductIdeaInput, { message: v[0] });
      return;
    }
    setSuccess(res.message ?? "Thank you — your product idea has been received.");
    setFiles([]);
    form.reset({ ...values, kind: undefined, title: "", description: "", quantity: "", targetPrice: "", ndaRequested: false, physicalSample: false });
  });

  if (success) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center" role="status">
        <CheckCircle2 className="size-10 text-success" aria-hidden />
        <p className="max-w-md font-semibold text-ink">{success}</p>
        <Button variant="secondary" size="sm" onClick={() => setSuccess(null)}>
          Submit another idea
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 sm:grid-cols-2" aria-label="Submit your product idea or sample">
      {serverError && (
        <div className="sm:col-span-2">
          <FormMessage>{serverError}</FormMessage>
        </div>
      )}
      <fieldset className="contents">
        <legend className="eyebrow sm:col-span-2">Your product</legend>
        <Field id="idea-kind" label="What are you sending?" required error={err("kind")}>
          <Controller
            control={control}
            name="kind"
            render={({ field }) => <Select id="idea-kind" value={field.value ?? ""} onValueChange={field.onChange} name={field.name} placeholder="Choose one" options={[...IDEA_KINDS]} aria-invalid={Boolean(err("kind")) || undefined} />}
          />
        </Field>
        <Field id="idea-country" label="Your country" required error={err("country")}>
          <Controller
            control={control}
            name="country"
            render={({ field }) => <Select id="idea-country" value={field.value} onValueChange={field.onChange} name={field.name} placeholder="Choose a country" options={countries} aria-invalid={Boolean(err("country")) || undefined} />}
          />
        </Field>
        <Field label="Product name" required error={err("title")} className="sm:col-span-2" hint="A working name is enough, e.g. “Folding aluminium step stool”.">
          <Input {...register("title")} />
        </Field>
        <Field label="Describe your idea" required error={err("description")} className="sm:col-span-2" hint="What it does, materials, sizes, finish, standards it must meet, and what makes it different.">
          <Textarea rows={6} {...register("description")} />
        </Field>
        <Field label="Expected quantity" error={err("quantity")} hint="e.g. 1,000 pieces for a first order">
          <Input {...register("quantity")} />
        </Field>
        <Field label="Target price" error={err("targetPrice")} hint="Any currency, e.g. €8 per unit">
          <Input {...register("targetPrice")} />
        </Field>

        <div className="flex flex-col gap-2 sm:col-span-2" role="group" aria-labelledby={`${filesId}-label`}>
          <p id={`${filesId}-label`} className="text-sm font-medium text-ink">
            Photos or drawings
          </p>
          <input
            ref={fileInput}
            id={filesId}
            type="file"
            multiple
            accept={IDEA_FILES.accept}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <div className="flex flex-col gap-3 border border-dashed border-line-strong bg-tile p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink-soft" id={`${filesId}-hint`}>
              Up to {IDEA_FILES.maxFiles} files, {IDEA_FILES.label}, 4 MB in total. Kept confidential.
            </p>
            <Button type="button" variant="secondary" size="sm" className="shrink-0" onClick={() => fileInput.current?.click()} disabled={files.length >= IDEA_FILES.maxFiles} aria-describedby={`${filesId}-label ${filesId}-hint`}>
              <Paperclip aria-hidden /> Attach files
            </Button>
          </div>
          {fileError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {fileError}
            </p>
          )}
          {files.length > 0 && (
            <ul className="divide-y divide-line border border-line" aria-label="Attached files">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center gap-3 py-1 pl-3 pr-1 text-sm">
                  {/\.pdf$/i.test(f.name) ? <FileText className="size-4 shrink-0 text-muted" aria-hidden /> : <ImageIcon className="size-4 shrink-0 text-muted" aria-hidden />}
                  <span className="min-w-0 flex-1 truncate">{f.name}</span>
                  <span className="shrink-0 text-xs text-muted tabular">{formatBytes(f.size)}</span>
                  <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}>
                    <X />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid gap-4 sm:col-span-2">
          <Controller
            control={control}
            name="physicalSample"
            render={({ field }) => (
              <CheckboxField id="idea-sample" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} label="I have a physical sample to send" description="We reply with where and how to send it." />
            )}
          />
          <Controller
            control={control}
            name="ndaRequested"
            render={({ field }) => (
              <CheckboxField id="idea-nda" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} label="Please sign a non-disclosure agreement (NDA) with me first" description="We send the NDA by e-mail before discussing the full details." />
            )}
          />
        </div>
      </fieldset>

      <fieldset className="contents">
        <legend className="eyebrow mt-3 sm:col-span-2">Your details</legend>
        <Field label="Your name" required error={err("name")}>
          <Input autoComplete="name" {...register("name")} />
        </Field>
        <Field label="Company" error={err("company")}>
          <Input autoComplete="organization" {...register("company")} />
        </Field>
        <Field label="E-mail" error={err("email")} hint="E-mail or phone is required; e-mail for an NDA.">
          <Input type="email" autoComplete="email" inputMode="email" {...register("email")} />
        </Field>
        <Field label="Phone / WhatsApp" error={err("phone")} hint="With country code">
          <Input type="tel" autoComplete="tel" inputMode="tel" placeholder="+49 30 1234567" {...register("phone")} />
        </Field>
      </fieldset>

      {/* Honeypot — hidden from people and assistive tech */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" {...register("website")} />
        </label>
      </div>
      <Turnstile action="enquiry" {...gate.widget} className="sm:col-span-2" />
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">Your design and details are used only to assess and reply to this idea.</p>
        <Button type="submit" loading={formState.isSubmitting}>
          Submit my idea
        </Button>
      </div>
    </form>
  );
}
