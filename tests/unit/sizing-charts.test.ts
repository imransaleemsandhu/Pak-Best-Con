import { describe, expect, it } from "vitest";
import { CATEGORY_RULES, chartAudienceTitle, SIZE_SYSTEMS } from "@/lib/sizing/catalog";
import { countrySizeSystem, describeSize, equivalents, labelFor, resolveSizeSystem, validateChart, type ChartData, type SizeSnapshot } from "@/lib/sizing/chart";
import { orderLineDetail } from "@/lib/sizing/order-line";
import { offeredSystems, validateProductSizing, type ProductSizingInput } from "@/lib/sizing/product";
import { formatRange, fromMm, mmToCm, mmToIn, parseRangeToMm, toMm } from "@/lib/sizing/units";
import { sizeChartInputSchema } from "@/lib/validation/sizing";

// Test fixtures. The numbers are illustrative only — real charts come from an approved source.
const mensShirts: ChartData = {
  name: "Men's shirts (test)",
  category: "CLOTHING",
  audience: "MEN",
  systems: ["INT", "UK", "US", "EU"],
  primarySystem: "INT",
  measurementKeys: ["chest", "waist"],
  source: "Test fixture",
  rows: [
    { labels: { INT: "S", UK: "36", US: "36", EU: "46" }, measurements: { chest: { minMm: 910, maxMm: 960 } } },
    { labels: { INT: "M", UK: "38–40", US: "38–40", EU: "48–50" }, measurements: { chest: { minMm: 970, maxMm: 1020 } } },
    { labels: { INT: "L", UK: "42", US: "42", EU: "52" }, measurements: { chest: { minMm: 1030, maxMm: 1080 } } },
  ],
};
const womensClothing: ChartData = {
  ...mensShirts,
  name: "Women's tops (test)",
  audience: "WOMEN",
  measurementKeys: ["bust", "waist", "hip"],
  rows: [
    { labels: { INT: "S", UK: "8", US: "4", EU: "36" }, measurements: { bust: { minMm: 820, maxMm: 860 } } },
    { labels: { INT: "M", UK: "10–12", US: "6–8", EU: "38–40" }, measurements: { bust: { minMm: 870, maxMm: 920 } } },
  ],
};
const footwear = (audience: "MEN" | "WOMEN", us: string[]): ChartData => ({
  name: `${audience} footwear (test)`,
  category: "FOOTWEAR",
  audience,
  systems: ["EU", "UK", "US"],
  primarySystem: "EU",
  measurementKeys: ["footLength"],
  source: "Test fixture",
  rows: ["39", "40", "41"].map((eu, i) => ({ labels: { EU: eu, UK: String(6 + i), US: us[i] }, measurements: { footLength: { minMm: 250 + i * 7, maxMm: 250 + i * 7 } } })),
});
const kids: ChartData = {
  name: "Children's clothing (test)",
  category: "CHILDRENS_CLOTHING",
  audience: "CHILDREN",
  systems: ["AGE", "EU", "UK"],
  primarySystem: "AGE",
  measurementKeys: ["height"],
  source: "Test fixture",
  rows: [
    { labels: { AGE: "4–5 Y", EU: "110", UK: "4–5" }, measurements: { height: { minMm: 1040, maxMm: 1100 } } },
    { labels: { AGE: "5–6 Y", EU: "116", UK: "5–6" }, measurements: { height: { minMm: 1100, maxMm: 1160 } } },
  ],
};

const messages = (c: ChartData, opts?: { forApproval?: boolean }) => validateChart(c, opts).errors.map((e) => e.message);

