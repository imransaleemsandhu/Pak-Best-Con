"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Price } from "@/components/ui/misc";
import { useCart } from "@/features/cart/cart-context";
import { FavouriteButton } from "@/features/favourites/favourites-context";
import { cn } from "@/lib/utils";
import type { ProductCardView } from "@/services/catalog/queries";
import { ProductImageFallback } from "./product-image-fallback";

/**
 * Product card (theme .p-card): 4:5 photograph on the soft tile, at most one badge, the wishlist button and — only for
 * products with a single available priced variant — an "Add to cart" bar. On hover devices both slide in on hover or
 * keyboard focus; on touch devices they are always visible and the add bar sits under the photo. Then the category
 * (uppercase), name and price (sale price with the earlier price struck through). The whole card links to the product.
 */
export function ProductCard({ product, priority, className }: { product: ProductCardView; priority?: boolean; className?: string }) {
  const { add } = useCart();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 1600);
    return () => clearTimeout(t);
  }, [added]);
  const href = `/product/${product.slug}`;
  const priceOnRequest = product.minPriceMinor === null;
  const onSale = Boolean(product.compareAtMinor && product.minPriceMinor && product.compareAtMinor > product.minPriceMinor);

  const quickAdd = async () => {
    if (!product.quickAddVariantId) return;
    setAdding(true);
    const ok = await add(product.quickAddVariantId, 1, product.name);
    setAdding(false);
    if (ok) setAdded(true);
  };

  // Line drawings on white (surgical catalogue plates) are fitted whole and blended into the tile; photographs fill it.
  const drawing = product.image?.url.includes("/images/surgical/") ?? false;
  const soldOut = !product.hasStock && !priceOnRequest;
  // One badge at most, in priority order.
  const badge = soldOut ? { label: "Sold out", tone: "bg-white text-ink" } : onSale ? { label: "Sale", tone: "bg-sale text-white" } : product.isSampleData ? { label: "Sample", tone: "bg-white text-ink-soft" } : null;
  const notes = [priceOnRequest ? "Price on request" : product.hasStock && product.variantCount > 1 ? `${product.variantCount} options` : null, product.isSamplePrice && !priceOnRequest ? "Illustrative price" : null].filter(Boolean);
  const reveal = "transition-[opacity,transform] duration-[350ms] ease-out-soft [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-hover:translate-0 group-focus-within:opacity-100 group-focus-within:translate-0";

  return (
    // data-reveal: the inline reveal script (src/config/motion.ts) sets attributes here before hydration.
    <article className={cn("group relative flex flex-col", className)} data-reveal="" suppressHydrationWarning>
      <div className="zoom-frame relative aspect-[4/5] overflow-hidden bg-tile">
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0">
          {product.image ? (
            <Image
              src={product.image.url}
              alt={product.image.alt}
              fill
              priority={priority}
              sizes="(min-width: 1360px) 320px, (min-width: 1024px) 24vw, (min-width: 768px) 33vw, 50vw"
              className={cn(drawing ? "object-contain p-6 mix-blend-multiply" : "object-cover", soldOut && "opacity-70")}
            />
          ) : (
            <ProductImageFallback name={product.name} accent={product.division.accentColor} label={product.category.name} />
          )}
        </Link>
        {badge && <span className={cn("pointer-events-none absolute left-3.5 top-3.5 z-[2] px-2.5 py-[0.3125rem] text-[0.6875rem] font-semibold uppercase tracking-[0.0625rem]", badge.tone)}>{badge.label}</span>}
        <FavouriteButton productId={product.id} productName={product.name} className={cn("absolute right-3 top-3 bg-white shadow-[0_6px_18px_rgb(0_0_0/0.08)] [@media(hover:hover)]:translate-x-2.5", reveal, "aria-pressed:translate-0 aria-pressed:opacity-100")} />
        {product.quickAddVariantId && (
          <button
            type="button"
            onClick={quickAdd}
            disabled={adding}
            aria-label={`Add ${product.name} to cart`}
            className={cn(
              "absolute inset-x-3.5 bottom-3.5 z-10 hidden min-h-12 items-center justify-center gap-2 bg-ink text-sm font-medium uppercase tracking-[0.0625rem] text-white hover:bg-brand disabled:opacity-80 [@media(hover:hover)]:flex [@media(hover:hover)]:translate-y-3.5",
              reveal,
            )}
          >
            {adding ? <Loader2 className="size-4 animate-spin" aria-hidden /> : added ? <Check className="size-4" aria-hidden /> : null}
            {added ? "Added" : "Add to cart"}
          </button>
        )}
      </div>
      {product.quickAddVariantId && (
        <button
          type="button"
          onClick={quickAdd}
          disabled={adding}
          aria-label={`Add ${product.name} to cart`}
          className="relative z-10 mt-2 flex min-h-11 w-full items-center justify-center gap-2 bg-ink text-xs font-medium uppercase tracking-[0.0625rem] text-white disabled:opacity-80 [@media(hover:hover)]:hidden"
        >
          {adding ? <Loader2 className="size-4 animate-spin" aria-hidden /> : added ? <Check className="size-4" aria-hidden /> : null}
          {added ? "Added" : "Add to cart"}
        </button>
      )}
      <span className="sr-only" aria-live="polite">{added ? `${product.name} added to cart` : ""}</span>
      <div className="flex flex-1 flex-col gap-1.5 pt-3">
        {/* relative: keeps the absolutely positioned sr-only text inside the truncated line (no page overflow). */}
        <p className="relative truncate text-[0.6875rem] uppercase tracking-[0.09375rem] text-muted sm:text-xs">
          {product.category.name}
          {product.brand && (
            <>
              <span aria-hidden> · </span>
              <span className="sr-only">, brand </span>
              <span className="text-ink-soft">{product.brand.name}</span>
            </>
          )}
        </p>
        <h3 className="line-clamp-2 text-[0.9375rem] font-medium leading-[1.3] tracking-normal text-ink sm:text-[1.0625rem]">
          <Link href={href} className="transition-colors after:absolute after:inset-0 after:content-[''] hover:text-brand focus-visible:outline-none">
            {product.name}
          </Link>
        </h3>
        {!priceOnRequest && <Price minor={product.minPriceMinor} compareAt={product.compareAtMinor} from={product.variantCount > 1} size="md" />}
        {notes.length > 0 && <p className="text-xs text-muted">{notes.join(" · ")}</p>}
      </div>
    </article>
  );
}

export function ProductGrid({ products, className, priorityCount = 0 }: { products: ProductCardView[]; className?: string; priorityCount?: number }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-x-3 gap-y-[1.375rem] sm:gap-x-6 sm:gap-y-11 md:grid-cols-3 lg:grid-cols-4", className)}>
      {products.map((p, i) => (
        <li key={p.id} className="min-w-0">
          <ProductCard product={p} priority={i < priorityCount} className="h-full" />
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-[1.375rem] sm:gap-x-6 sm:gap-y-11 md:grid-cols-3 lg:grid-cols-4" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <div className="skeleton aspect-[4/5]" />
          <div className="space-y-2 pt-3.5">
            <div className="skeleton h-3 w-1/3" />
            <div className="skeleton h-4 w-4/5" />
            <div className="skeleton h-5 w-1/2" />
          </div>
        </li>
      ))}
    </ul>
  );
}
