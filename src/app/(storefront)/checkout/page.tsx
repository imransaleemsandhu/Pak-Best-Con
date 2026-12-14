import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageBanner } from "@/components/layout/page-banner";
import { CheckoutForm } from "@/features/checkout/checkout-form";
import { getCustomerSession } from "@/lib/auth/session";
import { getDefaultAddress, getProfile } from "@/services/account";
import { getCart } from "@/services/cart";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const [cart, settings, user] = await Promise.all([getCart(), getSettings(), getCustomerSession()]);
  if (cart.lines.length === 0) redirect("/cart");
  const [profile, address] = user ? await Promise.all([getProfile(user.id), getDefaultAddress(user.id)]) : [null, null];
  const c = settings.commerce;

  return (
    <>
    <PageBanner
      title="Checkout"
      crumbs={[{ href: "/", label: "Home" }, { href: "/cart", label: "Cart" }, { href: "/checkout", label: "Checkout" }]}
      intro={
        user ? undefined : (
          <>
            Have an account?{" "}
            <Link href="/login?next=/checkout" className="font-semibold text-brand underline-offset-4 hover:underline">
              Sign in
            </Link>{" "}
            — or continue as a guest.
          </>
        )
      }
    />
    <div className="container-wide py-10 sm:py-14">
      <CheckoutForm
        signedIn={Boolean(user)}
        options={{
          codEnabled: c.codEnabled,
          bankTransferEnabled: c.bankTransferEnabled,
          quoteEnabled: c.quoteEnabled,
          bankTransferInstructions: c.bankTransferInstructions,
          deliveryFeeMinor: c.deliveryFeeMinor,
          freeDeliveryThresholdMinor: c.freeDeliveryThresholdMinor,
          deliveryFeeIsSample: c.deliveryFeeIsSample,
        }}
        prefill={{
          name: profile?.name,
          email: profile?.email,
          phone: profile?.profile?.phone ?? address?.phone ?? undefined,
          whatsapp: profile?.profile?.whatsapp ?? undefined,
          line1: address?.line1,
          line2: address?.line2 ?? undefined,
          city: address?.city,
          province: address?.province,
          postalCode: address?.postalCode ?? undefined,
        }}
      />
    </div>
    </>
  );
}
