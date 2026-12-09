"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";
import { ImageField } from "@/components/admin/image-field";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";
import { Checkbox, CheckboxField } from "@/components/ui/choice";
import { ConfirmDialog, Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { brandInputSchema, categoryInputSchema } from "@/lib/validation/admin";
import { slugify } from "@/lib/utils";
import { deleteBrandAction, deleteCategoryAction, moveCategoryAction, saveBrandAction, saveCategoryAction } from "./catalog-actions";

type CatIn = z.input<typeof categoryInputSchema>;
type BrandIn = z.input<typeof brandInputSchema>;
interface Opt { id: string; name: string }

// ───────────── Category dialog ─────────────

export function CategoryDialog({ category, parents, divisions }: { category?: CatIn & { id: string }; parents: Opt[]; divisions: Opt[] }) {
  const [open, setOpen] = useState(false);
  const { run, pending } = useAdminAction();
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
  const empty: CatIn = { name: "", slug: "", description: "", parentId: "none", imagePath: "", sortOrder: 0, isActive: true, isDepartment: false, seoTitle: "", seoDescription: "", divisionIds: [] };
  const form = useForm<CatIn, unknown, z.output<typeof categoryInputSchema>>({ resolver: zodResolver(categoryInputSchema), defaultValues: category ?? empty });
  const { register, control, formState, setValue, setError, handleSubmit, reset } = form;
  const e = formState.errors;
  const onSubmit = handleSubmit(async () => {
    const res = await run(() => saveCategoryAction(form.getValues(), category?.id));
    if (res.ok) { setOpen(false); if (!category) reset(empty); }
    else for (const [k, v] of Object.entries(res.fieldErrors ?? {})) setError(k as keyof CatIn, { message: v[0] });
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {category ? <Button variant="ghost" size="icon" aria-label={`Edit ${category.name}`}><Pencil /></Button> : <Button><Plus className="size-4" /> New category</Button>}
      </DialogTrigger>
      <DialogContent title={category ? `Edit ${category.name}` : "New category"} size="lg">
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" required error={e.name?.message}>
              <Input {...register("name", { onChange: (ev) => !slugTouched && setValue("slug", slugify(ev.target.value)) })} />
            </Field>
            <Field label="Slug" required error={e.slug?.message} hint="Used in /shop/your-slug">
              <Input {...register("slug", { onChange: () => setSlugTouched(true) })} />
            </Field>
          </div>
          <Field label="Parent category" id="cat-parent" error={e.parentId?.message}>
            <Controller control={control} name="parentId" render={({ field }) => <Select id="cat-parent" value={field.value ?? "none"} onValueChange={field.onChange} options={[{ value: "none", label: "None (top level)" }, ...parents.filter((p) => p.id !== category?.id).map((p) => ({ value: p.id, label: p.name }))]} />} />
          </Field>
          <Field label="Description" error={e.description?.message}>
            <Textarea rows={2} {...register("description")} />
          </Field>
          <Field label="Image" id="cat-image" error={e.imagePath?.message}>
            <Controller control={control} name="imagePath" render={({ field }) => <ImageField id="cat-image" folder="categories" value={field.value ?? ""} onChange={field.onChange} />} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Controller control={control} name="isActive" render={({ field }) => <CheckboxField id="cat-active" checked={field.value !== false} onCheckedChange={(v) => field.onChange(v === true)} label="Active" description="Inactive categories are hidden from the store." />} />
            <Controller control={control} name="isDepartment" render={({ field }) => <CheckboxField id="cat-dept" checked={Boolean(field.value)} onCheckedChange={(v) => field.onChange(v === true)} label="Main department" description="Shown in the top navigation." />} />
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Shown on company pages</legend>
            <Controller
              control={control}
              name="divisionIds"
              render={({ field }) => (
                <div className="grid gap-2 sm:grid-cols-2">
                  {divisions.map((d) => {
                    const list = field.value ?? [];
                    return (
                      <label key={d.id} className="flex cursor-pointer items-center gap-2.5 text-sm">
                        <Checkbox checked={list.includes(d.id)} onCheckedChange={(v) => field.onChange(v === true ? [...list, d.id] : list.filter((x) => x !== d.id))} />
                        {d.name}
                      </label>
                    );
                  })}
                </div>
              )}
            />
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="SEO title" error={e.seoTitle?.message}><Input {...register("seoTitle")} /></Field>
            <Field label="SEO description" error={e.seoDescription?.message}><Input {...register("seoDescription")} /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={pending}>Save category</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CategoryRowControls({ id, name, isFirst, isLast }: { id: string; name: string; isFirst: boolean; isLast: boolean }) {
  const { run, pending } = useAdminAction();
  return (
    <>
      <Button variant="ghost" size="icon" aria-label={`Move ${name} up`} disabled={isFirst || pending} onClick={() => run(() => moveCategoryAction(id, "up"))}><ArrowUp /></Button>
      <Button variant="ghost" size="icon" aria-label={`Move ${name} down`} disabled={isLast || pending} onClick={() => run(() => moveCategoryAction(id, "down"))}><ArrowDown /></Button>
      <ConfirmDialog
        title={`Delete “${name}”?`}
        description="Only empty categories (no products, no sub-categories) can be deleted. Consider deactivating instead."
        confirmLabel="Delete"
        onConfirm={() => run(() => deleteCategoryAction(id))}
        trigger={<Button variant="ghost" size="icon" aria-label={`Delete ${name}`}><Trash2 /></Button>}
      />
    </>
  );
}

// ───────────── Brand dialog ─────────────

export function BrandDialog({ brand, divisions }: { brand?: BrandIn & { id: string }; divisions: Opt[] }) {
  const [open, setOpen] = useState(false);
  const { run, pending } = useAdminAction();
  const [slugTouched, setSlugTouched] = useState(Boolean(brand));
  const empty: BrandIn = { name: "", slug: "", description: "", divisionId: "none", isActive: true };
  const form = useForm<BrandIn, unknown, z.output<typeof brandInputSchema>>({ resolver: zodResolver(brandInputSchema), defaultValues: brand ?? empty });
  const { register, control, formState, setValue, setError, handleSubmit, reset } = form;
  const e = formState.errors;
  const onSubmit = handleSubmit(async () => {
    const res = await run(() => saveBrandAction(form.getValues(), brand?.id));
    if (res.ok) { setOpen(false); if (!brand) reset(empty); }
    else for (const [k, v] of Object.entries(res.fieldErrors ?? {})) setError(k as keyof BrandIn, { message: v[0] });
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {brand ? <Button variant="ghost" size="icon" aria-label={`Edit ${brand.name}`}><Pencil /></Button> : <Button><Plus className="size-4" /> New brand</Button>}
      </DialogTrigger>
      <DialogContent title={brand ? `Edit ${brand.name}` : "New brand"}>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <Field label="Name" required error={e.name?.message}>
            <Input {...register("name", { onChange: (ev) => !slugTouched && setValue("slug", slugify(ev.target.value)) })} />
          </Field>
          <Field label="Slug" required error={e.slug?.message}>
            <Input {...register("slug", { onChange: () => setSlugTouched(true) })} />
          </Field>
          <Field label="Company" id="brand-division">
            <Controller control={control} name="divisionId" render={({ field }) => <Select id="brand-division" value={field.value ?? "none"} onValueChange={field.onChange} options={[{ value: "none", label: "Not linked" }, ...divisions.map((d) => ({ value: d.id, label: d.name }))]} />} />
          </Field>
          <Field label="Description" error={e.description?.message}><Textarea rows={3} {...register("description")} /></Field>
          <Controller control={control} name="isActive" render={({ field }) => <CheckboxField id="brand-active" checked={field.value !== false} onCheckedChange={(v) => field.onChange(v === true)} label="Active" />} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={pending}>Save brand</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function BrandDeleteButton({ id, name }: { id: string; name: string }) {
  const { run } = useAdminAction();
  return (
    <ConfirmDialog
      title={`Delete “${name}”?`}
      description="Brands used by products cannot be deleted — deactivate them instead."
      confirmLabel="Delete"
      onConfirm={() => run(() => deleteBrandAction(id))}
      trigger={<Button variant="ghost" size="icon" aria-label={`Delete ${name}`}><Trash2 /></Button>}
    />
  );
}
