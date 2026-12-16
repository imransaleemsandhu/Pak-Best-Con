"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowDown, ArrowUp, Plus, Trash2, Wand2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Controller, useFieldArray, useForm, useWatch, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox, CheckboxField, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/choice";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/misc";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { CATEGORY_RULES, chartAudienceTitle, SIZE_CATEGORIES, SIZE_SYSTEM_LABEL, type SizeCategory, type SizeSystem } from "@/lib/sizing/catalog";
import { equivalents } from "@/lib/sizing/chart";
import { productInputSchema } from "@/lib/validation/admin";
import { attributeTemplateFor } from "@/config/product-attributes";
import { cn, slugify } from "@/lib/utils";
import type { SizeChartOption } from "@/services/admin/size-charts";
import { saveProductAction } from "./catalog-actions";

type In = z.input<typeof productInputSchema>;
type Out = z.output<typeof productInputSchema>;

export interface ProductFormOptions {
  categories: { id: string; slug: string; name: string; parentId: string | null }[];
  divisions: { id: string; name: string }[];
  brands: { id: string; slug: string; name: string; isActive: boolean }[];
  sizeCharts: SizeChartOption[];
}

export interface ExistingVariantInfo {
  id: string;
  stockQuantity: number;
}

/** Panels that live outside the product form (own permissions and save buttons), shown as tabs of the same editor. */
export interface ExtraTab {
  value: "images" | "customs";
  label: string;
  content: ReactNode;
  badge?: ReactNode;
}

const TAB_ORDER = [
  { value: "general", label: "General" },
  { value: "pricing", label: "Pricing" },
  { value: "images", label: "Images" },
  { value: "categories", label: "Categories" },
  { value: "variants", label: "Variants & sizes" },
  { value: "inventory", label: "Inventory" },
  { value: "customs", label: "Trade & customs" },
  { value: "seo", label: "SEO" },
] as const;
type TabValue = (typeof TAB_ORDER)[number]["value"];

/** Which tab shows a given form error, so a failed save can jump to it. */
function tabsWithErrors(e: FieldErrors<In>): Set<TabValue> {
  const t = new Set<TabValue>();
  if (e.name || e.slug || e.shortDescription || e.description || e.specifications) t.add("general");
  if (e.categoryId || e.divisionId || e.brandId || e.status) t.add("categories");
  if (e.seoTitle || e.seoDescription) t.add("seo");
  if (e.sizeChartId || e.sizeSystems || e.variantLabel || (e.variants && !Array.isArray(e.variants))) t.add("variants");
  if (Array.isArray(e.variants)) {
    for (const v of e.variants) {
      if (!v) continue;
      if (v.sku || v.label || v.options || v.sizeChartRowId || v.isActive) t.add("variants");
      if (v.price || v.compareAt) t.add("pricing");
      if (v.initialStock || v.lowStockThreshold || v.trackInventory) t.add("inventory");
    }
  }
  return t;
}

