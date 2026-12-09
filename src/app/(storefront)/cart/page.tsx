import type { Metadata } from "next";
import { CartPageView } from "@/features/cart/cart-page-view";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default function CartPage() {
  return <CartPageView />;
}
