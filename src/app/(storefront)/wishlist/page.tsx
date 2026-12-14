import type { Metadata } from "next";
import { PageBanner } from "@/components/layout/page-banner";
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
      <PageBanner title="Wishlist" crumbs={[{ href: "/", label: "Home" }, { href: "/wishlist", label: "Wishlist" }]} intro="Products you have saved. Add them to your cart or ask us for a quotation." />
      <div className="container-wide py-12">
        <WishlistView initialProducts={initialProducts} />
      </div>
    </>
  );
}
