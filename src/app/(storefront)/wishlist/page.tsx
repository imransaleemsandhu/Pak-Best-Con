import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { WishlistView } from "@/features/favourites/wishlist-view";
import { getCustomerSession } from "@/lib/auth/session";
import { listFavouriteProductIds } from "@/services/account";
import { getProductsByIds } from "@/services/catalog/queries";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

/** Public: guests see the list kept in their browser, customers see their saved favourites. */
export default async function WishlistPage() {
  const user = await getCustomerSession();
  const initialProducts = user ? await getProductsByIds(await listFavouriteProductIds(user.id)) : null;
  return (
    <>
      <section className="border-b border-line bg-mist">
        <div className="container-wide py-10 sm:py-14">
          <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/wishlist", label: "Wishlist" }]} />
          <h1 className="text-h1 mt-4">Wishlist</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-soft">Products you have saved. Add them to your cart or ask us for a quotation.</p>
        </div>
      </section>
      <div className="container-wide py-12">
        <WishlistView initialProducts={initialProducts} />
      </div>
    </>
  );
}
