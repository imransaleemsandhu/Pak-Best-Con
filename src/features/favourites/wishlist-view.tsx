"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ProductGrid, ProductGridSkeleton } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import type { ProductCardView } from "@/services/catalog/queries";
import { getWishlistProductsAction } from "./actions";
import { useFavourites } from "./favourites-context";

/**
 * Wishlist grid for signed-in customers (products rendered on the server) and guests (products fetched for the
 * ids kept in this browser). Items disappear as soon as their heart is cleared.
 */
export function WishlistView({ initialProducts, gridClassName }: { initialProducts: ProductCardView[] | null; gridClassName?: string }) {
  const { ids, signedIn, ready } = useFavourites();
  const [products, setProducts] = useState<ProductCardView[] | null>(initialProducts);
  const idKey = useMemo(() => [...ids].sort().join(","), [ids]);

  // Guests: fetch cards for ids that are not loaded yet (first visit, or saved in another tab).
  useEffect(() => {
    if (signedIn || !ready) return;
    const wanted = idKey ? idKey.split(",") : [];
    const loaded = new Set((products ?? []).map((p) => p.id));
    if (products && wanted.every((id) => loaded.has(id))) return;
    let cancelled = false;
    void getWishlistProductsAction(wanted).then((res) => {
      if (!cancelled) setProducts(res.ok ? res.data.products : []);
    });
    return () => {
      cancelled = true;
    };
    // `products` is read only to skip redundant fetches; re-running on its change would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idKey, signedIn, ready]);

  if (!products) return <ProductGridSkeleton count={4} />;
  const visible = products.filter((p) => ids.has(p.id));

  if (visible.length === 0)
    return (
      <EmptyState
        icon={<Heart />}
        title="Your wishlist is empty"
        action={
          <Button asChild>
            <Link href="/shop">Browse products</Link>
          </Button>
        }
      >
        Tap the heart on any product to save it here.
      </EmptyState>
    );

  return (
    <>
      {!signedIn && (
        <p className="mb-6 rounded-[var(--radius-md)] border border-line bg-mist px-4 py-3 text-sm text-ink-soft">
          Your wishlist is saved in this browser.{" "}
          <Link href="/login?next=/wishlist" className="font-semibold text-brand hover:underline">
            Sign in
          </Link>{" "}
          to keep it on every device.
        </p>
      )}
      <ProductGrid products={visible} className={gridClassName} />
    </>
  );
}
