"use client";

import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Badge, Price } from "@/components/ui/misc";
import { useCart } from "@/features/cart/cart-context";
import { FavouriteButton } from "@/features/favourites/favourites-context";
import { cn } from "@/lib/utils";
import type { ProductCardView } from "@/services/catalog/queries";
import { ProductImageFallback } from "./product-image-fallback";

export function ProductCard({ product, priority, className }: { product: ProductCardView; priority?: boolean; className?: string }) {
  const { add } = useCart();
  const [adding, setAdding] = useState(false);
  const href = `/product/${product.slug}`;
  const priceOnRequest = product.minPriceMinor === null;

  const quickAdd = async () => {
    if (!product.quickAddVariantId) return;
    setAdding(true);
    await add(product.quickAddVariantId, 1, product.name);
    setAdding(false);
  };

  // Line drawings on white (surgical catalogue plates) are fitted whole and blended into the backdrop;
  // photographs fill the frame.
  const drawing = product.image?.url.includes("/images/surgical/") ?? false;

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-lg)] bg-stone">
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0">
          {product.image ? (
            <Image
              src={product.image.url}
              alt={product.image.alt}
              fill
              priority={priority}
              sizes="(min-width: 1280px) 320px, (min-width: 768px) 33vw, 50vw"
              className={cn(
                "transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none",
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
        <p className="truncate font-mono text-xs text-muted">{product.category.name}</p>
        <h3 className="mt-1 line-clamp-2 text-[0.9375rem] font-medium leading-snug tracking-normal text-ink">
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
              className="relative z-10 inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-line-strong bg-white text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white disabled:opacity-60"
              aria-label={`Add ${product.name} to cart`}
            >
              <Plus className={cn("size-5", adding && "animate-spin")} />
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
