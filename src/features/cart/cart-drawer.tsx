"use client";

import Link from "next/link";
import { Dialog as D } from "radix-ui";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SheetContent } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/misc";
import { useSite } from "@/features/site/site-context";
import { WhatsAppButton } from "@/features/whatsapp/whatsapp-button";
import { formatPrice } from "@/lib/money";
import { cartEnquiryMessage } from "@/lib/whatsapp";
import { useCart } from "./cart-context";
import { CartLine } from "./cart-line";

export function CartDrawer() {
  const { cart, isOpen, setOpen } = useCart();
  const site = useSite();
  const empty = cart.lines.length === 0;
  const message = cartEnquiryMessage(
    cart.lines.map((l) => ({ productName: l.productName, sku: l.sku, variantLabel: l.size ? `Size ${l.size.selected}` : l.variantLabel, quantity: l.quantity, priceLabel: l.unitPriceMinor === null ? "price on request" : formatPrice(l.unitPriceMinor) })),
    `${site.siteUrl}/cart`,
    cart.subtotalMinor > 0 ? formatPrice(cart.subtotalMinor) : undefined,
  );
  return (
    <D.Root open={isOpen} onOpenChange={setOpen}>
      <SheetContent
        title={`Your cart${cart.itemCount ? ` (${cart.itemCount})` : ""}`}
        footer={
          !empty && (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted">Subtotal</span>
                <span className="font-display text-xl font-semibold text-ink tabular">{formatPrice(cart.subtotalMinor)}</span>
              </div>
              <p className="text-xs text-muted">Delivery is calculated at checkout.{cart.hasUnpricedItems && " Items priced on request are confirmed by quotation."}</p>
              <div className="grid grid-cols-2 gap-2">
                <Button asChild variant="secondary" onClick={() => setOpen(false)}>
                  <Link href="/cart">View cart</Link>
                </Button>
                <Button asChild onClick={() => setOpen(false)} aria-disabled={cart.hasIssues}>
                  <Link href="/checkout">Checkout</Link>
                </Button>
              </div>
              <WhatsAppButton message={message} label="Send cart on WhatsApp" enquiryType="QUOTE" variant="secondary" size="sm" block className="w-full" />
            </div>
          )
        }
      >
        {empty ? (
          <div className="p-5">
            <EmptyState
              icon={<ShoppingBag />}
              title="Your cart is empty"
              action={
                <Button asChild onClick={() => setOpen(false)}>
                  <Link href="/shop">Browse products</Link>
                </Button>
              }
            >
              Explore chemicals, padel rackets, footwear and more.
            </EmptyState>
          </div>
        ) : (
          <ul className="divide-y divide-line px-5">
            {cart.lines.map((l) => (
              <CartLine key={l.id} line={l} compact />
            ))}
          </ul>
        )}
      </SheetContent>
    </D.Root>
  );
}
