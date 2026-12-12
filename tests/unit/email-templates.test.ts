import { describe, expect, it } from "vitest";
import { orderConfirmationEmail, orderStatusEmail } from "@/lib/email-templates/orders";

const confirmation = () =>
  orderConfirmationEmail({
    customerName: "Ali <script>alert(1)</script>",
    orderNumber: "PBC-261212-ABCDE",
    lines: [{ name: "Leather Tassel Loafers — Black", detail: "EU 41 · UK 7.5 · US 8.5", quantity: 1, amount: "Rs 12,500" }],
    totals: [
      { label: "Subtotal", value: "Rs 12,500" },
      { label: "Total", value: "Rs 12,750", strong: true },
    ],
    meta: [{ label: "Payment", value: "Cash on delivery" }],
    link: "https://example.com/order/PBC-261212-ABCDE?t=a&b",
  });

describe("order e-mail templates", () => {
  it("escapes customer-supplied text in the HTML part", () => {
    const { html } = confirmation();
    expect(html).not.toContain("<script>");
    expect(html).toContain("Ali &lt;script&gt;");
    expect(html).toContain("?t=a&amp;b");
  });

  it("carries the same essentials in the plain-text part", () => {
    const { subject, text } = confirmation();
    expect(subject).toBe("PakBestCon order PBC-261212-ABCDE received");
    expect(text).toContain("Leather Tassel Loafers — Black (EU 41 · UK 7.5 · US 8.5) × 1: Rs 12,500");
    expect(text).toContain("Total: Rs 12,750");
    expect(text).toContain("View your order: https://example.com/order/PBC-261212-ABCDE?t=a&b");
  });

  it("status e-mail: link for registered customers, guidance for guests, note and tracking when given", () => {
    const base = { customerName: "Sara", orderNumber: "PBC-1", statusLabel: "Shipped", message: "Your order has been dispatched." };
    const member = orderStatusEmail({ ...base, link: "https://example.com/account/orders/PBC-1", note: "Fragile <b>", tracking: "TCS 123" });
    expect(member.subject).toBe("PakBestCon order PBC-1: Shipped");
    expect(member.html).toContain("https://example.com/account/orders/PBC-1");
    expect(member.html).toContain("Fragile &lt;b&gt;");
    expect(member.text).toContain("Tracking: TCS 123");

    const guest = orderStatusEmail({ ...base, link: null });
    expect(guest.text).toContain("Follow your order with the link in your order confirmation e-mail.");
    expect(guest.html).not.toContain("/account/orders/");
  });
});
