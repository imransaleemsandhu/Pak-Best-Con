"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/choice";
import { ConfirmDialog, Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, FormMessage } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Badge, EmptyState } from "@/components/ui/misc";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { PasswordInput } from "@/features/auth/auth-forms";
import type { ActionResult } from "@/lib/errors";
import { adminChangePasswordSchema, changePasswordSchema, profileSchema, type ChangePasswordInput, type ProfileInput } from "@/lib/validation/auth";
import { addressSchema, PROVINCES, type AddressInput } from "@/lib/validation/common";
import { changePasswordAction, deleteAddressAction, saveAddressAction, setDefaultAddressAction, updateProfileAction } from "./actions";

export function ProfileForm({ defaults, email }: { defaults: ProfileInput; email: string }) {
  const router = useRouter();
  const form = useForm<ProfileInput>({ resolver: zodResolver(profileSchema), defaultValues: defaults });
  const { register, control, formState } = form;
  const onSubmit = form.handleSubmit(async () => {
    const res = await updateProfileAction(form.getValues());
    if (!res.ok) return void toast.error("Could not save profile", { description: res.error });
    toast.success(res.message ?? "Profile saved.");
    router.refresh();
  });
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" required error={formState.errors.name?.message}>
        <Input autoComplete="name" {...register("name")} />
      </Field>
      <Field label="E-mail" hint="Contact us to change your sign-in e-mail.">
        <Input value={email} readOnly disabled />
      </Field>
      <Field label="Mobile number" error={formState.errors.phone?.message}>
        <Input type="tel" inputMode="tel" placeholder="0300 1234567" {...register("phone")} />
      </Field>
      <Field label="WhatsApp number" error={formState.errors.whatsapp?.message}>
        <Input type="tel" inputMode="tel" placeholder="0300 1234567" {...register("whatsapp")} />
      </Field>
      <div className="sm:col-span-2">
        <Controller control={control} name="marketingOptIn" render={({ field }) => <CheckboxField id="optin" label="Send me product news and offers" description="You can opt out at any time." checked={Boolean(field.value)} onCheckedChange={(v) => field.onChange(v === true)} />} />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" loading={formState.isSubmitting} disabled={!formState.isDirty}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

const addressForm = addressSchema.extend({ label: z.string().trim().max(40).optional() });
type AddressFormInput = AddressInput & { label?: string };

export interface AddressView {
  id: string;
  label: string | null;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  province: string;
  postalCode: string | null;
  isDefault: boolean;
}

function AddressDialog({ open, onOpenChange, address }: { open: boolean; onOpenChange: (o: boolean) => void; address?: AddressView }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<AddressFormInput>({
    resolver: zodResolver(addressForm),
    values: {
      label: address?.label ?? "",
      fullName: address?.fullName ?? "",
      phone: address?.phone ?? "",
      line1: address?.line1 ?? "",
      line2: address?.line2 ?? "",
      city: address?.city ?? "",
      province: (address?.province as AddressInput["province"]) ?? (undefined as unknown as AddressInput["province"]),
      postalCode: address?.postalCode ?? "",
    },
  });
  const e = form.formState.errors;
  const onSubmit = form.handleSubmit(async () => {
    setError(null);
    const res = await saveAddressAction(form.getValues(), address?.id);
    if (!res.ok) return void setError(res.error);
    toast.success(res.message ?? "Address saved.");
    onOpenChange(false);
    router.refresh();
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={address ? "Edit address" : "Add an address"} size="lg">
        <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
          {error && <div className="sm:col-span-2"><FormMessage>{error}</FormMessage></div>}
          <Field label="Label" hint="e.g. Home, Office, Warehouse" error={e.label?.message}>
            <Input {...form.register("label")} />
          </Field>
          <Field label="Recipient name" required error={e.fullName?.message}>
            <Input autoComplete="name" {...form.register("fullName")} />
          </Field>
          <Field label="Phone" required error={e.phone?.message}>
            <Input type="tel" inputMode="tel" autoComplete="tel" {...form.register("phone")} />
          </Field>
          <Field label="City" required error={e.city?.message}>
            <Input autoComplete="address-level2" {...form.register("city")} />
          </Field>
          <Field label="Street address" required error={e.line1?.message} className="sm:col-span-2">
            <Input autoComplete="address-line1" {...form.register("line1")} />
          </Field>
          <Field label="Apartment, building, landmark" error={e.line2?.message} className="sm:col-span-2">
            <Input autoComplete="address-line2" {...form.register("line2")} />
          </Field>
          <Field id="addr-province" label="Province / territory" required error={e.province?.message}>
            <Controller control={form.control} name="province" render={({ field }) => <Select id="addr-province" value={field.value} onValueChange={field.onChange} placeholder="Choose province" options={PROVINCES.map((p) => ({ value: p, label: p }))} />} />
          </Field>
          <Field label="Postal code" error={e.postalCode?.message}>
            <Input inputMode="numeric" maxLength={5} autoComplete="postal-code" {...form.register("postalCode")} />
          </Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={form.formState.isSubmitting}>
              Save address
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AddressBook({ addresses }: { addresses: AddressView[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<AddressView | undefined>();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<AddressView | null>(null);
  const openFor = (a?: AddressView) => {
    setEditing(a);
    setOpen(true);
  };
  const run = async (p: Promise<{ ok: boolean; error?: string; message?: string }>) => {
    const res = await p;
    if (!res.ok) toast.error("Something went wrong", { description: res.error });
    else {
      if (res.message) toast.success(res.message);
      router.refresh();
    }
  };
  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold">Saved addresses</h2>
        <Button onClick={() => openFor()} size="sm" disabled={addresses.length >= 10}>
          <Plus /> Add address
        </Button>
      </div>
      {addresses.length === 0 ? (
        <EmptyState icon={<MapPin />} title="No saved addresses">
          Save an address to check out faster.
        </EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="flex flex-col rounded-[var(--radius-lg)] border border-line bg-white p-5">
              <div className="flex items-center gap-2">
                <p className="font-semibold">{a.label || a.fullName}</p>
                {a.isDefault && <Badge tone="brand">Default</Badge>}
              </div>
              <address className="mt-2 flex-1 text-sm not-italic leading-relaxed text-ink-soft">
                {a.fullName} · {a.phone}
                <br />
                {a.line1}
                {a.line2 && `, ${a.line2}`}
                <br />
                {a.city}, {a.province} {a.postalCode}
              </address>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => openFor(a)}>
                  <Pencil /> Edit
                </Button>
                {!a.isDefault && (
                  <Button size="sm" variant="ghost" onClick={() => void run(setDefaultAddressAction(a.id))}>
                    <Star /> Make default
                  </Button>
                )}
                <Button size="sm" variant="ghost" className="text-danger hover:bg-danger-soft" onClick={() => setDeleting(a)}>
                  <Trash2 /> Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <AddressDialog open={open} onOpenChange={setOpen} address={editing} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Remove this address?"
        description={deleting ? `${deleting.line1}, ${deleting.city}` : undefined}
        confirmLabel="Remove"
        tone="danger"
        onConfirm={async () => {
          if (deleting) await run(deleteAddressAction(deleting.id));
          setDeleting(null);
        }}
      />
    </div>
  );
}

export function ChangePasswordForm({
  action = changePasswordAction,
  admin = false,
}: {
  action?: (input: unknown) => Promise<ActionResult<null>>;
  /** Admin accounts have no password-length rule (the server action enforces the same schema). */
  admin?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(admin ? adminChangePasswordSchema : changePasswordSchema),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  });
  const e = form.formState.errors;
  const onSubmit = form.handleSubmit(async () => {
    setError(null);
    const res = await action(form.getValues());
    if (!res.ok) {
      setError(res.error);
      for (const [k, v] of Object.entries(res.fieldErrors ?? {})) form.setError(k as keyof ChangePasswordInput, { message: v[0] });
      return;
    }
    toast.success(res.message ?? "Password changed.");
    form.reset();
  });
  return (
    <form onSubmit={onSubmit} noValidate className="max-w-md space-y-4">
      {error && <FormMessage>{error}</FormMessage>}
      <Field label="Current password" required error={e.currentPassword?.message}>
        <PasswordInput autoComplete="current-password" {...form.register("currentPassword")} />
      </Field>
      <Field
        label="New password"
        required
        error={e.password?.message}
        hint={admin ? undefined : "At least 10 characters, including a letter and a number."}
      >
        <PasswordInput autoComplete="new-password" {...form.register("password")} />
      </Field>
      <Field label="Confirm new password" required error={e.confirmPassword?.message}>
        <PasswordInput autoComplete="new-password" {...form.register("confirmPassword")} />
      </Field>
      <Button type="submit" loading={form.formState.isSubmitting}>
        Change password
      </Button>
    </form>
  );
}