describe("size chart rules", () => {
  it("accepts well-formed clothing, footwear and children's charts", () => {
    for (const c of [mensShirts, womensClothing, footwear("MEN", ["7", "8", "9"]), footwear("WOMEN", ["8.5", "9.5", "10.5"]), kids]) {
      expect(validateChart(c).errors).toEqual([]);
    }
  });

  it("never lets clothing and footwear share measurements", () => {
    expect(messages({ ...mensShirts, measurementKeys: ["chest", "footLength"] }).join()).toMatch(/not a clothing measurement/);
    expect(messages({ ...footwear("MEN", ["7", "8", "9"]), measurementKeys: ["chest"] }).join()).toMatch(/not a footwear measurement/);
  });

  it("rejects a unisex US footwear chart — US men's and women's scales differ", () => {
    expect(messages({ ...footwear("MEN", ["7", "8", "9"]), audience: "UNISEX" }).join()).toMatch(/differ for men and women/);
    // Without a US column a unisex footwear chart is fine.
    expect(messages({ ...footwear("MEN", ["7", "8", "9"]), audience: "UNISEX", systems: ["EU", "UK"], rows: [{ labels: { EU: "40", UK: "6.5" }, measurements: {} }] })).toEqual([]);
  });

  it("keeps adult and children's audiences and the AGE system apart", () => {
    expect(messages({ ...kids, audience: "MEN" }).join()).toMatch(/audience/);
    expect(messages({ ...mensShirts, audience: "GIRLS" }).join()).toMatch(/audience/);
    expect(messages({ ...mensShirts, systems: ["INT", "AGE"] }).join()).toMatch(/not used for clothing/);
    expect(CATEGORY_RULES.CLOTHING.systems).not.toContain("AGE");
    expect(CATEGORY_RULES.CHILDRENS_CLOTHING.systems).toContain("AGE");
  });

  it("requires a unique primary label on every size and only warns on duplicate secondary labels", () => {
    const missing = { ...mensShirts, rows: [...mensShirts.rows, { labels: { UK: "44" }, measurements: {} }] };
    expect(messages(missing).join()).toMatch(/needs a INT label/);
    const dupPrimary = { ...mensShirts, rows: [...mensShirts.rows, { labels: { INT: "m" }, measurements: {} }] };
    expect(messages(dupPrimary).join()).toMatch(/primary labels must be unique/);
    const dupSecondary = { ...mensShirts, rows: [...mensShirts.rows, { labels: { INT: "XL", UK: "42" }, measurements: {} }] };
    const r = validateChart(dupSecondary);
    expect(r.errors).toEqual([]);
    expect(r.warnings[0]?.message).toMatch(/UK 42 appears for sizes 3 and 4/);
  });

  it("rejects labels for systems outside the chart and invalid measurements", () => {
    expect(messages({ ...mensShirts, rows: [{ labels: { INT: "S", JP: "M" }, measurements: {} }] }).join()).toMatch(/JP is not a system/);
    expect(messages({ ...mensShirts, rows: [{ labels: { INT: "S" }, measurements: { chest: { minMm: 1000, maxMm: 900 } } }] }).join()).toMatch(/positive measurement/);
    expect(messages({ ...mensShirts, rows: [{ labels: { INT: "S" }, measurements: { hip: { minMm: 900, maxMm: 900 } } }] }).join()).toMatch(/hip is not a measurement/);
  });

  it("requires a primary system inside the chart and a source for approval", () => {
    expect(messages({ ...mensShirts, primarySystem: "JP" }).join()).toMatch(/primary system/);
    expect(messages({ ...mensShirts, source: null })).toEqual([]);
    expect(messages({ ...mensShirts, source: " " }, { forApproval: true }).join()).toMatch(/Record where this chart comes from/);
  });
});

