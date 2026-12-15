"use client";

import { Check, Share2, ShoppingBag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge, Price } from "@/components/ui/misc";
import { QuantityInput } from "@/components/ui/quantity-input";
import { toast } from "@/components/ui/toast";
import { useCart } from "@/features/cart/cart-context";
import { FavouriteButton } from "@/features/favourites/favourites-context";
import { useSite } from "@/features/site/site-context";
import { WhatsAppButton } from "@/features/whatsapp/whatsapp-button";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";
import { productEnquiryMessage } from "@/lib/whatsapp";
import { chartAudienceTitle, SIZE_SYSTEM_LABEL, type SizeSystem } from "@/lib/sizing/catalog";
import { equivalents } from "@/lib/sizing/chart";
import { SizeChartDialog, SizeSystemSwitch, useSizeSystem } from "./size-system";
import type { ProductDetailView, SizingView, VariantView } from "@/services/catalog/queries";

/** Option key under which a sized variant's chart row id takes part in option matching. Never shown. */
const SIZE_KEY = "\u0000size";

/** A variant's selectable options; on sized products the size is the chart row id (the identity), not a label. */
function optionsOf(v: VariantView): Record<string, string> {
  return v.sizeRowId ? { ...v.options, [SIZE_KEY]: v.sizeRowId } : v.options;
}

/** Option groups derived from variant options, e.g. { Wash: ["Stone","Acid"] } (size handled separately). */
function optionGroups(variants: VariantView[]): [string, string[]][] {
  const groups = new Map<string, string[]>();
  for (const v of variants)
    for (const [k, val] of Object.entries(v.options)) {
      const list = groups.get(k) ?? [];
      if (!list.includes(val)) list.push(val);
      groups.set(k, list);
    }
  return [...groups.entries()];
}

/** Button text for a size row in the chosen system; falls back to the primary label (never a guessed conversion). */
function sizeText(sizing: SizingView, rowId: string, system: SizeSystem): { text: string; fallback: boolean } {
  const row = sizing.rows.find((r) => r.id === rowId);
  const own = row?.labels[system];
  if (own) {
    const dup = sizing.rows.filter((r) => r.labels[system] === own).length > 1;
    return { text: dup ? `${own} (${sizing.primarySystem} ${row!.labels[sizing.primarySystem]})` : own, fallback: false };
  }
  return { text: `${sizing.primarySystem} ${row?.labels[sizing.primarySystem] ?? "?"}`, fallback: true };
}

