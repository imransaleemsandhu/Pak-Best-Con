import { describe, expect, it } from "vitest";
import { discountPercent, formatPrice, multiply, sum, toMajorString, toMinor } from "@/lib/money";

describe("money (integer minor units)", () => {
  it("converts rupees to paisa without floating-point drift", () => {
    expect(toMinor("1250.50")).toBe(125050);
    expect(toMinor("0.1")).toBe(10);
    expect(toMinor(19.99)).toBe(1999);
    expect(toMinor("1000")).toBe(100000);
  });
  it("formats back to a plain rupee string", () => {
    expect(toMajorString(125050)).toBe("1250.50");
    expect(toMajorString(100000)).toBe("1000");
  });
  it("formats PKR for display", () => {
    expect(formatPrice(130000)).toMatch(/Rs\s?1,300/);
    expect(formatPrice(null)).toMatch(/request/i);
  });
  it("multiplies and sums integers only", () => {
    expect(multiply(1999, 3)).toBe(5997);
    expect(sum([10, 20, 30])).toBe(60);
    expect(() => multiply(10.5, 2)).toThrow();
  });
  it("computes discount percentages only for real reductions", () => {
    expect(discountPercent(8000, 10000)).toBe(20);
    expect(discountPercent(10000, 8000)).toBeNull();
    expect(discountPercent(10000, null)).toBeNull();
  });
});
