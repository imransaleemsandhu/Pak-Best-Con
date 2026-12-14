"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, Loader2, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Price } from "@/components/ui/misc";
import { useCart } from "@/features/cart/cart-context";
import { FavouriteButton } from "@/features/favourites/favourites-context";
import { cn } from "@/lib/utils";
import type { ProductCardView } from "@/services/catalog/queries";
import { ProductImageFallback } from "./product-image-fallback";

/**
 * Product card: square photograph on a neutral tile, at most one status badge, category, name, price (sale price in
 * red with the earlier price struck through) and a quiet status line. The whole card links to the product; the only
 * extra controls are the wishlist heart and, for products with a single available priced variant, an add-to-cart
 * button on the photo (labelled for screen readers, always visible so it works on touch).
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
  const badge = soldOut ? { label: "Sold out", tone: "bg-white text-ink" } : onSale ? { label: "Sale", tone: "bg-sale text-white" } : null;
  const notes = [priceOnRequest ? "Price on request" : product.hasStock && product.variantCount > 1 ? `${product.variantCount} options` : null, product.isSamplePrice && !priceOnRequest ? "Illustrative price" : null].filter(Boolean);

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="zoom-frame relative aspect-square overflow-hidden rounded-[var(--radius-md)] bg-tile">
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0">
          {product.image ? (
            <Image
              src={product.image.url}
              alt={product.image.alt}
              fill
              priority={priority}
              sizes="(min-width: 1280px) 280px, (min-width: 768px) 33vw, 50vw"
              className={cn(drawing ? "object-contain p-6 mix-blend-multiply" : "object-cover", soldOut && "opacity-70")}
            />
          ) : (
            <ProductImageFallback name={product.name} accent={product.division.accentColor} label={product.category.name} />
          )}
        </Link>
        {badge && <span className={cn("pointer-events-none absolute left-2.5 top-2.5 rounded-[var(--radius-sm)] px-2 py-0.5 text-xs font-semibold", badge.tone)}>{badge.label}</span>}
        <FavouriteButton productId={product.id} productName={product.name} className="absolute right-2 top-2" />
        {product.quickAddVariantId && (
          <button
            type="button"
            onClick={quickAdd}
            disabled={adding}
            aria-label={`Add ${product.name} to cart`}
            title="Add to cart"
            className={cn(
              "absolute bottom-2.5 right-2.5 z-10 inline-flex size-11 items-center justify-center rounded-full bg-white text-ink shadow-[var(--shadow-card)] transition-colors hover:bg-ink hover:text-white disabled:opacity-70",
              added && "bg-ink text-white",
            )}
          >
            {adding ? <Loader2 className="size-[1.125rem] animate-spin" aria-hidden /> : added ? <Check className="size-[1.125rem]" aria-hidden /> : <Plus className="size-5" aria-hidden />}
            <span className="sr-only" aria-live="polite">{added ? "Added to cart" : ""}</span>
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col pt-3.5">
        <p className="truncate text-xs text-muted">{product.category.name}</p>
        <h3 className="mt-1 line-clamp-2 text-[0.9375rem] font-medium leading-snug tracking-normal text-ink">
          <Link href={href} className="underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none">
            {product.name}
          </Link>
        </h3>
        {!priceOnRequest && <Price minor={product.minPriceMinor} compareAt={product.compareAtMinor} from={product.variantCount > 1} size="md" className="mt-1.5" />}
        {notes.length > 0 && <p className="mt-1 text-xs text-muted">{notes.join(" · ")}</p>}
      </div>
    </article>
  );
}

export function ProductGrid({ products, className, priorityCount = 0 }: { products: ProductCardView[]; className?: string; priorityCount?: number }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4", className)}>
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
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <div className="skeleton aspect-square rounded-[var(--radius-md)]" />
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
