import { describe, expect, it } from "vitest";
import { describeLegacyVariantLabel, euLastLengthCm, euToUk, euToUsMen, parseEuSize } from "@/lib/sizing/legacy";

/** The pre-chart footwear conversion. Kept only for old order lines and to prove the data migration kept the values. */
describe("legacy footwear conversion (Paris point → barleycorn definitions)", () => {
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

  it("parses plausible EU sizes and rejects others", () => {
    expect(parseEuSize("41")).toBe(41);
    expect(parseEuSize("41.5")).toBe(41.5);
    expect(parseEuSize("W32")).toBeNull();
    expect(parseEuSize("12")).toBeNull();
  });

  it("describes legacy order labels and leaves other labels unchanged", () => {
    expect(describeLegacyVariantLabel("EU 41")).toBe("EU 41 · UK 7.5 · US 8.5");
    expect(describeLegacyVariantLabel("Acid wash — W32")).toBe("Acid wash — W32");
  });
});
