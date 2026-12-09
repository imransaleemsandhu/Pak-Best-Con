import { describe, expect, it } from "vitest";
import { cartEnquiryMessage, normaliseWhatsAppNumber, productEnquiryMessage, whatsappUrl } from "@/lib/whatsapp";

describe("whatsapp click-to-chat", () => {
  it("normalises numbers to international digits and rejects junk", () => {
    expect(normaliseWhatsAppNumber("+92 300 1234567")).toBe("923001234567");
    expect(normaliseWhatsAppNumber("")).toBeNull();
    expect(normaliseWhatsAppNumber("abc")).toBeNull();
    expect(normaliseWhatsAppNumber(undefined)).toBeNull();
  });
  it("builds an encoded wa.me URL", () => {
    const url = whatsappUrl("923001234567", "Hello & welcome?");
    expect(url.startsWith("https://wa.me/923001234567?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1]!)).toBe("Hello & welcome?");
  });
  it("includes product, SKU, quantity, variant and link in product messages", () => {
    const msg = productEnquiryMessage({ productName: "Kidney Dish", sku: "SC-GI/380", quantity: 3, variantLabel: "6 inch", url: "https://pakbestcon.com/product/kidney-dish" });
    for (const part of ["Kidney Dish", "SC-GI/380", "3", "6 inch", "https://pakbestcon.com/product/kidney-dish"]) expect(msg).toContain(part);
  });
  it("lists every cart line with quantities", () => {
    const msg = cartEnquiryMessage(
      [
        { productName: "A", sku: "A-1", quantity: 2, variantLabel: "Standard" },
        { productName: "B", sku: "B-1", quantity: 1, variantLabel: "Large" },
      ],
      "https://pakbestcon.com",
    );
    expect(msg).toContain("A-1");
    expect(msg).toContain("B-1");
    expect(msg).toContain("A × 2");
    expect(msg).toContain("B (Large) × 1");
    expect(msg).toContain("https://pakbestcon.com");
  });
});
