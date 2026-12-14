import { describe, expect, it } from "vitest";
import { COUNTRY_CODES, countryName, EU_MEMBER_STATES, isCountryCode } from "@/lib/customs/countries";
import { formatCode, hsCodeError, knownTariffLengths, normalizeCode, tariffCodeError } from "@/lib/customs/hs";
import { customsInputSchema, hsCheckSchema } from "@/lib/validation/customs";
import { checkHsSubheading, checkUkCommodity, parseHeading, parseSearch, searchUkTariff } from "@/services/customs/uk-trade-tariff";

describe("HS code validation (structure only)", () => {
  it("accepts 6-digit subheadings, with or without separators", () => {
    expect(hsCodeError("640399")).toBeNull();
    expect(hsCodeError("6403.99")).toBeNull();
    expect(hsCodeError("0409 00")).toBeNull(); // undivided heading → "00" subheading is valid
    expect(normalizeCode("6403.99.05-90")).toBe("6403990590");
  });
  it("rejects wrong lengths, letters and impossible chapters/headings", () => {
    expect(hsCodeError("6403")).toMatch(/exactly 6 digits/);
    expect(hsCodeError("64039905")).toMatch(/tariff codes/);
    expect(hsCodeError("64O399")).toMatch(/digits only/);
    expect(hsCodeError("000000")).toMatch(/Chapter 00/);
    expect(hsCodeError("980100")).toMatch(/Chapter 98/);
    expect(hsCodeError("770100")).toMatch(/reserved/);
    expect(hsCodeError("640099")).toMatch(/Headings start at 01/);
  });
  it("formats codes for display", () => {
    expect(formatCode("640399")).toBe("6403.99");
    expect(formatCode("6403990590")).toBe("6403.99.05.90");
  });
});

