"use client";

import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageBanner } from "@/components/layout/page-banner";
import { EmptyState } from "@/components/ui/misc";
import { useSite } from "@/features/site/site-context";
import { WhatsAppButton } from "@/features/whatsapp/whatsapp-button";
import { formatPrice } from "@/lib/money";
import { cartEnquiryMessage } from "@/lib/whatsapp";
import { useCart } from "./cart-context";
import { CartLine } from "./cart-line";

const CRUMBS = [
  { href: "/", label: "Home" },
  { href: "/cart", label: "Cart" },
];

/** Full cart page. Reads the same server-calculated cart state as the drawer. */
export function CartPageView() {
  const { cart } = useCart();
  const site = useSite();
  if (cart.lines.length === 0) {
    return (
      <>
      <PageBanner title="Your cart" crumbs={CRUMBS} />
      <div className="container-page py-16">
        <EmptyState
          icon={<ShoppingBag />}
          title="Your cart is empty"
          action={
            <Button asChild>
              <Link href="/shop">
                Browse products <ArrowRight />
              </Link>
            </Button>
          }
        >
          Add products to order online, or collect items for a quotation request.
        </EmptyState>
      </div>
      </>
    );
  }
  const blocked = cart.lines.some((l) => l.issue === "UNAVAILABLE" || l.issue === "INSUFFICIENT_STOCK");
  const message = cartEnquiryMessage(
    cart.lines.map((l) => ({ productName: l.productName, sku: l.sku, variantLabel: l.size ? `Size ${l.size.selected}` : l.variantLabel, quantity: l.quantity, priceLabel: l.unitPriceMinor === null ? "price on request" : formatPrice(l.unitPriceMinor) })),
    `${site.siteUrl}/cart`,
    cart.subtotalMinor > 0 ? formatPrice(cart.subtotalMinor) : undefined,
  );
  return (
    <>
    <PageBanner title="Your cart" crumbs={CRUMBS} />
    <div className="container-wide py-[clamp(2.5rem,6vw,4.5rem)]">
      <div className="grid items-start gap-11 lg:grid-cols-[1fr_25rem]">
        <ul className="divide-y divide-line border-y border-line" aria-label="Cart items">
          {cart.lines.map((l) => (
            <CartLine key={l.id} line={l} />
          ))}
        </ul>
        <aside className="lg:sticky lg:top-[calc(var(--header-h)+1.25rem)]">
          <div className="bg-tile p-8">
            <h2 className="text-[1.375rem] font-semibold">Order summary</h2>
            <dl className="mt-4 space-y-3.5">
              <div className="flex justify-between">
                <dt className="text-muted">Items</dt>
                <dd className="tabular">{cart.itemCount}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-line-strong pt-3.5 text-[1.375rem] font-semibold text-ink">
                <dt>Subtotal</dt>
                <dd className="tabular">{formatPrice(cart.subtotalMinor)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-muted">Delivery is calculated at checkout.{cart.hasUnpricedItems && " Items priced on request are confirmed by quotation."}</p>
            {blocked ? (
              <p className="mt-5 text-sm font-medium text-danger">Please resolve the highlighted items before checking out.</p>
            ) : (
              <Button asChild size="lg" block className="mt-5">
                <Link href="/checkout">
                  {cart.hasUnpricedItems ? "Continue to quotation" : "Proceed to checkout"} <ArrowRight />
                </Link>
              </Button>
            )}
            <div className="mt-3">
              <WhatsAppButton message={message} label="Send cart on WhatsApp" enquiryType="QUOTE" variant="secondary" className="w-full [&>a]:w-full" block showDisclaimer />
            </div>
            <Link href="/shop" className="link-ul mx-auto mt-4 block w-fit text-sm font-semibold text-ink">
              Continue shopping
            </Link>
          </div>
        </aside>
      </div>
    </div>
    </>
  );
}
