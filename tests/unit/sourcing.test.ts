import { describe, expect, it } from "vitest";
import { describeServiceFee, formatServiceFee, SERVICE_OFFERS } from "@/config/services";
import { sourcingRequestSchema } from "@/lib/validation/sourcing";

const valid = { need: "industrial-product", description: "Stainless steel valves, DN50 PN16.", destinationCountry: "CH", name: "Buyer Name", email: "buyer@example.com" };

describe("service fee schedule", () => {
  it("formats the owner's fees in US dollars and percent", () => {
    expect(SERVICE_OFFERS.map((s) => formatServiceFee(s.fee))).toEqual(["$75", "$150–250", "$250–500", "$500–1,000", "3–7%"]);
  });
  it("gives screen readers a spoken range", () => {
    expect(describeServiceFee({ kind: "usd", min: 50_000, max: 100_000 })).toBe("500 to 1,000 US dollars");
    expect(describeServiceFee({ kind: "percent", min: 3, max: 7 })).toBe("3 to 7 percent");
  });
});

describe("sourcingRequestSchema", () => {
  it("accepts a complete requirement and an international phone", () => {
    const r = sourcingRequestSchema.safeParse({ ...valid, email: "", phone: "+41 44 123 45 67", quantity: "500 pieces", service: "product-sourcing" });
    expect(r.success).toBe(true);
    expect(r.data?.phone).toBe("+41441234567");
    expect(r.data?.email).toBeUndefined();
  });
  it("rejects unknown countries, requirement types and services", () => {
    expect(sourcingRequestSchema.safeParse({ ...valid, destinationCountry: "XX" }).success).toBe(false);
    expect(sourcingRequestSchema.safeParse({ ...valid, need: "weapons" }).success).toBe(false);
    expect(sourcingRequestSchema.safeParse({ ...valid, service: "free-money" }).success).toBe(false);
  });
  it("needs an e-mail or a phone, and catches the honeypot", () => {
    expect(sourcingRequestSchema.safeParse({ ...valid, email: "" }).success).toBe(false);
    expect(sourcingRequestSchema.safeParse({ ...valid, website: "spam" }).success).toBe(false);
  });
});
