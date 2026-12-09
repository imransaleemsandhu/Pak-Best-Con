import type { Metadata } from "next";
import { ProsePage } from "@/components/layout/prose-page";
import { SampleNotice } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Terms of sale", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <ProsePage title="Terms of sale" href="/terms">
      <SampleNotice>Draft terms — to be reviewed and approved by PakBestCon before launch.</SampleNotice>
      <h2>Orders</h2>
      <p>Placing an order on this website is an offer to buy. An order is accepted only when our team confirms it with you. We may decline or cancel an order, for example if an item is unavailable or a price was listed in error; any payment received for a cancelled order is refunded.</p>
      <h2>Prices</h2>
      <p>Prices are in Pakistani Rupees (PKR). Prices labelled “illustrative” and items “priced on request” are confirmed by quotation before the order is accepted. Delivery charges are shown at checkout; freight for bulk orders is quoted separately.</p>
      <h2>Payment</h2>
      <p>Available options are shown at checkout (cash on delivery, bank transfer, or a quotation request). No card payment is taken on this website.</p>
      <h2>Product information</h2>
      <p>We describe products as accurately as we can. Technical documents for chemical products are supplied on request; always follow product labels and professional advice when using them.</p>
      <h2>WhatsApp</h2>
      <p>Opening a WhatsApp chat from this website does not place or confirm an order. Our team confirms orders and quotations separately.</p>
    </ProsePage>
  );
}
