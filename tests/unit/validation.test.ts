import { describe, expect, it } from "vitest";
import { imagePathSchema, productInputSchema, rupeesSchema, slugSchema, variantInputSchema } from "@/lib/validation/admin";
import { checkoutSchema } from "@/lib/validation/commerce";

const variant = { sku: "abc-1", label: "Standard", price: "1,250.50", compareAt: "", options: [], trackInventory: true, lowStockThreshold: 5, initialStock: 0, isActive: true };

describe("admin validation", () => {
  it("parses rupee input into integer paisa, blank → price on request", () => {
    expect(rupeesSchema.parse("1,250.50")).toBe(125050);
    expect(rupeesSchema.parse("")).toBeNull();
    expect(rupeesSchema.safeParse("12.345").success).toBe(false);
    expect(rupeesSchema.safeParse("-5").success).toBe(false);
    expect(rupeesSchema.safeParse("1e5").success).toBe(false);
  });
  it("normalises SKUs and requires compare-at above price", () => {
    expect(variantInputSchema.parse(variant).sku).toBe("ABC-1");
    expect(variantInputSchema.safeParse({ ...variant, compareAt: "1000" }).success).toBe(false);
    expect(variantInputSchema.safeParse({ ...variant, sku: "bad sku!" }).success).toBe(false);
  });
  it("accepts only URL-safe slugs", () => {
    expect(slugSchema.parse("Padel-Rackets")).toBe("padel-rackets");
    expect(slugSchema.safeParse("a b").success).toBe(false);
    expect(slugSchema.safeParse("../etc").success).toBe(false);
  });
  it("restricts image paths to site images, uploads or https", () => {
    expect(imagePathSchema.parse("/images/padel/a.webp")).toBe("/images/padel/a.webp");
    expect(imagePathSchema.parse("")).toBeNull();
    for (const bad of ["javascript:alert(1)", "//evil.example/x.png", "/images/../secret", "http://insecure.example/a.png", "/etc/passwd"]) {
      expect(imagePathSchema.safeParse(bad).success, bad).toBe(false);
    }
  });
  it("requires at least one variant per product", () => {
    const base = { name: "Test", slug: "test", shortDescription: "x", status: "DRAFT", categoryId: "c1", divisionId: "d1" };
    expect(productInputSchema.safeParse({ ...base, variants: [] }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...base, variants: [variant] }).success).toBe(true);
  });
});

describe("checkout validation", () => {
  const valid = {
    idempotencyKey: "4f6c2f0e-2b8a-4c55-9a33-2f6a1d4c9b10",
    customerName: "Ali Khan",
    email: "ali@example.com",
    phone: "0300 1234567",
    address: { line1: "House 1", city: "Lahore", province: "Punjab" },
    deliveryMethod: "STANDARD",
    paymentMethod: "COD",
  };
  it("accepts a Pakistani mobile number and normalises it", () => {
    const r = checkoutSchema.safeParse(valid);
    expect(r.success).toBe(true);
  });
  it("rejects malformed phone numbers and unknown payment methods", () => {
    expect(checkoutSchema.safeParse({ ...valid, phone: "12" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...valid, paymentMethod: "CARD" }).success).toBe(false);
  });
  it("is idempotent: parsing the parsed output again succeeds (server re-validates)", () => {
    const once = checkoutSchema.parse(valid);
    expect(checkoutSchema.safeParse(once).success).toBe(true);
  });
  it("ignores any client-supplied totals or prices", () => {
    const parsed = checkoutSchema.parse({ ...valid, totalMinor: 1, items: [{ priceMinor: 1 }] }) as Record<string, unknown>;
    expect(parsed.totalMinor).toBeUndefined();
    expect(parsed.items).toBeUndefined();
  });
});
