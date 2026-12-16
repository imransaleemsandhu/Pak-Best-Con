import { describe, expect, it } from "vitest";
import { activeNavHref } from "@/components/layout/nav-active";
import type { NavDepartment } from "@/components/layout/nav-types";

const dept = (slug: string, children: string[] = []): NavDepartment => ({
  slug, name: slug, description: "", imagePath: null, children: children.map((c) => ({ slug: c, name: c })),
});
const DEPARTMENTS = [dept("chemicals", ["plant-growth-regulators"]), dept("shoes", ["formal-shoes"]), dept("cosmetics")];
const LINKS = ["/shop", "/divisions", "/shop/chemicals", "/shop/shoes", "/services", "/about", "/contact"];
const active = (path: string) => activeNavHref(path, DEPARTMENTS, LINKS);

describe("header active item", () => {
  it("lights only the department link on its category and sub-category pages", () => {
    expect(active("/shop/chemicals")).toBe("/shop/chemicals");
    expect(active("/shop/plant-growth-regulators")).toBe("/shop/chemicals");
    expect(active("/shop/formal-shoes")).toBe("/shop/shoes");
  });
  it("falls back to Shop for catalogue pages without their own link", () => {
    for (const p of ["/shop", "/shop/cosmetics", "/shop/unknown", "/brands/momin-esa", "/product/some-product"]) expect(active(p)).toBe("/shop");
  });
  it("maps companies and plain links, and nothing elsewhere", () => {
    expect(active("/divisions")).toBe("/divisions");
    expect(active("/divisions/maroosh-corporation")).toBe("/divisions");
    expect(active("/services")).toBe("/services");
    expect(active("/contact")).toBe("/contact");
    expect(active("/")).toBeNull();
    expect(active("/servicesx")).toBeNull();
    expect(active("/account")).toBeNull();
  });
});
