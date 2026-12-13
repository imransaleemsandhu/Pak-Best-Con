"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Turnstile, TURNSTILE_PENDING, useTurnstileGate } from "@/components/ui/turnstile";
import { enquirySchema, type EnquiryData, type EnquiryInput } from "@/lib/validation/commerce";
import { submitEnquiryAction } from "./actions";

interface EnquiryFormProps {
  type: EnquiryInput["type"];
  productId?: string;
  divisionId?: string;
  defaultSubject?: string;
  defaultMessage?: string;
  showQuantity?: boolean;
  showCompany?: boolean;
  submitLabel?: string;
  onDone?: () => void;
}

export function EnquiryForm({ type, productId, divisionId, defaultSubject, defaultMessage, showQuantity, showCompany = true, submitLabel = "Send enquiry", onDone }: EnquiryFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const form = useForm<EnquiryInput, unknown, EnquiryData>({
    resolver: zodResolver(enquirySchema),
    defaultValues: { type, productId, divisionId, subject: defaultSubject ?? "", message: defaultMessage ?? "", name: "", email: "", phone: "", company: "", website: "" },
  });
  const { register, handleSubmit, formState } = form;
  const err = (k: keyof EnquiryInput) => formState.errors[k]?.message as string | undefined;

  const gate = useTurnstileGate();

  const onSubmit = handleSubmit(async () => {
    setServerError(null);
    const token = await gate.take();
    if (token === false) return void setServerError(TURNSTILE_PENDING);
    const values = form.getValues();
    const res = await submitEnquiryAction(values, token);
    gate.reset();
    if (!res.ok) {
      setServerError(res.error);
      for (const [k, v] of Object.entries(res.fieldErrors ?? {})) form.setError(k as keyof EnquiryInput, { message: v[0] });
      return;
    }
    setSuccess(res.message ?? "Thank you — your enquiry has been sent.");
    form.reset({ ...values, message: "", subject: defaultSubject ?? "" });
    onDone?.();
  });

  if (success) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center" role="status">
        <CheckCircle2 className="size-10 text-success" aria-hidden />
        <p className="font-semibold text-ink">{success}</p>
        <Button variant="secondary" size="sm" onClick={() => setSuccess(null)}>
          Send another enquiry
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      {serverError && (
        <div className="sm:col-span-2">
          <FormMessage>{serverError}</FormMessage>
        </div>
      )}
      <Field label="Your name" required error={err("name")}>
        <Input autoComplete="name" {...register("name")} />
      </Field>
      {showCompany ? (
        <Field label="Company" error={err("company")}>
          <Input autoComplete="organization" {...register("company")} />
        </Field>
      ) : (
        <div className="hidden sm:block" />
      )}
      <Field label="E-mail" error={err("email")} hint="E-mail or phone is required.">
        <Input type="email" autoComplete="email" inputMode="email" {...register("email")} />
      </Field>
      <Field label="Phone / WhatsApp" error={err("phone")}>
        <Input type="tel" autoComplete="tel" inputMode="tel" placeholder="0300 1234567" {...register("phone")} />
      </Field>
      {showQuantity && (
        <Field label="Quantity required" error={err("quantity")}>
          <Input type="number" inputMode="numeric" min={1} {...register("quantity", { setValueAs: (v) => (v === "" || v === null ? undefined : Number(v)) })} />
        </Field>
      )}
      <Field label="Subject" error={err("subject")} className={showQuantity ? "" : "sm:col-span-2"}>
        <Input {...register("subject")} />
      </Field>
      <Field label="Message" required error={err("message")} className="sm:col-span-2">
        <Textarea rows={5} {...register("message")} />
      </Field>
      {/* Honeypot — hidden from people and assistive tech */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" {...register("website")} />
        </label>
      </div>
      <Turnstile action="enquiry" {...gate.widget} className="sm:col-span-2" />
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">We use your details only to reply to this enquiry.</p>
        <Button type="submit" loading={formState.isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
