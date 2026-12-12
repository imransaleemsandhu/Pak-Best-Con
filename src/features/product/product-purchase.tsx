"use client";

import { Check, Share2, ShoppingBag } from "lucide-react";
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
import { formatShoeSize, isEuShoeSizing, parseEuSize } from "@/lib/sizing";
import { ShoeSizeGuide, ShoeSystemSwitch, useShoeSizeSystem } from "./size-system";
import type { ProductDetailView, VariantView } from "@/services/catalog/queries";

/** Option groups derived from variant options, e.g. { Size: ["30","32"], Wash: ["Stone","Acid"] }. */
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

export function ProductPurchase({ product }: { product: ProductDetailView }) {
  const { add } = useCart();
  const site = useSite();
  const groups = useMemo(() => optionGroups(product.variants), [product.variants]);
  const initial = product.variants.find((v) => v.available) ?? product.variants[0];
  const [variantId, setVariantId] = useState(initial?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [shoeSystem, setShoeSystem] = useShoeSizeSystem();
  const euShoes = isEuShoeSizing(product.variantLabel);
  const variant = product.variants.find((v) => v.id === variantId) ?? initial;

  if (!variant) return <p className="text-sm text-muted">This product is currently unavailable.</p>;

  const selected = variant.options;
  const pick = (key: string, value: string) => {
    const want = { ...selected, [key]: value };
    // Exact match first, otherwise the first variant with this value (prefer available).
    const exact = product.variants.find((v) => Object.entries(want).every(([k, val]) => v.options[k] === val));
    const fallback = product.variants.filter((v) => v.options[key] === value).sort((a, b) => Number(b.available) - Number(a.available))[0];
    const next = exact ?? fallback;
    if (next) {
      setVariantId(next.id);
      setQuantity(1);
    }
  };
  const valueAvailable = (key: string, value: string) =>
    product.variants.some((v) => v.options[key] === value && v.available && Object.entries(selected).every(([k, val]) => k === key || v.options[k] === val));

  const priceOnRequest = variant.priceMinor === null;
  const maxQty = variant.trackInventory ? Math.max(1, Math.min(999, variant.stockQuantity)) : 999;
  const url = `${site.siteUrl}/product/${product.slug}`;
  const message = productEnquiryMessage({
    productName: product.name,
    sku: variant.sku,
    quantity,
    variantLabel: product.variants.length > 1 ? variant.label : undefined,
    priceLabel: priceOnRequest ? undefined : formatPrice(variant.priceMinor),
    url,
  });

  const onAdd = async () => {
    setAdding(true);
    const ok = await add(variant.id, quantity, product.name);
    setAdding(false);
    if (ok) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1800);
    }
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
    <div className="space-y-6">
      <div>
        <Price minor={variant.priceMinor} compareAt={variant.compareAtMinor} size="lg" />
        {product.isSamplePrice && !priceOnRequest && <p className="mt-1 text-xs text-muted">Illustrative price — confirmed on order.</p>}
        {priceOnRequest && <p className="mt-1 text-sm text-ink-soft">Request a quotation for current pricing and volume rates.</p>}
      </div>

      {groups.length > 0
        ? groups.map(([key, values]) => {
            // Footwear stored in EU sizes: show the shopper's chosen system; the stored EU value still drives selection.
            const shoe = euShoes && key === "size" && values.every((v) => parseEuSize(v) !== null);
            const show = (val: string) => (shoe ? formatShoeSize(parseEuSize(val)!, shoeSystem).replace(/^\S+ /, "") : val);
            return (
            <fieldset key={key}>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <legend className="text-sm font-semibold text-ink">
                  <span className="capitalize">{key}</span>
                  {shoe && <span className="font-normal text-muted"> ({shoeSystem})</span>}:{" "}
                  <span className="font-normal text-ink-soft">
                    {shoe && selected[key] ? `${formatShoeSize(parseEuSize(selected[key])!, shoeSystem)}${shoeSystem !== "EU" ? ` · EU ${selected[key]}` : ""}` : selected[key]}
                  </span>
                </legend>
                {shoe && (
                  <div className="flex items-center gap-3">
                    <ShoeSystemSwitch value={shoeSystem} onChange={setShoeSystem} />
                    <ShoeSizeGuide sizes={values.map((v) => parseEuSize(v)!)} />
                  </div>
                )}
              </div>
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
                      className={cn(
                        "min-h-11 min-w-12 rounded-[var(--radius-md)] border px-3.5 font-display text-sm font-semibold transition-[border-color,background-color,box-shadow]",
                        active ? "border-brand bg-brand text-white shadow-[var(--shadow-glow)]" : "border-line-strong bg-white text-ink hover:border-brand",
                        !avail && !active && "text-muted line-through decoration-muted/60",
                      )}
                    >
                      {show(val)}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            );
          })
        : product.variants.length > 1 && (
            <fieldset>
              <legend className="mb-2.5 text-sm font-semibold text-ink">{product.variantLabel ?? "Option"}</legend>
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
                      "min-h-11 rounded-[var(--radius-sm)] border px-3.5 text-sm font-medium transition-colors",
                      v.id === variant.id ? "border-brand bg-brand text-white" : "border-line-strong bg-white text-ink hover:border-brand",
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

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="flex items-center gap-2">
          <span className={cn("size-2 rounded-full", variant.available ? (variant.lowStock ? "bg-warning" : "bg-success") : "bg-muted")} aria-hidden />
          <span className="font-medium text-ink">{priceOnRequest ? "Available on quotation" : stockText}</span>
        </span>
        <span className="text-muted">
          SKU <span className="font-mono text-ink-soft">{variant.sku}</span>
        </span>
      </div>

      <div className="flex flex-wrap gap-3">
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

      <WhatsAppButton message={message} label="Enquire on WhatsApp" enquiryType="PRODUCT" productId={product.id} size="lg" className="w-full [&>a]:w-full" showDisclaimer />

      <div className="flex items-center gap-2">
        <FavouriteButton productId={product.id} productName={product.name} withLabel />
        <Button variant="secondary" onClick={share} className="h-11">
          <Share2 /> Share
        </Button>
        {product.isSampleData && <Badge tone="signal">Sample listing</Badge>}
      </div>
    </div>
  );
}
