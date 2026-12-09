"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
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

  return (
    <article className={cn("group lift relative flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white", className)}>
      <div className="relative aspect-square overflow-hidden bg-mist">
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0">
          {product.image ? (
            <Image
              src={product.image.url}
              alt={product.image.alt}
              fill
              priority={priority}
              sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 50vw"
              className="object-contain p-4 transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
            />
          ) : (
            <ProductImageFallback name={product.name} accent={product.division.accentColor} label={product.category.name} />
          )}
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {!product.hasStock && !priceOnRequest && <Badge tone="neutral">Out of stock</Badge>}
          {priceOnRequest && <Badge tone="brand">Quote</Badge>}
          {product.compareAtMinor && product.minPriceMinor && product.compareAtMinor > product.minPriceMinor && <Badge tone="danger">Sale</Badge>}
        </div>
        <FavouriteButton productId={product.id} productName={product.name} className="absolute right-3 top-3" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="flex items-center gap-2 text-xs font-medium text-muted">
          <span className="size-1.5 rounded-full" style={{ background: product.division.accentColor }} aria-hidden />
          <span className="truncate">{product.category.name}</span>
        </p>
        <h3 className="line-clamp-2 font-sans text-[0.9375rem] font-semibold leading-snug tracking-normal text-ink">
          <Link href={href} className="after:absolute after:inset-0 after:content-[''] hover:text-brand focus-visible:outline-none">
            {product.name}
          </Link>
        </h3>
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div className="min-w-0">
            <Price minor={product.minPriceMinor} compareAt={product.compareAtMinor} from={product.variantCount > 1 && !priceOnRequest} size="sm" />
            {product.isSamplePrice && !priceOnRequest && <p className="mt-0.5 text-[0.6875rem] text-muted">Illustrative price</p>}
          </div>
          {product.quickAddVariantId ? (
            <button
              type="button"
              onClick={quickAdd}
              disabled={adding}
              className="relative z-10 inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-ink text-white transition-[background-color,transform] hover:bg-brand active:scale-90 disabled:opacity-60"
              aria-label={`Add ${product.name} to cart`}
            >
              <Plus className={cn("size-5", adding && "animate-spin")} />
            </button>
          ) : (
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line text-ink transition-colors group-hover:border-brand group-hover:text-brand" aria-hidden>
              <ArrowUpRight className="size-5" />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, className, priorityCount = 0 }: { products: ProductCardView[]; className?: string; priorityCount?: number }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4", className)}>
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
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="overflow-hidden rounded-[var(--radius-lg)] border border-line">
          <div className="skeleton aspect-square rounded-none" />
          <div className="space-y-2 p-4">
            <div className="skeleton h-3 w-1/3" />
            <div className="skeleton h-4 w-4/5" />
            <div className="skeleton h-5 w-1/2" />
          </div>
        </li>
      ))}
    </ul>
  );
}
