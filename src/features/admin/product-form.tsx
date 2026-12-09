"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useFieldArray, useForm, type Control, type UseFormRegister, type FieldErrors } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/choice";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { productInputSchema } from "@/lib/validation/admin";
import { slugify } from "@/lib/utils";
import { saveProductAction } from "./catalog-actions";

type In = z.input<typeof productInputSchema>;
type Out = z.output<typeof productInputSchema>;

export interface ProductFormOptions {
  categories: { id: string; name: string; parentId: string | null }[];
  divisions: { id: string; name: string }[];
  brands: { id: string; name: string }[];
}

export interface ExistingVariantInfo {
  id: string;
  stockQuantity: number;
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-6">
      <h2 className="font-semibold">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export function ProductForm({ productId, defaults, options, existingVariants = [] }: { productId?: string; defaults: In; options: ProductFormOptions; existingVariants?: ExistingVariantInfo[] }) {
  const router = useRouter();
  const [slugTouched, setSlugTouched] = useState(Boolean(productId));
  const form = useForm<In, unknown, Out>({ resolver: zodResolver(productInputSchema), defaultValues: defaults, mode: "onTouched" });
  const { register, control, handleSubmit, formState, setValue, setError } = form;
  const e = formState.errors;
  const specs = useFieldArray({ control, name: "specifications" });
  const variants = useFieldArray({ control, name: "variants", keyName: "_key" });

  const byId = new Map(options.categories.map((c) => [c.id, c]));
  const catLabel = (c: { name: string; parentId: string | null }) => (c.parentId && byId.get(c.parentId) ? `${byId.get(c.parentId)!.name} › ${c.name}` : c.name);
  const stockOf = new Map(existingVariants.map((v) => [v.id, v.stockQuantity]));

  const onSubmit = handleSubmit(async () => {
    const res = await saveProductAction(form.getValues(), productId);
    if (!res.ok) {
      for (const [k, v] of Object.entries(res.fieldErrors ?? {})) setError(k as keyof In, { message: v[0] });
      toast.error(res.error);
      return;
    }
    toast.success(productId ? "Product saved." : "Product created. You can now add images.");
    if (productId) router.refresh();
    else router.push(`/admin/products/${res.data.id}`);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Section title="Basics">
        <Field label="Product name" required error={e.name?.message}>
          <Input
            {...register("name", {
              onChange: (ev) => {
                if (!slugTouched) setValue("slug", slugify(ev.target.value), { shouldValidate: false });
              },
            })}
          />
        </Field>
        <Field label="URL slug" required error={e.slug?.message} hint="Used in the product address: /product/your-slug">
          <Input {...register("slug", { onChange: () => setSlugTouched(true) })} />
        </Field>
        <Field label="Short description" required error={e.shortDescription?.message} hint="Shown on product cards and in search results (max 300).">
          <Textarea rows={2} {...register("shortDescription")} />
        </Field>
        <Field label="Full description" error={e.description?.message} hint="Plain text. Blank lines start new paragraphs. Do not add unverified technical or regulatory claims.">
          <Textarea rows={7} {...register("description")} />
        </Field>
      </Section>

      <Section title="Organisation">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Company / division" required error={e.divisionId?.message} id="p-division">
            <Controller control={control} name="divisionId" render={({ field }) => <Select id="p-division" value={field.value} onValueChange={field.onChange} options={options.divisions.map((d) => ({ value: d.id, label: d.name }))} placeholder="Choose company" />} />
          </Field>
          <Field label="Category" required error={e.categoryId?.message} id="p-category">
            <Controller control={control} name="categoryId" render={({ field }) => <Select id="p-category" value={field.value} onValueChange={field.onChange} options={options.categories.map((c) => ({ value: c.id, label: catLabel(c) }))} placeholder="Choose category" />} />
          </Field>
          <Field label="Brand" error={e.brandId?.message} id="p-brand">
            <Controller control={control} name="brandId" render={({ field }) => <Select id="p-brand" value={field.value ?? "none"} onValueChange={field.onChange} options={[{ value: "none", label: "No brand" }, ...options.brands.map((b) => ({ value: b.id, label: b.name }))]} />} />
          </Field>
          <Field label="Status" required id="p-status">
            <Controller
              control={control}
              name="status"
              render={({ field }) => <Select id="p-status" value={field.value} onValueChange={field.onChange} options={[{ value: "DRAFT", label: "Draft (hidden)" }, { value: "ACTIVE", label: "Published" }, { value: "ARCHIVED", label: "Archived (hidden)" }]} />}
            />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Controller control={control} name="isFeatured" render={({ field }) => <CheckboxField id="p-featured" checked={Boolean(field.value)} onCheckedChange={(v) => field.onChange(v === true)} label="Featured" description="Shown on the homepage." />} />
          <Controller control={control} name="isSampleData" render={({ field }) => <CheckboxField id="p-sample" checked={Boolean(field.value)} onCheckedChange={(v) => field.onChange(v === true)} label="Sample content" description="Labelled as needing business approval." />} />
          <Controller control={control} name="isSamplePrice" render={({ field }) => <CheckboxField id="p-sample-price" checked={Boolean(field.value)} onCheckedChange={(v) => field.onChange(v === true)} label="Illustrative prices" description="Prices labelled as indicative." />} />
        </div>
      </Section>

      <Section title="Variants, prices & stock" description="Every product needs at least one variant (its SKU). Prices are in rupees; leave blank for “price on request”. Stock for existing variants changes only through Inventory, which keeps a movement history.">
        <Field label="Variant selector label" error={e.variantLabel?.message} hint='e.g. "Size", "Pack size", "Colour". Leave blank for a single variant.'>
          <Input {...register("variantLabel")} className="sm:max-w-xs" />
        </Field>
        <ul className="space-y-4">
          {variants.fields.map((v, i) => (
            <VariantRow key={v._key} index={i} control={control} register={register} errors={e} existingStock={v.id ? stockOf.get(v.id) : undefined} onRemove={variants.fields.length > 1 ? () => variants.remove(i) : undefined} />
          ))}
        </ul>
        {typeof e.variants?.message === "string" && <p className="text-sm text-danger">{e.variants.message}</p>}
        <Button type="button" variant="secondary" onClick={() => variants.append({ sku: "", label: "", options: [], price: "", compareAt: "", trackInventory: true, lowStockThreshold: 5, initialStock: 0, isActive: true })}>
          <Plus className="size-4" /> Add variant
        </Button>
      </Section>

      <Section title="Specifications" description="Only verified facts. For chemicals, do not enter composition, hazard or regulatory data unless it comes from the manufacturer's documentation.">
        {specs.fields.length === 0 && <p className="text-sm text-muted">No specifications yet.</p>}
        <ul className="space-y-3">
          {specs.fields.map((s, i) => (
            <li key={s.id} className="grid gap-2 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] sm:items-start">
              <Input aria-label={`Specification ${i + 1} label`} placeholder="Label (e.g. Weight)" {...register(`specifications.${i}.label`)} aria-invalid={e.specifications?.[i]?.label ? true : undefined} />
              <Input aria-label={`Specification ${i + 1} value`} placeholder="Value" {...register(`specifications.${i}.value`)} aria-invalid={e.specifications?.[i]?.value ? true : undefined} />
              <div className="flex gap-1">
                <Button type="button" variant="ghost" size="icon" aria-label="Move up" disabled={i === 0} onClick={() => specs.move(i, i - 1)}><ArrowUp /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Move down" disabled={i === specs.fields.length - 1} onClick={() => specs.move(i, i + 1)}><ArrowDown /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Remove specification" onClick={() => specs.remove(i)}><Trash2 /></Button>
              </div>
            </li>
          ))}
        </ul>
        <Button type="button" variant="secondary" onClick={() => specs.append({ label: "", value: "" })}>
          <Plus className="size-4" /> Add specification
        </Button>
      </Section>

      <Section title="Search engine listing" description="Optional. Defaults to the product name and short description.">
        <Field label="SEO title" error={e.seoTitle?.message} hint="Up to 70 characters.">
          <Input {...register("seoTitle")} />
        </Field>
        <Field label="SEO description" error={e.seoDescription?.message} hint="Up to 170 characters.">
          <Textarea rows={2} {...register("seoDescription")} />
        </Field>
      </Section>

      <div className="sticky bottom-0 z-10 -mx-4 flex justify-end gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-[var(--radius-lg)] sm:border">
        <Button type="button" variant="ghost" onClick={() => router.push("/admin/products")}>Cancel</Button>
        <Button type="submit" loading={formState.isSubmitting}>{productId ? "Save product" : "Create product"}</Button>
      </div>
    </form>
  );
}

function VariantRow({ index: i, control, register, errors, existingStock, onRemove }: {
  index: number;
  control: Control<In, unknown, Out>;
  register: UseFormRegister<In>;
  errors: FieldErrors<In>;
  existingStock?: number;
  onRemove?: () => void;
}) {
  const ve = errors.variants?.[i];
  const opts = useFieldArray({ control, name: `variants.${i}.options` });
  const isNew = existingStock === undefined;
  return (
    <li className="rounded-[var(--radius-md)] border border-line bg-mist/50 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">Variant {i + 1}</p>
        {onRemove && (
          <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
            <Trash2 className="size-4" /> Remove
          </Button>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Field label="SKU" required error={ve?.sku?.message}>
          <Input {...register(`variants.${i}.sku`)} className="uppercase" />
        </Field>
        <Field label="Label" required error={ve?.label?.message} hint='e.g. "1 litre", "UK 9 / Brown"'>
          <Input {...register(`variants.${i}.label`)} />
        </Field>
        <Field label="Price (Rs)" error={ve?.price?.message} hint="Blank = on request">
          <Input inputMode="decimal" {...register(`variants.${i}.price`)} />
        </Field>
        <Field label="Compare-at (Rs)" error={ve?.compareAt?.message} hint="Optional original price">
          <Input inputMode="decimal" {...register(`variants.${i}.compareAt`)} />
        </Field>
        {isNew ? (
          <Field label="Opening stock" error={ve?.initialStock?.message}>
            <Input type="number" min={0} {...register(`variants.${i}.initialStock`)} />
          </Field>
        ) : (
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Current stock</span>
            <span className="flex h-11 items-center text-sm tabular">{existingStock} <span className="ml-1 text-muted">· adjust in Inventory</span></span>
          </div>
        )}
        <Field label="Low-stock alert at" error={ve?.lowStockThreshold?.message}>
          <Input type="number" min={0} {...register(`variants.${i}.lowStockThreshold`)} />
        </Field>
        <div className="flex flex-col justify-center gap-2 sm:col-span-2">
          <Controller control={control} name={`variants.${i}.trackInventory`} render={({ field }) => <CheckboxField id={`v-${i}-track`} checked={field.value !== false} onCheckedChange={(v) => field.onChange(v === true)} label="Track stock" description="Untracked variants are always orderable." />} />
          <Controller control={control} name={`variants.${i}.isActive`} render={({ field }) => <CheckboxField id={`v-${i}-active`} checked={field.value !== false} onCheckedChange={(v) => field.onChange(v === true)} label="Available for sale" />} />
        </div>
      </div>
      <div className="mt-3">
        <p className="mb-1.5 text-sm font-medium">Options <span className="font-normal text-muted">(shown as selectable choices, e.g. Size = 42)</span></p>
        <div className="space-y-2">
          {opts.fields.map((o, j) => (
            <div key={o.id} className="flex gap-2">
              <Input aria-label="Option name" placeholder="Name (e.g. size)" {...register(`variants.${i}.options.${j}.key`)} />
              <Input aria-label="Option value" placeholder="Value (e.g. 42)" {...register(`variants.${i}.options.${j}.value`)} />
              <Button type="button" variant="ghost" size="icon" aria-label="Remove option" onClick={() => opts.remove(j)}><Trash2 /></Button>
            </div>
          ))}
          {opts.fields.length < 4 && (
            <Button type="button" variant="ghost" size="sm" onClick={() => opts.append({ key: "", value: "" })}>
              <Plus className="size-4" /> Add option
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