describe("chart-based conversion", () => {
  it("clothing: shows a size in each system from its own row, never a formula", () => {
    const m = mensShirts.rows[1]!;
    expect(labelFor(m, "UK")).toBe("38–40");
    expect(equivalents(m, mensShirts.systems, "UK")).toEqual([
      { system: "INT", label: "M" },
      { system: "US", label: "38–40" },
      { system: "EU", label: "48–50" },
    ]);
  });

  it("men's and women's charts give different results for the same EU size", () => {
    const men = footwear("MEN", ["7", "8", "9"]);
    const women = footwear("WOMEN", ["8.5", "9.5", "10.5"]);
    expect(labelFor(men.rows[1]!, "US")).toBe("8");
    expect(labelFor(women.rows[1]!, "US")).toBe("9.5");
    expect(men.rows[1]!.labels.EU).toBe(women.rows[1]!.labels.EU);
  });

  it("women's clothing uses its own chart (UK 10–12 = US 6–8 here, not the men's numbers)", () => {
    expect(equivalents(womensClothing.rows[1]!, womensClothing.systems, "INT")).toEqual([
      { system: "UK", label: "10–12" },
      { system: "US", label: "6–8" },
      { system: "EU", label: "38–40" },
    ]);
  });

  it("children's sizes convert by age/height rows", () => {
    expect(equivalents(kids.rows[0]!, kids.systems, "AGE")).toEqual([
      { system: "EU", label: "110" },
      { system: "UK", label: "4–5" },
    ]);
  });

  it("a blank value is reported as missing, never guessed", () => {
    expect(labelFor({ labels: { INT: "S" } }, "UK")).toBeNull();
    expect(equivalents({ labels: { INT: "S" } }, ["INT", "UK"], "INT")).toEqual([]);
  });

  it("offers a product only the systems it selected, in chart order", () => {
    expect(offeredSystems(["INT", "UK", "US", "EU"], [])).toEqual(["INT", "UK", "US", "EU"]);
    expect(offeredSystems(["INT", "UK", "US", "EU"], ["US", "UK"])).toEqual(["UK", "US"]);
  });

  it("titles charts for shoppers", () => {
    expect(chartAudienceTitle("FOOTWEAR", "WOMEN")).toBe("Women's footwear");
    expect(chartAudienceTitle("CHILDRENS_CLOTHING", "GIRLS")).toBe("Girls' clothing");
  });
});

describe("default size system", () => {
  const offered = ["INT", "UK", "US", "EU"] as const;
  it("uses the shopper's explicit choice first", () => {
    expect(resolveSizeSystem({ stored: "US", country: "GB", offered: [...offered], primary: "INT" })).toBe("US");
  });
  it("uses the country hint: UK delivery → UK, US → US, EU countries → EU", () => {
    expect(resolveSizeSystem({ country: "GB", offered: [...offered], primary: "INT" })).toBe("UK");
    expect(resolveSizeSystem({ country: "us", offered: [...offered], primary: "INT" })).toBe("US");
    expect(resolveSizeSystem({ country: "DE", offered: [...offered], primary: "INT" })).toBe("EU");
  });
  it("falls back to International, then the primary system, for other countries", () => {
    expect(resolveSizeSystem({ country: "PK", offered: [...offered], primary: "EU" })).toBe("INT");
    expect(resolveSizeSystem({ country: "PK", offered: ["EU", "UK", "US"], primary: "EU" })).toBe("EU");
  });
  it("ignores stored or hinted systems the product does not offer", () => {
    expect(resolveSizeSystem({ stored: "JP", country: "US", offered: ["EU", "UK"], primary: "EU" })).toBe("EU");
    expect(resolveSizeSystem({ stored: "not-a-system", offered: ["EU"], primary: "EU" })).toBe("EU");
  });
  it("maps only countries with a clear convention", () => {
    expect(countrySizeSystem("FR")).toBe("EU");
    expect(countrySizeSystem("AU")).toBe("AU");
    expect(countrySizeSystem("PK")).toBeNull();
    expect(countrySizeSystem(null)).toBeNull();
  });
});

describe("measurement units", () => {
  it("converts between millimetres, centimetres and inches", () => {
    expect(mmToCm(965)).toBe(96.5);
    expect(mmToIn(254)).toBe(10);
    expect(mmToIn(965)).toBe(38);
    expect(toMm(38, "in")).toBe(965);
    expect(toMm(96.5, "cm")).toBe(965);
    expect(fromMm(1000, "cm")).toBe(100);
  });
  it("round-trips ranges in both units", () => {
    expect(formatRange(910, 960, "cm")).toBe("91–96");
    expect(formatRange(910, 910, "cm")).toBe("91");
    expect(formatRange(965, 1016, "in")).toBe("38–40");
    expect(parseRangeToMm("91-96", "cm")).toEqual({ minMm: 910, maxMm: 960 });
    expect(parseRangeToMm("38 – 40", "in")).toEqual({ minMm: 965, maxMm: 1016 });
    expect(parseRangeToMm("96,5", "cm")).toEqual({ minMm: 965, maxMm: 965 });
  });
  it("rejects reversed, zero, negative and malformed values", () => {
    for (const bad of ["101-96", "0", "-5", "abc", "1-2-3", "99999"]) expect(parseRangeToMm(bad, "cm")).toBeNull();
  });
});

