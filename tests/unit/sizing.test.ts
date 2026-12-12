import { describe, expect, it } from "vitest";
import { convertShoeSize, describeVariantLabel, euLastLengthCm, euToUk, euToUsMen, formatShoeSize, isEuShoeSizing, parseEuSize, waistInchesToCm } from "@/lib/sizing";

describe("footwear size conversion (derived from Paris point and barleycorn definitions)", () => {
  it("computes the EU last length", () => {
    expect(euLastLengthCm(42)).toBe(28);
  });

  it.each([
    [38, 5, 6],
    [39, 5.5, 6.5],
    [40, 6.5, 7.5],
    [41, 7.5, 8.5],
    [42, 8, 9],
    [43, 9, 10],
    [44, 9.5, 10.5],
    [45, 10.5, 11.5],
  ])("EU %d → UK %d, US men's %d", (eu, uk, us) => {
    expect(euToUk(eu)).toBe(uk);
    expect(euToUsMen(eu)).toBe(us);
  });

  it("is monotonic across the adult range", () => {
    for (let eu = 35; eu < 50; eu++) expect(euToUk(eu + 1)).toBeGreaterThanOrEqual(euToUk(eu));
  });

  it("formats each system", () => {
    expect(formatShoeSize(41, "EU")).toBe("EU 41");
    expect(formatShoeSize(41, "UK")).toBe("UK 7.5");
    expect(formatShoeSize(42, "US")).toBe("US 9");
    expect(convertShoeSize(40, "EU")).toBe(40);
  });
});

describe("variant labels", () => {
  it("recognises EU footwear sizing only", () => {
    expect(isEuShoeSizing("Size (EU)")).toBe(true);
    expect(isEuShoeSizing("size (eu)")).toBe(true);
    expect(isEuShoeSizing("Size")).toBe(false);
    expect(isEuShoeSizing(null)).toBe(false);
  });

  it("parses plausible EU sizes and rejects others", () => {
    expect(parseEuSize("41")).toBe(41);
    expect(parseEuSize("41.5")).toBe(41.5);
    expect(parseEuSize("W32")).toBeNull();
    expect(parseEuSize("12")).toBeNull();
  });

  it("describes footwear labels in all systems and leaves other labels unchanged", () => {
    expect(describeVariantLabel("EU 41")).toBe("EU 41 · UK 7.5 · US 8.5");
    expect(describeVariantLabel("Acid wash — W32")).toBe("Acid wash — W32");
    expect(describeVariantLabel("Curved — 145 mm")).toBe("Curved — 145 mm");
  });
});

describe("denim waist", () => {
  it("converts inches to centimetres", () => {
    expect(waistInchesToCm(30)).toBe(76);
    expect(waistInchesToCm(32)).toBe(81);
    expect(waistInchesToCm(36)).toBe(91);
  });
});
