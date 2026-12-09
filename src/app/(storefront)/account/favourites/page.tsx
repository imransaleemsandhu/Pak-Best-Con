import type { Metadata } from "next";
import Link from "next/link";
import { Heart } from "lucide-react";
import { ProductGrid } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { requireCustomerPage } from "@/lib/auth/guards";
import { listFavouriteProductIds } from "@/services/account";
import { getProductsByIds } from "@/services/catalog/queries";

export const metadata: Metadata = { title: "Favourites", robots: { index: false } };

export default async function FavouritesPage() {
  const user = await requireCustomerPage("/account/favourites");
  const products = await getProductsByIds(await listFavouriteProductIds(user.id));
  if (products.length === 0)
    return (
      <EmptyState
        icon={<Heart />}
        title="No favourites yet"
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
    <section>
      <h2 className="mb-5 font-display text-xl font-semibold">Favourites</h2>
      <ProductGrid products={products} className="md:grid-cols-2 xl:grid-cols-3" />
    </section>
  );
}