describe("size chart input schema", () => {
  it("converts staff input in inches to canonical millimetres", () => {
    const out = sizeChartInputSchema.parse({
      name: "Test", category: "CLOTHING", audience: "MEN", systems: ["INT", "UK"], primarySystem: "INT", measurementKeys: ["chest"], unit: "in",
      rows: [{ labels: { INT: "M", UK: "40" }, measurements: { chest: "38-40" } }],
    });
    expect(out.rows[0]!.measurements.chest).toEqual({ minMm: 965, maxMm: 1016 });
  });
  it("reports unreadable measurements and rule violations", () => {
    const r = sizeChartInputSchema.safeParse({
      name: "Test", category: "FOOTWEAR", audience: "UNISEX", systems: ["EU", "US"], primarySystem: "EU", measurementKeys: ["footLength"],
      rows: [{ labels: { EU: "40" }, measurements: { footLength: "long" } }],
    });
    expect(r.success).toBe(false);
    const text = r.error!.issues.map((i) => i.message).join(" | ");
    expect(text).toMatch(/not a measurement/);
    expect(text).toMatch(/differ for men and women/);
  });
  it("rejects unknown size systems", () => {
    expect(sizeChartInputSchema.safeParse({ name: "Test", category: "CLOTHING", audience: "MEN", systems: ["XX"], primarySystem: "XX", rows: [] }).success).toBe(false);
    expect(SIZE_SYSTEMS).toEqual(["INT", "UK", "US", "EU", "AU", "JP", "CN", "AGE"]);
  });
});

describe("product variant sizing rules", () => {
  const chart = { id: "c1", status: "APPROVED", systems: ["INT", "UK", "US"] as const, rowIds: new Set(["r1", "r2"]) };
  const base = (over: Partial<ProductSizingInput> = {}): ProductSizingInput => ({
    chart: { ...chart, systems: [...chart.systems] },
    sizeSystems: [],
    variants: [
      { sku: "A-S", sizeChartRowId: "r1", options: { colour: "Black" }, isActive: true },
      { sku: "A-M", sizeChartRowId: "r2", options: { colour: "Black" }, isActive: true },
    ],
    ...over,
  });
  it("accepts variants mapped to rows of the product's chart", () => {
    expect(validateProductSizing(base())).toEqual([]);
  });
  it("requires every variant to have a size from that chart", () => {
    expect(validateProductSizing(base({ variants: [{ sku: "A", sizeChartRowId: null, options: {}, isActive: true }] })).join()).toMatch(/Choose a size/);
    expect(validateProductSizing(base({ variants: [{ sku: "A", sizeChartRowId: "other", options: {}, isActive: true }] })).join()).toMatch(/not in the selected size chart/);
  });
  it("reserves the size attribute and rejects systems the chart lacks", () => {
    expect(validateProductSizing(base({ variants: [{ sku: "A", sizeChartRowId: "r1", options: { Size: "M" }, isActive: true }] })).join()).toMatch(/remove the “size” attribute/);
    expect(validateProductSizing(base({ sizeSystems: ["EU"] })).join()).toMatch(/no EU sizes/);
  });
  it("rejects duplicate combinations and missing attributes", () => {
    const dup = base({ variants: [{ sku: "A", sizeChartRowId: "r1", options: { colour: "Black" }, isActive: true }, { sku: "B", sizeChartRowId: "r1", options: { colour: "black" }, isActive: true }] });
    expect(validateProductSizing(dup).join()).toMatch(/same size and attributes/);
    const missing = base({ variants: [{ sku: "A", sizeChartRowId: "r1", options: { colour: "Black" }, isActive: true }, { sku: "B", sizeChartRowId: "r2", options: {}, isActive: true }] });
    expect(validateProductSizing(missing).join()).toMatch(/different attributes/);
  });
  it("an inactive duplicate does not block (disabled sizes stay in history)", () => {
    const v = base({ variants: [{ sku: "A", sizeChartRowId: "r1", options: {}, isActive: true }, { sku: "B", sizeChartRowId: "r1", options: {}, isActive: false }] });
    expect(validateProductSizing(v)).toEqual([]);
  });
  it("unsized products may not carry sizes or systems; archived charts are refused", () => {
    expect(validateProductSizing({ chart: null, sizeSystems: ["UK"], variants: [] }).join()).toMatch(/Choose a size chart/);
    expect(validateProductSizing({ chart: null, sizeSystems: [], variants: [{ sku: "A", sizeChartRowId: "r1", options: {}, isActive: true }] }).join()).toMatch(/no size chart/);
    expect(validateProductSizing(base({ chart: { ...chart, systems: [...chart.systems], status: "ARCHIVED" } })).join()).toMatch(/archived/);
  });
});