function Section({ title, description, children, actions }: { title: string; description?: ReactNode; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
        {actions}
      </div>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

const sizeOptionLabel = (chart: SizeChartOption, row: SizeChartOption["rows"][number]) => {
  const primary = `${chart.primarySystem} ${row.labels[chart.primarySystem] ?? "?"}`;
  if (chart.status !== "APPROVED") return primary;
  const eq = equivalents(row, chart.systems, chart.primarySystem).map((x) => `${x.system} ${x.label}`).join(" · ");
  return eq ? `${primary} · ${eq}` : primary;
};

export function ProductForm({
  productId,
  defaults,
  options,
  existingVariants = [],
  extraTabs = [],
  canManageCharts = false,
}: {
  productId?: string;
  defaults: In;
  options: ProductFormOptions;
  existingVariants?: ExistingVariantInfo[];
  extraTabs?: ExtraTab[];
  canManageCharts?: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabValue>("general");
  const [slugTouched, setSlugTouched] = useState(Boolean(productId));
  const form = useForm<In, unknown, Out>({ resolver: zodResolver(productInputSchema), defaultValues: defaults, mode: "onTouched" });
  const { register, control, handleSubmit, formState, setValue, setError, getValues } = form;
  const e = formState.errors;
  const errorTabs = tabsWithErrors(e);
  const specs = useFieldArray({ control, name: "specifications" });
  const watchedSpecs = useWatch({ control, name: "specifications" }) ?? [];
  const categoryId = useWatch({ control, name: "categoryId" });
  const brandId = useWatch({ control, name: "brandId" });
  const template = attributeTemplateFor(options.categories.find((c) => c.id === categoryId)?.slug, options.brands.find((b) => b.id === brandId)?.slug);
  const missingLabels = template ? template.labels.filter((l) => !watchedSpecs.some((s) => s?.label?.trim().toLowerCase() === l.toLowerCase())) : [];
  const variants = useFieldArray({ control, name: "variants", keyName: "_key" });
  const watchedVariants = useWatch({ control, name: "variants" }) ?? [];
  const sizeChartId = useWatch({ control, name: "sizeChartId" }) ?? null;
  const sizeSystems = (useWatch({ control, name: "sizeSystems" }) ?? []) as SizeSystem[];
  const chart = options.sizeCharts.find((c) => c.id === sizeChartId) ?? null;
  const [sized, setSized] = useState(Boolean(defaults.sizeChartId));
  const [sizeCategory, setSizeCategory] = useState<SizeCategory | "">(chart?.category ?? "");

  const byId = new Map(options.categories.map((c) => [c.id, c]));
  const catLabel = (c: { name: string; parentId: string | null }) => (c.parentId && byId.get(c.parentId) ? `${byId.get(c.parentId)!.name} › ${c.name}` : c.name);
  const stockOf = new Map(existingVariants.map((v) => [v.id, v.stockQuantity]));

  const jumpToFirstError = (errs: FieldErrors<In>) => {
    const tabs = tabsWithErrors(errs);
    const first = TAB_ORDER.find((t) => tabs.has(t.value));
    if (first) setTab(first.value);
  };

  const onSubmit = handleSubmit(async () => {
    const res = await saveProductAction(getValues(), productId);
    if (!res.ok) {
      for (const [k, v] of Object.entries(res.fieldErrors ?? {})) setError(k as keyof In, { message: v[0] });
      if (res.fieldErrors?.variants || res.fieldErrors?.sizeChartId) setTab("variants");
      toast.error(res.error);
      return;
    }
    toast.success(productId ? "Product saved." : "Product created. You can now add images and customs information.");
    if (productId) router.refresh();
    else router.push(`/admin/products/${res.data.id}`);
  }, (errs) => {
    jumpToFirstError(errs);
    toast.error("Please check the highlighted fields.");
  });

  const chooseChart = (id: string) => {
    const next = options.sizeCharts.find((c) => c.id === id) ?? null;
    setValue("sizeChartId", next?.id ?? null, { shouldDirty: true });
    setValue("sizeSystems", next ? [...next.systems] : [], { shouldDirty: true });
    // Sizes belong to one chart: clear sizes chosen from another chart.
    getValues("variants").forEach((v, i) => {
      if (v.sizeChartRowId && !next?.rows.some((r) => r.id === v.sizeChartRowId)) setValue(`variants.${i}.sizeChartRowId`, null, { shouldDirty: true });
    });
  };

  const toggleSized = (on: boolean) => {
    setSized(on);
    if (!on) {
      setValue("sizeChartId", null, { shouldDirty: true });
      setValue("sizeSystems", [], { shouldDirty: true });
      getValues("variants").forEach((_, i) => setValue(`variants.${i}.sizeChartRowId`, null, { shouldDirty: true }));
    }
  };

  const addVariantPerSize = () => {
    if (!chart) return;
    const current = getValues("variants");
    const used = new Set(current.map((v) => v.sizeChartRowId).filter(Boolean));
    const base = current[0];
    const baseSku = (base?.sku || "SKU").toUpperCase().replace(/[-/._]?[A-Z]{0,3}\d+(\.\d)?$/, "") || "SKU";
    const missing = chart.rows.filter((r) => !used.has(r.id));
    // An empty first variant (new product) takes the first size instead of staying blank.
    let i0 = 0;
    if (base && !base.sizeChartRowId && current.length === 1 && missing[0]) {
      const r = missing[0];
      const label = r.labels[chart.primarySystem] ?? "";
      setValue("variants.0.sizeChartRowId", r.id, { shouldDirty: true });
      if (!base.sku) setValue("variants.0.sku", `${baseSku}-${label}`.replace(/\./g, "-"), { shouldDirty: true });
      if (!base.label || base.label === "Standard") setValue("variants.0.label", `${chart.primarySystem} ${label}`, { shouldDirty: true });
      i0 = 1;
    }
    const added = missing.slice(i0).map((r) => {
      const label = r.labels[chart.primarySystem] ?? "";
      return {
        sku: `${baseSku}-${label}`.replace(/\./g, "-"),
        label: `${chart.primarySystem} ${label}`,
        options: (base?.options ?? []).map((o) => ({ ...o })),
        price: base?.price ?? "",
        compareAt: base?.compareAt ?? "",
        trackInventory: base?.trackInventory ?? true,
        lowStockThreshold: base?.lowStockThreshold ?? 5,
        initialStock: 0,
        isActive: true,
        sizeChartRowId: r.id,
      };
    });
    if (added.length) variants.append(added);
    toast.info(missing.length ? `Added ${missing.length} size${missing.length === 1 ? "" : "s"}. Review SKUs, then set prices and stock.` : "Every size of this chart already has a variant.");
  };

  const chartsInCategory = options.sizeCharts.filter((c) => !sizeCategory || c.category === sizeCategory);
  const variantName = (i: number) => {
    const v = watchedVariants[i];
    return v?.label || v?.sku || `Variant ${i + 1}`;
  };

  const allTabs = TAB_ORDER.map((t) => ({ ...t, extra: extraTabs.find((x) => x.value === t.value) }));
  const isFormTab = (t: TabValue) => t !== "images" && t !== "customs";

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as TabValue)} className="space-y-6">
      <TabsList aria-label="Product editor sections" className="sticky top-0 z-20 -mx-4 bg-canvas/95 px-4 backdrop-blur sm:mx-0 sm:px-0">
        {allTabs.map((t) => (
          <TabsTrigger key={t.value} value={t.value} className="inline-flex items-center gap-1.5">
            {t.label}
            {t.extra?.badge}
            {errorTabs.has(t.value) && (
              <>
                <AlertCircle className="size-3.5 text-danger" aria-hidden />
                <span className="sr-only">(has errors)</span>
              </>
            )}
          </TabsTrigger>
        ))}
      </TabsList>

      {allTabs
        .filter((t) => !isFormTab(t.value))
        .map((t) => (
          <TabsContent key={t.value} value={t.value} forceMount className="data-[state=inactive]:hidden">
            {t.extra?.content ?? (
              <p className="rounded-[var(--radius-lg)] border border-dashed border-line-strong bg-white p-6 text-sm text-muted">Create the product first — {t.label.toLowerCase()} can be added after the first save.</p>
            )}
          </TabsContent>
        ))}

      <form onSubmit={onSubmit} noValidate className={cn("space-y-6", !isFormTab(tab) && "hidden")} aria-label="Product details">
        <TabsContent value="general" forceMount className="space-y-6 data-[state=inactive]:hidden">
          <Section title="General information">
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
            {template && missingLabels.length > 0 && (
              <div className="rounded-[var(--radius-md)] border border-line bg-mist p-4" role="group" aria-labelledby="attr-template-title">
                <p id="attr-template-title" className="text-sm font-semibold">{template.title}</p>
                <p className="mt-0.5 text-xs text-muted">Add a field, then type the value. Leave out anything you have not verified — empty fields cannot be saved.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {missingLabels.map((label) => (
                    <Button
                      key={label}
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => specs.append({ label, value: "" }, { focusName: `specifications.${specs.fields.length}.value` })}
                    >
                      <Plus className="size-4" /> {label}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="pricing" forceMount className="data-[state=inactive]:hidden">
          <Section title="Pricing" description="Prices in rupees, per variant (each size can have its own price). Leave blank for “price on request”. The server recalculates every price at checkout.">
            <ul className="divide-y divide-line rounded-[var(--radius-md)] border border-line">
              {variants.fields.map((v, i) => {
                const ve = e.variants?.[i];
                return (
                  <li key={v._key} className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_10rem_10rem] sm:items-start">
                    <div className="min-w-0 pt-1">
                      <p className="truncate text-sm font-semibold">{variantName(i)}</p>
                      <p className="font-mono text-xs text-muted">{watchedVariants[i]?.sku || "No SKU yet"}</p>
                    </div>
                    <Field label="Price (Rs)" error={ve?.price?.message} hint="Blank = on request">
                      <Input inputMode="decimal" {...register(`variants.${i}.price`)} />
                    </Field>
                    <Field label="Compare-at (Rs)" error={ve?.compareAt?.message} hint="Optional">
                      <Input inputMode="decimal" {...register(`variants.${i}.compareAt`)} />
                    </Field>
                  </li>
                );
              })}
            </ul>
          </Section>
        </TabsContent>

        <TabsContent value="categories" forceMount className="data-[state=inactive]:hidden">
          <Section title="Categories & visibility">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Company / division" required error={e.divisionId?.message} id="p-division">
                <Controller control={control} name="divisionId" render={({ field }) => <Select id="p-division" value={field.value} onValueChange={field.onChange} options={options.divisions.map((d) => ({ value: d.id, label: d.name }))} placeholder="Choose company" />} />
              </Field>
              <Field label="Category" required error={e.categoryId?.message} id="p-category">
                <Controller control={control} name="categoryId" render={({ field }) => <Select id="p-category" value={field.value} onValueChange={field.onChange} options={options.categories.map((c) => ({ value: c.id, label: catLabel(c) }))} placeholder="Choose category" />} />
              </Field>
              <Field label="Brand" error={e.brandId?.message} id="p-brand">
                <Controller control={control} name="brandId" render={({ field }) => <Select id="p-brand" value={field.value ?? "none"} onValueChange={field.onChange} options={[{ value: "none", label: "No brand" }, ...options.brands.map((b) => ({ value: b.id, label: b.isActive ? b.name : `${b.name} (inactive)` }))]} />} />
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
        </TabsContent>

        <TabsContent value="variants" forceMount className="space-y-6 data-[state=inactive]:hidden">
          <Section
            title="Product sizes & regional variations"
            description="Sizes come from an approved size chart for the right category and audience — never from a general conversion. Each size is its own variant with its own SKU, stock and (optionally) price."
            actions={
              canManageCharts ? (
                <Link href="/admin/size-charts" className="text-sm font-semibold text-brand hover:underline">
                  Manage size charts
                </Link>
              ) : undefined
            }
          >
            <CheckboxField id="p-sized" checked={sized} onCheckedChange={(v) => toggleSized(v === true)} label="This product comes in sizes" description="Clothing, footwear, rings and other items sold by size. Leave off for products without sizes." />
            {sized && (
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Sizing category" id="p-size-category" hint="Filters the charts. Clothing, footwear, children's and ring sizes never share a chart.">
                    <Select
                      id="p-size-category"
                      value={sizeCategory || "all"}
                      onValueChange={(v) => setSizeCategory(v === "all" ? "" : (v as SizeCategory))}
                      options={[{ value: "all", label: "All categories" }, ...SIZE_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_RULES[c].label }))]}
                    />
                  </Field>
                  <Field label="Size chart" required id="p-size-chart" error={e.sizeChartId?.message}>
                    <Select
                      id="p-size-chart"
                      value={sizeChartId ?? undefined}
                      onValueChange={chooseChart}
                      placeholder={chartsInCategory.length ? "Choose a size chart" : "No charts in this category yet"}
                      options={chartsInCategory.map((c) => {
                        const title = chartAudienceTitle(c.category, c.audience);
                        const name = c.name.toLowerCase().startsWith(title.toLowerCase()) ? c.name : `${title} · ${c.name}`;
                        return { value: c.id, label: `${name}${c.status === "APPROVED" ? "" : " (draft)"}` };
                      })}
                    />
                  </Field>
                </div>
                {chart && (
                  <div className="space-y-3 rounded-[var(--radius-md)] border border-line bg-mist/60 p-4">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <Badge tone={chart.status === "APPROVED" ? "success" : "warning"}>{chart.status === "APPROVED" ? "Approved chart" : "Draft chart"}</Badge>
                      <span className="font-semibold">{chartAudienceTitle(chart.category, chart.audience)}</span>
                      <span className="text-muted">· stock labelled in {chart.primarySystem} · {chart.rows.length} sizes</span>
                    </div>
                    {chart.status !== "APPROVED" && <p className="text-sm text-warning">Until this chart is approved, shoppers see only {chart.primarySystem} sizes — no conversions and no size chart.</p>}
                    <fieldset>
                      <legend className="mb-2 text-sm font-medium">Size systems offered on this product</legend>
                      <div className="flex flex-wrap gap-x-5 gap-y-2">
                        {chart.systems.map((s) => {
                          const checked = sizeSystems.length === 0 || sizeSystems.includes(s);
                          return (
                            <label key={s} className="inline-flex min-h-11 items-center gap-2 text-sm">
                              <Checkbox
                                checked={checked}
                                disabled={s === chart.primarySystem}
                                onCheckedChange={(v) => {
                                  const base = sizeSystems.length ? sizeSystems : [...chart.systems];
                                  const next = v === true ? [...new Set([...base, s])] : base.filter((x) => x !== s);
                                  setValue("sizeSystems", chart.systems.filter((x) => next.includes(x)), { shouldDirty: true });
                                }}
                                aria-label={`${SIZE_SYSTEM_LABEL[s]} sizes`}
                              />
                              {s} <span className="text-muted">{SIZE_SYSTEM_LABEL[s]}{s === chart.primarySystem ? " (primary)" : ""}</span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                    <Button type="button" variant="secondary" onClick={addVariantPerSize}>
                      <Wand2 className="size-4" /> Add a variant for every size
                    </Button>
                  </div>
                )}
              </>
            )}
          </Section>

          <Section title="Variants" description="Every purchasable combination is a variant with a unique SKU. Use attributes for colour, material or style — on sized products the size comes from the chart, not from an attribute.">
            {!sized && (
              <Field label="Variant selector label" error={e.variantLabel?.message} hint='e.g. "Pack size", "Colour". Leave blank for a single variant.'>
                <Input {...register("variantLabel")} className="sm:max-w-xs" />
              </Field>
            )}
            <ul className="space-y-4">
              {variants.fields.map((v, i) => (
                <VariantRow
                  key={v._key}
                  index={i}
                  control={control}
                  register={register}
                  errors={e}
                  chart={sized ? chart : null}
                  onRemove={variants.fields.length > 1 ? () => variants.remove(i) : undefined}
                />
              ))}
            </ul>
            {typeof e.variants?.message === "string" && (
              <p role="alert" className="text-sm text-danger">
                {e.variants.message}
              </p>
            )}
            <Button
              type="button"
              variant="secondary"
              onClick={() => variants.append({ sku: "", label: "", options: (getValues("variants.0.options") ?? []).map((o) => ({ key: o.key, value: "" })), price: "", compareAt: "", trackInventory: true, lowStockThreshold: 5, initialStock: 0, isActive: true, sizeChartRowId: null })}
            >
              <Plus className="size-4" /> Add variant
            </Button>
          </Section>
        </TabsContent>

        <TabsContent value="inventory" forceMount className="data-[state=inactive]:hidden">
          <Section title="Inventory" description="Stock is held per variant (each size separately). Opening stock applies to new variants only; existing stock changes through Inventory, which records every movement.">
            <ul className="divide-y divide-line rounded-[var(--radius-md)] border border-line">
              {variants.fields.map((v, i) => {
                const ve = e.variants?.[i];
                const existing = v.id ? stockOf.get(v.id) : undefined;
                return (
                  <li key={v._key} className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_9rem_9rem_minmax(0,12rem)] sm:items-start">
                    <div className="min-w-0 pt-1">
                      <p className="truncate text-sm font-semibold">{variantName(i)}</p>
                      <p className="font-mono text-xs text-muted">{watchedVariants[i]?.sku || "No SKU yet"}</p>
                    </div>
                    {existing === undefined ? (
                      <Field label="Opening stock" error={ve?.initialStock?.message}>
                        <Input type="number" min={0} {...register(`variants.${i}.initialStock`)} />
                      </Field>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        <span className="text-sm font-medium">Current stock</span>
                        <span className="flex h-11 items-center text-sm tabular">{existing}</span>
                      </div>
                    )}
                    <Field label="Low-stock alert at" error={ve?.lowStockThreshold?.message}>
                      <Input type="number" min={0} {...register(`variants.${i}.lowStockThreshold`)} />
                    </Field>
                    <div className="sm:pt-7">
                      <Controller control={control} name={`variants.${i}.trackInventory`} render={({ field }) => <CheckboxField id={`v-${i}-track`} checked={field.value !== false} onCheckedChange={(x) => field.onChange(x === true)} label="Track stock" description="Untracked = always orderable." />} />
                    </div>
                  </li>
                );
              })}
            </ul>
            {productId && (
              <p className="text-sm text-muted">
                Adjust stock in <Link className="font-semibold text-brand hover:underline" href={`/admin/inventory?q=${encodeURIComponent(watchedVariants[0]?.sku ?? "")}`}>Inventory</Link> so every change is recorded.
              </p>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="seo" forceMount className="data-[state=inactive]:hidden">
          <Section title="Search engine listing" description="Optional. Defaults to the product name and short description.">
            <Field label="SEO title" error={e.seoTitle?.message} hint="Up to 70 characters.">
              <Input {...register("seoTitle")} />
            </Field>
            <Field label="SEO description" error={e.seoDescription?.message} hint="Up to 170 characters.">
              <Textarea rows={2} {...register("seoDescription")} />
            </Field>
          </Section>
        </TabsContent>

        <div className="sticky bottom-0 z-10 -mx-4 flex justify-end gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-[var(--radius-lg)] sm:border">
          <Button type="button" variant="ghost" onClick={() => router.push("/admin/products")}>Cancel</Button>
          <Button type="submit" loading={formState.isSubmitting}>{productId ? "Save product" : "Create product"}</Button>
        </div>
      </form>
    </Tabs>
  );
}

function VariantRow({ index: i, control, register, errors, chart, onRemove }: {
  index: number;
  control: Control<In, unknown, Out>;
  register: UseFormRegister<In>;
  errors: FieldErrors<In>;
  chart: SizeChartOption | null;
  onRemove?: () => void;
}) {
  const ve = errors.variants?.[i];
  const opts = useFieldArray({ control, name: `variants.${i}.options` });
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
        <Field label="Label" required error={ve?.label?.message} hint={chart ? 'Shown in admin and stock lists, e.g. "EU 41 / Black"' : 'e.g. "1 litre", "Black"'}>
          <Input {...register(`variants.${i}.label`)} />
        </Field>
        {chart && (
          <Field label="Size" required id={`v-${i}-size`} error={ve?.sizeChartRowId?.message} className="sm:col-span-2" hint="The chart row is the size; regional labels are only how it is shown.">
            <Controller
              control={control}
              name={`variants.${i}.sizeChartRowId`}
              render={({ field }) => (
                <Select id={`v-${i}-size`} value={field.value ?? undefined} onValueChange={field.onChange} placeholder="Choose a size" options={chart.rows.map((r) => ({ value: r.id, label: sizeOptionLabel(chart, r) }))} />
              )}
            />
          </Field>
        )}
        <div className={cn("flex flex-col justify-center", chart ? "sm:col-span-2 xl:col-span-4" : "sm:col-span-2")}>
          <Controller control={control} name={`variants.${i}.isActive`} render={({ field }) => <CheckboxField id={`v-${i}-active`} checked={field.value !== false} onCheckedChange={(v) => field.onChange(v === true)} label="Available for sale" description="Switch off to hide this variant (or size) without deleting it." />} />
        </div>
      </div>
      <div className="mt-3">
        <p className="mb-1.5 text-sm font-medium">Attributes <span className="font-normal text-muted">(selectable choices, e.g. Colour = Black)</span></p>
        <div className="space-y-2">
          {opts.fields.map((o, j) => (
            <div key={o.id} className="flex gap-2">
              <Input aria-label={`Variant ${i + 1} attribute ${j + 1} name`} placeholder="Name (e.g. colour)" {...register(`variants.${i}.options.${j}.key`)} />
              <Input aria-label={`Variant ${i + 1} attribute ${j + 1} value`} placeholder="Value (e.g. Black)" {...register(`variants.${i}.options.${j}.value`)} />
              <Button type="button" variant="ghost" size="icon" aria-label="Remove attribute" onClick={() => opts.remove(j)}><Trash2 /></Button>
            </div>
          ))}
          {opts.fields.length < 4 && (
            <Button type="button" variant="ghost" size="sm" onClick={() => opts.append({ key: "", value: "" })}>
              <Plus className="size-4" /> Add attribute
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