describe("country-specific tariff codes", () => {
  it("must extend the product's HS code", () => {
    expect(tariffCodeError("PK", "64039900", "640399")).toBeNull();
    expect(tariffCodeError("PK", "64039100", "640399")).toMatch(/must start with the product's HS code 640399/);
    expect(tariffCodeError("PK", "64039900", null)).toMatch(/HS code first/);
  });
  it("checks lengths only where the national structure is known — and they differ by country", () => {
    expect(tariffCodeError("PK", "6403990000", "640399")).toMatch(/PK tariff codes have 8 digits/);
    expect(tariffCodeError("US", "6403990000", "640399")).toBeNull();
    expect(tariffCodeError("US", "640399000", "640399")).toMatch(/8 or 10/);
    expect(tariffCodeError("GB", "6403990590", "640399")).toBeNull();
    expect(tariffCodeError("JP", "640399000", "640399")).toBeNull();
    expect(tariffCodeError("DE", "64039905", "640399")).toBeNull();
    expect(knownTariffLengths("FR")).toEqual([8, 10]);
    // Unknown structure: any 6–14 digit extension of the HS code.
    expect(knownTariffLengths("KE")).toBeNull();
    expect(tariffCodeError("KE", "6403990000", "640399")).toBeNull();
    expect(tariffCodeError("KE", "640399000000000", "640399")).toMatch(/6 to 14/);
  });
  it("rejects unknown countries", () => {
    expect(tariffCodeError("XX", "64039900", "640399")).toMatch(/valid country/);
    expect(tariffCodeError("EU", "64039900", "640399")).toMatch(/valid country/);
  });
});

describe("ISO 3166-1 country codes", () => {
  it("has the 249 officially assigned codes", () => {
    expect(COUNTRY_CODES).toHaveLength(249);
    expect(new Set(COUNTRY_CODES).size).toBe(249);
    for (const c of ["PK", "GB", "US", "DE", "CN", "AE"]) expect(isCountryCode(c)).toBe(true);
    for (const c of ["UK", "EU", "XX", "pk", ""]) expect(isCountryCode(c)).toBe(false);
    expect(EU_MEMBER_STATES).toHaveLength(27);
    expect(countryName("PK")).toBe("Pakistan");
  });
});

describe("customs input schema", () => {
  const base = { hsCode: "6403.99", originCountry: "PK", customsDescription: "Men's leather loafers", tariffCodes: [] };
  it("normalises codes and drops a manufacture country equal to the origin", () => {
    const out = customsInputSchema.parse({ ...base, manufactureCountry: "PK", tariffCodes: [{ countryCode: "us", code: "6403.99.60.75" }] });
    expect(out.hsCode).toBe("640399");
    expect(out.manufactureCountry).toBeNull();
    expect(out.tariffCodes[0]).toMatchObject({ countryCode: "US", code: "6403996075" });
  });
  it("refuses duplicate countries, non-matching extensions and invalid countries", () => {
    const r = customsInputSchema.safeParse({
      ...base,
      originCountry: "ZZ",
      tariffCodes: [
        { countryCode: "PK", code: "64039900" },
        { countryCode: "PK", code: "64039900" },
        { countryCode: "US", code: "4202210000" },
      ],
    });
    expect(r.success).toBe(false);
    const text = r.error!.issues.map((i) => i.message).join(" | ");
    expect(text).toMatch(/Choose a country/);
    expect(text).toMatch(/listed twice/);
    expect(text).toMatch(/must start with the product's HS code/);
  });
  it("allows an empty classification (product not yet classified)", () => {
    const out = customsInputSchema.parse({});
    expect(out).toMatchObject({ hsCode: null, originCountry: null, tariffCodes: [] });
  });
  it("validates the official-check input", () => {
    expect(hsCheckSchema.safeParse({ hsCode: "6403.99", gbCode: "6403990590" }).success).toBe(true);
    expect(hsCheckSchema.safeParse({ hsCode: "6403", gbCode: null }).success).toBe(false);
    expect(hsCheckSchema.safeParse({ hsCode: "640399", gbCode: "64039905" }).success).toBe(false);
  });
});

describe("UK Trade Tariff client (official source, parsed offline from recorded shapes)", () => {
  const searchBody = {
    data: {
      attributes: {
        goods_nomenclature_match: {
          commodities: [
            { _source: { goods_nomenclature_item_id: "4203210000", producline_suffix: "10", description: "Gloves, mittens and mitts", ancestor_descriptions: ["ARTICLES OF LEATHER"] } },
            { _source: { goods_nomenclature_item_id: "4203290000", producline_suffix: "80", description: "Other", ancestor_descriptions: ["ARTICLES OF LEATHER", "Gloves, mittens and mitts"] } },
            { _source: { goods_nomenclature_item_id: "4203290000", producline_suffix: "80", description: "Other" } },
          ],
        },
      },
    },
  };
  it("keeps only real code lines (suffix 80) and derives the HS6 from them", () => {
    expect(parseSearch(searchBody)).toEqual([{ hsCode: "420329", ukCode: "4203290000", description: "Other", path: ["ARTICLES OF LEATHER", "Gloves, mittens and mitts"] }]);
    expect(parseSearch({})).toEqual([]);
  });
  it("finds a subheading and its own description in a heading response", () => {
    const heading = {
      data: { attributes: { description: "Footwear … uppers of leather", declarable: false } },
      included: [
        { type: "commodity", attributes: { goods_nomenclature_item_id: "6403990000", producline_suffix: "80", description: "Other" } },
        { type: "commodity", attributes: { goods_nomenclature_item_id: "6403990590", producline_suffix: "80", description: "Other" } },
      ],
    };
    expect(parseHeading(heading, "640399")).toEqual({ exists: true, headingDescription: "Footwear … uppers of leather", subheadingDescription: "Other" });
    expect(parseHeading(heading, "640391").exists).toBe(false);
  });
  it("does not borrow a national line's text for an undivided heading (e.g. 0409 honey)", () => {
    const honey = {
      data: { attributes: { description: "Natural honey", declarable: false } },
      included: [
        { type: "commodity", attributes: { goods_nomenclature_item_id: "0409000010", producline_suffix: "80", description: "Mānuka honey" } },
        { type: "commodity", attributes: { goods_nomenclature_item_id: "0409000090", producline_suffix: "80", description: "Other" } },
      ],
    };
    expect(parseHeading(honey, "040900")).toEqual({ exists: true, headingDescription: "Natural honey", subheadingDescription: "Natural honey" });
  });
  it("reports an unreachable source instead of treating a code as valid", async () => {
    const down = async () => {
      throw new Error("network down");
    };
    expect(await checkHsSubheading("640399", down)).toEqual({ ok: false, reason: "unreachable" });
    expect(await searchUkTariff("loafers", down)).toEqual({ ok: false, reason: "unreachable" });
    const notFound = async () => new Response("", { status: 404 });
    expect(await checkHsSubheading("640399", notFound)).toEqual({ ok: false, reason: "not_found" });
    expect(await checkUkCommodity("6403999999", notFound)).toEqual({ ok: false, reason: "not_found" });
    const nonDeclarable = async () => Response.json({ data: { attributes: { declarable: false } } });
    expect(await checkUkCommodity("6403990000", nonDeclarable)).toEqual({ ok: false, reason: "not_found" });
  });
});