describe("order line snapshots", () => {
  const snap: SizeSnapshot = {
    v: 1, chartId: "c", chartName: "Men's shirts", category: "CLOTHING", audience: "MEN", chartStatus: "APPROVED", primarySystem: "INT",
    systems: ["INT", "UK", "US"], rowId: "r", labels: { INT: "L", UK: "42", US: "M" }, measurementsMm: { chest: [1030, 1080] }, selectedSystem: "UK", selectedLabel: "42",
  };
  it("describes the purchased size with its equivalents", () => {
    expect(describeSize(snap)).toEqual({ selected: "UK 42", equivalents: "INT L · US M" });
    expect(orderLineDetail({ variantLabel: "INT L", sizeSnapshot: snap })).toBe("Size UK 42 (equivalent INT L · US M)");
    expect(orderLineDetail({ variantLabel: "Navy", sizeSnapshot: snap })).toBe("Navy · Size UK 42 (equivalent INT L · US M)");
  });
  it("shows no conversions for a size bought from a draft chart", () => {
    expect(describeSize({ ...snap, chartStatus: "DRAFT", selectedSystem: "INT", selectedLabel: "L" })).toEqual({ selected: "INT L", equivalents: "" });
  });
  it("keeps legacy lines (no snapshot) as they were sold", () => {
    expect(orderLineDetail({ variantLabel: "EU 41", sizeSnapshot: null })).toBe("EU 41 · UK 7.5 · US 8.5");
    expect(orderLineDetail({ variantLabel: "Standard", sizeSnapshot: null })).toBeNull();
    expect(orderLineDetail({ variantLabel: "1 litre" })).toBe("1 litre");
  });
});

describe("size chart editor unit handling", () => {
  it("converts typed measurements between units and leaves non-measurements alone", async () => {
    const { convertMeasurementText, convertRows } = await import("@/lib/sizing/form");
    expect(convertMeasurementText("91-96", "cm", "in")).toBe("35.8–37.8");
    expect(convertMeasurementText("abc", "cm", "in")).toBe("abc");
    expect(convertRows([{ id: "a", measurements: { chest: "91" } }], "cm", "in")[0]!.measurements).toEqual({ chest: "35.8" });
  });
  it("submitting after only viewing inches sends the original centimetres (no rounding, no lost approval)", async () => {
    const { convertRows, rowsForSubmit } = await import("@/lib/sizing/form");
    const base = { unit: "cm" as const, rows: [{ id: "a", labels: { INT: "S" }, measurements: { chest: "91–96" } }] };
    const shown = convertRows(base.rows, "cm", "in");
    expect(rowsForSubmit(shown, "in", base)[0]!.measurements).toEqual({ chest: "91–96" });
    // An edited value is converted exactly; a new row too.
    const edited = [{ ...shown[0]!, measurements: { chest: "36-38" } }, { labels: { INT: "M" }, measurements: { chest: "40" } }];
    expect(rowsForSubmit(edited, "in", base).map((r) => r.measurements)).toEqual([{ chest: "91.4–96.5" }, { chest: "101.6" }]);
  });
});
