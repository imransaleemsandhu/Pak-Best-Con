"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Lock } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { CheckboxField, RadioCard, RadioGroup } from "@/components/ui/choice";
import { Field, FormMessage } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useCart } from "@/features/cart/cart-context";
import { formatPrice } from "@/lib/money";
import { checkoutSchema, type CheckoutInput } from "@/lib/validation/commerce";
import { PROVINCES } from "@/lib/validation/common";
import { placeOrderAction } from "./actions";

type CheckoutData = z.output<typeof checkoutSchema>;

export interface CheckoutOptions {
  codEnabled: boolean;
  bankTransferEnabled: boolean;
  quoteEnabled: boolean;
  bankTransferInstructions: string;
  deliveryFeeMinor: number;
  freeDeliveryThresholdMinor: number | null;
  deliveryFeeIsSample: boolean;
}

interface Prefill {
  name?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  line1?: string;
  line2?: string;
  city?: string;
  province?: string;
  postalCode?: string;
}

export function CheckoutForm({ options, prefill, signedIn }: { options: CheckoutOptions; prefill: Prefill; signedIn: boolean }) {
  const router = useRouter();
  const { cart } = useCart();
  const [serverError, setServerError] = useState<string | null>(null);
  // One key per checkout attempt: a double click or retry returns the same order instead of creating two.
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  const defaultPayment = cart.hasUnpricedItems ? "QUOTE" : options.codEnabled ? "COD" : options.bankTransferEnabled ? "BANK_TRANSFER" : "QUOTE";
  const form = useForm<CheckoutInput, unknown, CheckoutData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      idempotencyKey,
      customerName: prefill.name ?? "",
      email: prefill.email ?? "",
      phone: prefill.phone ?? "",
      whatsapp: prefill.whatsapp ?? "",
      address: {
        line1: prefill.line1 ?? "",
        line2: prefill.line2 ?? "",
        city: prefill.city ?? "",
        province: (PROVINCES as readonly string[]).includes(prefill.province ?? "") ? (prefill.province as (typeof PROVINCES)[number]) : undefined,
        postalCode: prefill.postalCode ?? "",
      },
      notes: "",
      deliveryMethod: "STANDARD",
      paymentMethod: defaultPayment,
      saveAddress: signedIn && !prefill.line1,
    },
  });
  const { register, control, handleSubmit, formState } = form;
  const e = formState.errors;
  const delivery = useWatch({ control, name: "deliveryMethod" });
  const payment = useWatch({ control, name: "paymentMethod" });

  // Display-only estimate; the server recalculates everything when the order is placed.
  const freeDelivery = options.freeDeliveryThresholdMinor !== null && cart.subtotalMinor >= options.freeDeliveryThresholdMinor;
  const deliveryFee = delivery === "FREIGHT_QUOTE" || freeDelivery ? 0 : options.deliveryFeeMinor;
  const total = cart.subtotalMinor + deliveryFee;

  // Client validation gives instant feedback; the server re-validates the raw input independently.
  const onSubmit = handleSubmit(async () => {
    setServerError(null);
    const res = await placeOrderAction(form.getValues());
    if (!res.ok) {
      setServerError(res.error);
      for (const [k, v] of Object.entries(res.fieldErrors ?? {})) form.setError(k as keyof CheckoutInput, { message: v[0] });
      return;
    }
    router.replace(res.data.redirectTo);
    router.refresh();
  });

  const blocked = cart.lines.some((l) => l.issue === "UNAVAILABLE" || l.issue === "INSUFFICIENT_STOCK");

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[1fr_24rem] lg:gap-12 xl:grid-cols-[1fr_27rem]">
      <div className="space-y-10">
        {serverError && <FormMessage>{serverError}</FormMessage>}

        <fieldset className="space-y-4">
          <legend className="mb-4 font-display text-xl font-semibold">1. Contact details</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" required error={e.customerName?.message} className="sm:col-span-2">
              <Input autoComplete="name" {...register("customerName")} />
            </Field>
            <Field label="E-mail" required error={e.email?.message} hint="We send your order confirmation here.">
              <Input type="email" inputMode="email" autoComplete="email" {...register("email")} />
            </Field>
            <Field label="Mobile number" required error={e.phone?.message}>
              <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="0300 1234567" {...register("phone")} />
            </Field>
            <Field label="WhatsApp number (if different)" error={e.whatsapp?.message} className="sm:col-span-2">
              <Input type="tel" inputMode="tel" placeholder="0300 1234567" {...register("whatsapp")} />
            </Field>
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-4 font-display text-xl font-semibold">2. Delivery address</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Street address" required error={e.address?.line1?.message} className="sm:col-span-2">
              <Input autoComplete="address-line1" placeholder="House / street / area" {...register("address.line1")} />
            </Field>
            <Field label="Apartment, building, landmark" error={e.address?.line2?.message} className="sm:col-span-2">
              <Input autoComplete="address-line2" {...register("address.line2")} />
            </Field>
            <Field label="City" required error={e.address?.city?.message}>
              <Input autoComplete="address-level2" {...register("address.city")} />
            </Field>
            <Field id="checkout-province" label="Province / territory" required error={e.address?.province?.message}>
              <Controller
                control={control}
                name="address.province"
                render={({ field }) => (
                  <Select id="checkout-province" value={field.value} onValueChange={field.onChange} name={field.name} placeholder="Choose province" options={PROVINCES.map((p) => ({ value: p, label: p }))} />
                )}
              />
            </Field>
            <Field label="Postal code" error={e.address?.postalCode?.message}>
              <Input inputMode="numeric" autoComplete="postal-code" maxLength={5} {...register("address.postalCode")} />
            </Field>
            <div className="hidden sm:block" />
            <Field label="Order notes" error={e.notes?.message} className="sm:col-span-2">
              <Textarea rows={3} placeholder="Delivery instructions, preferred contact time, bulk requirements…" {...register("notes")} />
            </Field>
          </div>
          {signedIn && (
            <Controller control={control} name="saveAddress" render={({ field }) => <CheckboxField id="saveAddress" label="Save this address to my account" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />} />
          )}
        </fieldset>

        <fieldset>
          <legend className="mb-4 font-display text-xl font-semibold">3. Delivery method</legend>
          <Controller
            control={control}
            name="deliveryMethod"
            render={({ field }) => (
              <RadioGroup value={field.value} onValueChange={field.onChange} className="grid gap-3" aria-label="Delivery method">
                <RadioCard
                  value="STANDARD"
                  title="Standard delivery"
                  description={options.deliveryFeeIsSample ? "Courier delivery within Pakistan. Fee shown is provisional and confirmed by our team." : "Courier delivery within Pakistan."}
                  aside={<span className="font-semibold tabular">{freeDelivery ? "Free" : formatPrice(options.deliveryFeeMinor)}</span>}
                />
                <RadioCard value="FREIGHT_QUOTE" title="Bulk / freight delivery" description="For large or trade orders. We quote the freight cost before dispatch." aside={<span className="text-sm text-muted">Quoted</span>} />
              </RadioGroup>
            )}
          />
        </fieldset>

        <fieldset>
          <legend className="mb-4 font-display text-xl font-semibold">4. Payment</legend>
          {cart.hasUnpricedItems && (
            <p className="mb-3 flex gap-2 rounded-[var(--radius-sm)] bg-brand-soft p-3 text-sm text-brand-strong">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> Your cart contains items priced on request, so this order is submitted as a quotation request.
            </p>
          )}
          <Controller
            control={control}
            name="paymentMethod"
            render={({ field }) => (
              <RadioGroup value={field.value} onValueChange={field.onChange} className="grid gap-3" aria-label="Payment method">
                {options.codEnabled && <RadioCard value="COD" title="Cash on delivery" description="Pay the courier in cash when your order arrives." disabled={cart.hasUnpricedItems} />}
                {options.bankTransferEnabled && <RadioCard value="BANK_TRANSFER" title="Bank transfer" description="We share bank details when we confirm your order. Dispatch follows receipt of payment." disabled={cart.hasUnpricedItems} />}
                {options.quoteEnabled && <RadioCard value="QUOTE" title="Request a quotation" description="No payment now — our team sends a final quotation for approval." />}
              </RadioGroup>
            )}
          />
          {e.paymentMethod && <p className="mt-2 text-sm text-danger">{e.paymentMethod.message}</p>}
          {payment === "BANK_TRANSFER" && options.bankTransferInstructions && <p className="mt-3 whitespace-pre-line rounded-[var(--radius-sm)] bg-mist p-3 text-sm text-ink-soft">{options.bankTransferInstructions}</p>}
          <p className="mt-3 text-xs text-muted">Online card payment is not offered yet. No payment is taken on this website.</p>
        </fieldset>
      </div>

      <aside className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
        <div className="rounded-[var(--radius-lg)] border border-line bg-white p-5 shadow-card sm:p-6">
          <h2 className="font-display text-lg font-semibold">Order summary</h2>
          <ul className="mt-4 max-h-80 divide-y divide-line overflow-y-auto pr-1">
            {cart.lines.map((l) => (
              <li key={l.id} className="flex gap-3 py-3">
                <span className="relative size-14 shrink-0 overflow-hidden rounded-[10px] border border-line bg-mist">
                  {l.imageUrl && <Image src={l.imageUrl} alt="" fill sizes="56px" className="object-contain p-1" />}
                  <span className="absolute -right-0 -top-0 flex size-5 items-center justify-center rounded-bl-md bg-ink text-[0.6875rem] font-bold text-white">{l.quantity}</span>
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="line-clamp-2 font-medium text-ink">{l.productName}</span>
                  {l.variantLabel !== "Standard" && <span className="block text-xs text-muted">{l.variantLabel}</span>}
                  {l.issue && l.issue !== "PRICE_ON_REQUEST" && <span className="block text-xs font-medium text-danger">Needs attention in cart</span>}
                </span>
                <span className="shrink-0 text-sm font-semibold tabular">{l.unitPriceMinor === null ? "Quote" : formatPrice(l.lineTotalMinor)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-medium tabular">{formatPrice(cart.subtotalMinor)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Delivery</dt>
              <dd className="font-medium tabular">{delivery === "FREIGHT_QUOTE" ? "Quoted" : deliveryFee === 0 ? "Free" : formatPrice(deliveryFee)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt className="font-semibold">Total</dt>
              <dd className="font-display text-xl font-bold tabular">{formatPrice(total)}</dd>
            </div>
            {(cart.hasUnpricedItems || delivery === "FREIGHT_QUOTE") && <p className="text-xs text-muted">Final amount confirmed by quotation.</p>}
          </dl>
          {blocked && (
            <p className="mt-4 text-sm text-danger">
              Some items need attention. <Link href="/cart" className="font-semibold underline">Review cart</Link>
            </p>
          )}
          <Button type="submit" size="lg" block className="mt-5" loading={formState.isSubmitting} disabled={blocked || cart.lines.length === 0}>
            <Lock /> {payment === "QUOTE" ? "Submit quotation request" : "Place order"}
          </Button>
          <p className="mt-3 text-center text-xs text-muted">
            Our team confirms every order before dispatch. By ordering you accept our{" "}
            <Link href="/terms" className="underline">
              terms of sale
            </Link>
            .
          </p>
        </div>
      </aside>
    </form>
  );
}
