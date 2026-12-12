"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge, Price } from "@/components/ui/misc";
import { useCart } from "@/features/cart/cart-context";
import { FavouriteButton } from "@/features/favourites/favourites-context";
import { cn } from "@/lib/utils";
import type { ProductCardView } from "@/services/catalog/queries";
import { ProductImageFallback } from "./product-image-fallback";

export function ProductCard({ product, priority, className }: { product: ProductCardView; priority?: boolean; className?: string }) {
  const { add } = useCart();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  // Brief confirmation on the button itself (the cart drawer/toast remain the primary feedback).
  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 1600);
    return () => clearTimeout(t);
  }, [added]);
  const href = `/product/${product.slug}`;
  const priceOnRequest = product.minPriceMinor === null;

  const quickAdd = async () => {
    if (!product.quickAddVariantId) return;
    setAdding(true);
    const ok = await add(product.quickAddVariantId, 1, product.name);
    setAdding(false);
    if (ok) setAdded(true);
  };

  // Line drawings on white (surgical catalogue plates) are fitted whole and blended into the backdrop;
  // photographs fill the frame.
  const drawing = product.image?.url.includes("/images/surgical/") ?? false;

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="zoom-frame relative aspect-[4/5] overflow-hidden rounded-[var(--radius-md)] bg-stone">
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0">
          {product.image ? (
            <Image
              src={product.image.url}
              alt={product.image.alt}
              fill
              priority={priority}
              sizes="(min-width: 1280px) 320px, (min-width: 768px) 33vw, 50vw"
              className={cn(
                drawing ? "object-contain p-5 mix-blend-multiply" : "object-cover",
              )}
            />
          ) : (
            <ProductImageFallback name={product.name} accent={product.division.accentColor} label={product.category.name} />
          )}
        </Link>
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {!product.hasStock && !priceOnRequest && <Badge tone="neutral">Out of stock</Badge>}
          {priceOnRequest && <Badge tone="brand">Price on request</Badge>}
          {product.compareAtMinor && product.minPriceMinor && product.compareAtMinor > product.minPriceMinor && <Badge tone="danger">Sale</Badge>}
        </div>
        <FavouriteButton productId={product.id} productName={product.name} className="absolute right-2.5 top-2.5" />
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <p className="truncate font-mono text-[0.6875rem] uppercase tracking-[0.06em] text-muted">{product.category.name}</p>
        <h3 className="mt-1.5 line-clamp-2 text-[0.9375rem] font-medium leading-snug tracking-[-0.015em] text-ink">
          <Link href={href} className="after:absolute after:inset-0 after:content-[''] hover:text-brand focus-visible:outline-none">
            {product.name}
          </Link>
        </h3>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="min-w-0">
            <Price minor={product.minPriceMinor} compareAt={product.compareAtMinor} from={product.variantCount > 1 && !priceOnRequest} size="sm" />
            {product.isSamplePrice && !priceOnRequest && <p className="mt-0.5 text-[0.6875rem] text-muted">Illustrative price</p>}
          </div>
          {product.quickAddVariantId && (
            <button
              type="button"
              onClick={quickAdd}
              disabled={adding}
              className={cn(
                "relative z-10 inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border transition-[background-color,border-color,color,transform] duration-200 active:scale-95 disabled:opacity-60",
                added ? "border-brand bg-brand text-white" : "border-line-strong bg-white text-ink hover:border-brand hover:bg-brand hover:text-white",
              )}
              aria-label={`Add ${product.name} to cart`}
            >
              {added ? <Check className="size-5" aria-hidden /> : <Plus className={cn("size-5", adding && "animate-spin")} aria-hidden />}
              <span className="sr-only" aria-live="polite">{added ? "Added to cart" : ""}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, className, priorityCount = 0 }: { products: ProductCardView[]; className?: string; priorityCount?: number }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 md:grid-cols-3 xl:grid-cols-4", className)}>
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
    <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 md:grid-cols-3 xl:grid-cols-4" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <div className="skeleton aspect-[4/5] rounded-[var(--radius-lg)]" />
          <div className="space-y-2 pt-3">
            <div className="skeleton h-3 w-1/3" />
            <div className="skeleton h-4 w-4/5" />
            <div className="skeleton h-5 w-1/2" />
          </div>
        </li>
      ))}
    </ul>
  );
}
