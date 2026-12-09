import type { Metadata } from "next";
import { WishlistView } from "@/features/favourites/wishlist-view";
import { requireCustomerPage } from "@/lib/auth/guards";
import { listFavouriteProductIds } from "@/services/account";
import { getProductsByIds } from "@/services/catalog/queries";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default async function FavouritesPage() {
  const user = await requireCustomerPage("/account/favourites");
  const products = await getProductsByIds(await listFavouriteProductIds(user.id));
  return (
    <section>
      <h2 className="mb-5 font-display text-xl font-semibold">Wishlist</h2>
      <WishlistView initialProducts={products} gridClassName="md:grid-cols-2 xl:grid-cols-3" />
    </section>
  );
}