export function ProductPurchase({ product, countryHint = null }: { product: ProductDetailView; countryHint?: string | null }) {
  const { add } = useCart();
  const site = useSite();
  const groups = useMemo(() => optionGroups(product.variants), [product.variants]);
  const initial = product.variants.find((v) => v.available) ?? product.variants[0];
  const [variantId, setVariantId] = useState(initial?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [buying, setBuying] = useState(false);
  const router = useRouter();
  const sizing = product.sizing;
  const [system, setSystem] = useSizeSystem(sizing ?? { category: "OTHER", systems: [], primarySystem: "INT" }, countryHint);
  const variant = product.variants.find((v) => v.id === variantId) ?? initial;

  if (!variant) return <p className="text-sm text-muted">This product is currently unavailable.</p>;

  const selected = optionsOf(variant);
  const sizeRows = sizing ? sizing.rows.filter((r) => product.variants.some((v) => v.sizeRowId === r.id)) : [];
  const selectedRow = sizing?.rows.find((r) => r.id === variant.sizeRowId) ?? null;
  const selectedSize = sizing && selectedRow ? sizeText(sizing, selectedRow.id, system) : null;
  const sizeEquivalents = sizing && selectedRow ? equivalents(selectedRow, sizing.systems, system).map((e) => `${e.system} ${e.label}`).join(" · ") : "";
  const sizeDescription = selectedSize ? (selectedSize.fallback ? selectedSize.text : `${system} ${selectedSize.text}`) : null;
  const pick = (key: string, value: string) => {
    const want = { ...selected, [key]: value };
    // Exact match first, otherwise the first variant with this value (prefer available).
    const exact = product.variants.find((v) => Object.entries(want).every(([k, val]) => optionsOf(v)[k] === val));
    const fallback = product.variants.filter((v) => optionsOf(v)[key] === value).sort((a, b) => Number(b.available) - Number(a.available))[0];
    const next = exact ?? fallback;
    if (next) {
      setVariantId(next.id);
      setQuantity(1);
    }
  };
  const valueAvailable = (key: string, value: string) =>
    product.variants.some((v) => optionsOf(v)[key] === value && v.available && Object.entries(selected).every(([k, val]) => k === key || optionsOf(v)[k] === val));

  const priceOnRequest = variant.priceMinor === null;
  const maxQty = variant.trackInventory ? Math.max(1, Math.min(999, variant.stockQuantity)) : 999;
  const url = `${site.siteUrl}/product/${product.slug}`;
  const message = productEnquiryMessage({
    productName: product.name,
    sku: variant.sku,
    quantity,
    variantLabel: sizeDescription ? `Size ${sizeDescription}` : product.variants.length > 1 ? variant.label : undefined,
    priceLabel: priceOnRequest ? undefined : formatPrice(variant.priceMinor),
    url,
  });

  const onAdd = async () => {
    setAdding(true);
    const ok = await add(variant.id, quantity, product.name, sizing ? system : null);
    setAdding(false);
    if (ok) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1800);
    }
  };

  // Theme "Buy it now": the same server-validated add to cart, then straight to checkout.
  const buyNow = async () => {
    setBuying(true);
    const ok = await add(variant.id, quantity, product.name, sizing ? system : null);
    if (ok) router.push("/checkout");
    else setBuying(false);
  };

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: product.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard");
      }
    } catch {
      // User cancelled the share sheet — nothing to report.
    }
  };

  const stockText = !variant.trackInventory
    ? "Available to order"
    : variant.stockQuantity <= 0
      ? "Out of stock"
      : variant.lowStock
        ? `Only ${variant.stockQuantity} left in stock`
        : "In stock";

  return (
    <div className="space-y-[1.125rem]">
      <div>
        <Price minor={variant.priceMinor} compareAt={variant.compareAtMinor} size="lg" />
        {product.isSamplePrice && !priceOnRequest && <p className="mt-1 text-xs text-muted">Illustrative price — confirmed on order.</p>}
        {priceOnRequest && <p className="mt-1 text-sm text-ink-soft">Request a quotation for current pricing and volume rates.</p>}
      </div>

      {sizing && sizeRows.length > 0 && (
        <fieldset>
          <div className="mb-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <legend className="text-sm font-semibold uppercase tracking-[0.0625rem] text-ink">
              Size{sizing.systems.length > 1 && <span className="font-normal text-muted"> ({SIZE_SYSTEM_LABEL[system]})</span>}:{" "}
              <span className="font-normal text-ink-soft" data-testid="selected-size">
                {sizeDescription}
                {sizeEquivalents && <span className="text-muted"> · {sizeEquivalents}</span>}
              </span>
            </legend>
            <div className="flex flex-wrap items-center gap-3">
              {sizing.systems.length > 1 && <SizeSystemSwitch systems={sizing.systems} value={system} onChange={(s) => setSystem(s as SizeSystem)} />}
              {sizing.approved && <SizeChartDialog sizing={sizing} highlightRowId={variant.sizeRowId} system={system} />}
            </div>
          </div>
          <p className="mb-2.5 text-xs text-muted">
            {chartAudienceTitle(sizing.category, sizing.audience)} sizes{sizing.isSampleData ? " · sample chart, indicative" : ""}
          </p>
          <div className="flex flex-wrap gap-2">
            {sizeRows.map((r) => {
              const active = variant.sizeRowId === r.id;
              const avail = valueAvailable(SIZE_KEY, r.id);
              const t = sizeText(sizing, r.id, system);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => pick(SIZE_KEY, r.id)}
                  aria-pressed={active}
                  aria-label={`${t.fallback ? t.text : `${system} ${t.text}`}${avail ? "" : ", out of stock"}`}
                  className={cn(
                    "min-h-11 min-w-12 rounded-[var(--radius-md)] border px-[1.125rem] text-[0.9375rem] transition-colors duration-[250ms]",
                    active ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink hover:bg-ink hover:text-white",
                    !avail && !active && "text-muted line-through decoration-muted/60",
                    !avail && active && "line-through",
                  )}
                >
                  {t.text}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {groups.length > 0
        ? groups.map(([key, values]) => (
            <fieldset key={key}>
              <legend className="mb-2.5 text-sm font-semibold uppercase tracking-[0.0625rem] text-ink">
                {key}: <span className="font-normal normal-case tracking-normal text-ink-soft">{selected[key]}</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {values.map((val) => {
                  const active = selected[key] === val;
                  const avail = valueAvailable(key, val);
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => pick(key, val)}
                      aria-pressed={active}
                      aria-label={avail ? undefined : `${val}, out of stock`}
                      className={cn(
                        "min-h-11 min-w-12 rounded-[var(--radius-md)] border px-[1.125rem] text-[0.9375rem] transition-colors duration-[250ms]",
                        active ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink hover:bg-ink hover:text-white",
                        !avail && !active && "text-muted line-through decoration-muted/60",
                      )}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))
        : !sizing && product.variants.length > 1 && (
            <fieldset>
              <legend className="mb-2.5 text-sm font-semibold uppercase tracking-[0.0625rem] text-ink">{product.variantLabel ?? "Option"}</legend>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setVariantId(v.id);
                      setQuantity(1);
                    }}
                    aria-pressed={v.id === variant.id}
                    className={cn(
                      "min-h-11 rounded-[var(--radius-md)] border px-[1.125rem] text-[0.9375rem] transition-colors duration-[250ms]",
                      v.id === variant.id ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink hover:bg-ink hover:text-white",
                      !v.available && v.id !== variant.id && "text-muted",
                    )}
                  >
                    {v.label}
                    {v.priceMinor !== null && v.priceMinor !== variant.priceMinor && <span className="ml-1.5 text-xs opacity-75">{formatPrice(v.priceMinor)}</span>}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

      <p className="flex items-center gap-2 text-sm">
        <span className={cn("size-2 rounded-full", variant.available ? (variant.lowStock ? "bg-warning" : "bg-success") : "bg-muted")} aria-hidden />
        <span className="font-medium text-ink">{priceOnRequest ? "Available on quotation" : stockText}</span>
      </p>

      <div>
      <p className="mb-2.5 text-sm font-semibold uppercase tracking-[0.0625rem] text-ink" id="qty-label">Quantity</p>
      <div className="flex flex-wrap gap-2.5">
        <QuantityInput value={quantity} onChange={setQuantity} max={priceOnRequest ? 999 : maxQty} disabled={!priceOnRequest && !variant.available} />
        {!priceOnRequest ? (
          <Button size="lg" className="min-w-48 flex-1" onClick={onAdd} loading={adding} disabled={!variant.available}>
            {justAdded ? <Check /> : <ShoppingBag />}
            {variant.available ? (justAdded ? "Added" : "Add to cart") : "Out of stock"}
          </Button>
        ) : (
          <Button size="lg" className="min-w-48 flex-1" onClick={onAdd} loading={adding} variant="dark">
            <ShoppingBag /> Add to quotation
          </Button>
        )}
      </div>
      </div>

      {!priceOnRequest && variant.available && (
        <Button size="lg" variant="accent" block onClick={buyNow} loading={buying}>
          Buy it now
        </Button>
      )}

      <WhatsAppButton message={message} label="Enquire on WhatsApp" enquiryType="PRODUCT" productId={product.id} size="lg" variant="secondary" className="w-full [&>a]:w-full" showDisclaimer />

      <div className="flex items-center gap-2">
        <FavouriteButton productId={product.id} productName={product.name} withLabel />
        <Button variant="secondary" onClick={share} className="h-11">
          <Share2 /> Share
        </Button>
        {product.isSampleData && <Badge tone="signal">Sample listing</Badge>}
      </div>

      {/* Theme .meta-list */}
      <dl className="grid gap-2 border-t border-line pt-[1.125rem] text-[0.9375rem] text-ink-soft">
        <div className="flex flex-wrap gap-x-1.5">
          <dt className="font-medium text-ink">SKU:</dt>
          <dd className="tabular">{variant.sku}</dd>
        </div>
        <div className="flex flex-wrap gap-x-1.5">
          <dt className="font-medium text-ink">Department:</dt>
          <dd>
            <a className="link-ul" href={`/shop/${product.category.slug}`}>{product.category.name}</a>
          </dd>
        </div>
        <div className="flex flex-wrap gap-x-1.5">
          <dt className="font-medium text-ink">Company:</dt>
          <dd>
            <a className="link-ul" href={`/divisions/${product.division.slug}`}>{product.division.name}</a>
          </dd>
        </div>
        <div className="flex flex-wrap gap-x-1.5">
          <dt className="font-medium text-ink">Delivery:</dt>
          <dd>Charge shown at checkout, before you confirm.</dd>
        </div>
        <div className="flex flex-wrap gap-x-1.5">
          <dt className="font-medium text-ink">Bulk:</dt>
          <dd>
            <a className="link-ul" href="/contact">Ask for a quotation</a>
          </dd>
        </div>
      </dl>
    </div>
  );
}
