"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Select, type SelectOption } from "@/components/ui/select";
import { Turnstile, TURNSTILE_PENDING, useTurnstileGate } from "@/components/ui/turnstile";
import { REQUIREMENT_TYPES, type ServiceOfferId } from "@/config/services";
import { sourcingRequestSchema, type SourcingRequestData, type SourcingRequestInput } from "@/lib/validation/sourcing";
import { submitSourcingRequestAction } from "./actions";

const NO_SERVICE = "none";

/**
 * "Tell us what you need": a structured global product / business requirement. Stored as a SOURCING enquiry; the
 * team replies by e-mail or phone. Country names come from the server so server and browser render the same labels.
 */
export function SourcingRequestForm({ countries, services, defaultService }: { countries: SelectOption[]; services: SelectOption[]; defaultService?: ServiceOfferId }) {
  const serviceOptions: SelectOption[] = [{ value: NO_SERVICE, label: "Not sure yet — advise me" }, ...services];
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const form = useForm<SourcingRequestInput, unknown, SourcingRequestData>({
    resolver: zodResolver(sourcingRequestSchema),
    defaultValues: { need: undefined, description: "", destinationCountry: "", quantity: "", budget: "", service: defaultService ?? "", name: "", company: "", email: "", phone: "", website: "" },
  });
  const { register, handleSubmit, control, formState } = form;
  const err = (k: keyof SourcingRequestInput) => formState.errors[k]?.message as string | undefined;
  const gate = useTurnstileGate();

  const onSubmit = handleSubmit(async () => {
    setServerError(null);
    const token = await gate.take();
    if (token === false) return void setServerError(TURNSTILE_PENDING);
    const values = form.getValues();
    const res = await submitSourcingRequestAction(values, token);
    gate.reset();
    if (!res.ok) {
      setServerError(res.error);
      for (const [k, v] of Object.entries(res.fieldErrors ?? {})) form.setError(k as keyof SourcingRequestInput, { message: v[0] });
      return;
    }
    setSuccess(res.message ?? "Thank you — your requirement has been received.");
    form.reset({ ...values, description: "", quantity: "", budget: "" });
  });

  if (success) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center" role="status">
        <CheckCircle2 className="size-10 text-success" aria-hidden />
        <p className="max-w-md font-semibold text-ink">{success}</p>
        <Button variant="secondary" size="sm" onClick={() => setSuccess(null)}>
          Send another requirement
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 sm:grid-cols-2" aria-label="Tell us what you need">
      {serverError && (
        <div className="sm:col-span-2">
          <FormMessage>{serverError}</FormMessage>
        </div>
      )}
      <fieldset className="contents">
        <legend className="eyebrow sm:col-span-2">Your requirement</legend>
        <Field id="src-need" label="What do you need?" required error={err("need")}>
          <Controller
            control={control}
            name="need"
            render={({ field }) => <Select id="src-need" value={field.value ?? ""} onValueChange={field.onChange} name={field.name} placeholder="Choose one" options={REQUIREMENT_TYPES} aria-invalid={Boolean(err("need")) || undefined} />}
          />
        </Field>
        <Field id="src-country" label="Destination country" required error={err("destinationCountry")}>
          <Controller
            control={control}
            name="destinationCountry"
            render={({ field }) => <Select id="src-country" value={field.value} onValueChange={field.onChange} name={field.name} placeholder="Choose a country" options={countries} aria-invalid={Boolean(err("destinationCountry")) || undefined} />}
          />
        </Field>
        <Field label="Describe the product or requirement" required error={err("description")} className="sm:col-span-2" hint="Specifications, grade, size, material, standards or the problem you want solved.">
          <Textarea rows={5} {...register("description")} />
        </Field>
        <Field label="Required quantity" error={err("quantity")} hint="e.g. 500 pairs, 2 containers or 1,000 kg">
          <Input {...register("quantity")} />
        </Field>
        <Field label="Target budget or price" error={err("budget")} hint="Any currency, e.g. US$12 per unit">
          <Input {...register("budget")} />
        </Field>
        <Field id="src-service" label="Service you are interested in" error={err("service")} className="sm:col-span-2">
          <Controller
            control={control}
            name="service"
            render={({ field }) => <Select id="src-service" value={field.value || NO_SERVICE} onValueChange={(v) => field.onChange(v === NO_SERVICE ? "" : v)} name={field.name} options={serviceOptions} />}
          />
        </Field>
      </fieldset>

      <fieldset className="contents">
        <legend className="eyebrow mt-3 sm:col-span-2">Your details</legend>
        <Field label="Your name" required error={err("name")}>
          <Input autoComplete="name" {...register("name")} />
        </Field>
        <Field label="Company" error={err("company")}>
          <Input autoComplete="organization" {...register("company")} />
        </Field>
        <Field label="E-mail" error={err("email")} hint="E-mail or phone is required.">
          <Input type="email" autoComplete="email" inputMode="email" {...register("email")} />
        </Field>
        <Field label="Phone / WhatsApp" error={err("phone")} hint="With country code">
          <Input type="tel" autoComplete="tel" inputMode="tel" placeholder="+41 44 123 45 67" {...register("phone")} />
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
        <p className="text-xs text-muted">We use your details only to reply to this requirement.</p>
        <Button type="submit" loading={formState.isSubmitting}>
          Send my requirement
        </Button>
      </div>
    </form>
  );
}
