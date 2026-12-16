import { describe, expect, it } from "vitest";
import { attributeTemplateFor, SEED_ATTRIBUTES } from "@/config/product-attributes";
import { catalogHref, parseCatalogParams } from "@/features/catalog/params";

describe("catalogue brand parameter", () => {
  it("accepts a slug and drops anything else", () => {
    expect(parseCatalogParams({ brand: "momin-esa" }).brand).toBe("momin-esa");
    expect(parseCatalogParams({ brand: "Momin Esa" }).brand).toBeUndefined();
    expect(parseCatalogParams({ brand: "x'; DROP TABLE" }).brand).toBeUndefined();
    expect(parseCatalogParams({}).brand).toBeUndefined();
  });
  it("round-trips through catalogHref together with the other filters", () => {
    const href = catalogHref("/shop/cosmetics", { brand: "momin-esa", inStock: true, sort: "price-asc", page: 2 });
    expect(href).toBe("/shop/cosmetics?sort=price-asc&stock=1&brand=momin-esa&page=2");
    const back = parseCatalogParams(Object.fromEntries(new URL(href, "http://x").searchParams));
    expect(back).toMatchObject({ brand: "momin-esa", inStock: true, sort: "price-asc", page: 2 });
  });
});

describe("product attribute templates", () => {
  it("offers seed details for the Cosmetics category or the Momin Esa brand only", () => {
    expect(attributeTemplateFor("cosmetics", undefined)).toBe(SEED_ATTRIBUTES);
    expect(attributeTemplateFor("formal-shoes", "momin-esa")).toBe(SEED_ATTRIBUTES);
    expect(attributeTemplateFor("denim", "momin-essa")).toBeNull();
    expect(attributeTemplateFor(undefined, undefined)).toBeNull();
  });
  it("suggests labels only — no values", () => {
    expect(SEED_ATTRIBUTES.labels).toContain("Germination");
    expect(Object.keys(SEED_ATTRIBUTES)).not.toContain("values");
  });
});
