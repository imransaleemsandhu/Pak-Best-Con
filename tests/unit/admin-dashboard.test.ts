import { describe, expect, it } from "vitest";
import { breadcrumbsFor, isActive, parseSidebarCookie, serializeSidebarCookie, visibleGroups } from "@/components/admin/admin-nav";
import { niceTicks } from "@/components/admin/charts";
import { compactRupees } from "@/components/admin/dashboard-charts";
import { percentChange } from "@/services/admin/dashboard";
import { can, PERMISSIONS } from "@/lib/permissions";

describe("percentChange", () => {
  it("is signed and rounded to one decimal", () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(50, 100)).toBe(-50);
    expect(percentChange(1, 3)).toBe(-66.7);
    expect(percentChange(100, 100)).toBe(0);
  });
  it("is unavailable (null) without an earlier value — never an invented 100%", () => {
    expect(percentChange(100, 0)).toBeNull();
    expect(percentChange(null, 100)).toBeNull();
    expect(percentChange(100, null)).toBeNull();
  });
});

describe("niceTicks", () => {
  it("covers the maximum with clean steps from zero", () => {
    expect(niceTicks(100)).toEqual([0, 25, 50, 75, 100]);
    expect(niceTicks(130)).toEqual([0, 50, 100, 150]);
    const t = niceTicks(1_234_567);
    expect(t[0]).toBe(0);
    expect(t[t.length - 1]).toBeGreaterThanOrEqual(1_234_567);
  });
  it("keeps count axes whole and handles an empty series", () => {
    expect(niceTicks(2, 4, 1)).toEqual([0, 1, 2]);
    expect(niceTicks(0)).toEqual([0, 1]);
  });
});

describe("compactRupees", () => {
  it("formats minor units as compact rupees", () => {
    expect(compactRupees(0)).toBe("Rs 0");
    expect(compactRupees(500_00)).toBe("Rs 500");
    expect(compactRupees(12_500_00)).toBe("Rs 12.5K");
    expect(compactRupees(1_500_000_00)).toBe("Rs 1.5M");
  });
});

describe("admin navigation", () => {
  it("shows staff only the sections their role may open", () => {
    const staff = PERMISSIONS.filter((p) => can("STAFF", p));
    const admin = PERMISSIONS.filter((p) => can("ADMIN", p));
    const hrefs = (ps: typeof staff) => visibleGroups([...ps]).flatMap((g) => g.items.map((i) => i.href));
    for (const href of hrefs(staff)) expect(hrefs(admin)).toContain(href);
    expect(visibleGroups([]).length).toBe(0);
    expect(visibleGroups(["orders:read"]).flatMap((g) => g.items.map((i) => i.href))).toEqual(["/admin/orders"]);
  });
  it("marks the right item active (no prefix false-positives)", () => {
    expect(isActive("/admin", "/admin")).toBe(true);
    expect(isActive("/admin", "/admin/orders")).toBe(false);
    expect(isActive("/admin/products", "/admin/products/abc")).toBe(true);
    expect(isActive("/admin/products", "/admin/productsx")).toBe(false);
  });
  it("builds breadcrumbs without inventing record names", () => {
    expect(breadcrumbsFor("/admin").map((c) => c.label)).toEqual(["Dashboard"]);
    expect(breadcrumbsFor("/admin/orders").map((c) => c.label)).toEqual(["Dashboard", "Orders"]);
    expect(breadcrumbsFor("/admin/products/new").map((c) => c.label)).toEqual(["Dashboard", "Products", "New"]);
    expect(breadcrumbsFor("/admin/size-charts/xyz").map((c) => c.label)).toEqual(["Dashboard", "Size charts", "Details"]);
    expect(breadcrumbsFor("/admin/profile").map((c) => c.label)).toEqual(["Dashboard", "Profile"]);
  });
  it("round-trips the sidebar cookie and ignores unknown values", () => {
    const p = { collapsed: true, closedGroups: ["website", "admin"] };
    expect(parseSidebarCookie(serializeSidebarCookie(p))).toEqual(p);
    expect(parseSidebarCookie(undefined)).toEqual({ collapsed: false, closedGroups: [] });
    expect(parseSidebarCookie("x:evil,<script>,sales")).toEqual({ collapsed: false, closedGroups: ["sales"] });
  });
});
