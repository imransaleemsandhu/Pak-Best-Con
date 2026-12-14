import { describe, expect, it } from "vitest";
import { can, isStaffRole, PERMISSIONS } from "@/lib/permissions";
import { rateLimitLocal as rateLimit, resetRateLimits } from "@/lib/rate-limit";
import { canTransition, ORDER_TRANSITIONS, restocksOn } from "@/services/orders/status";

describe("order status machine", () => {
  it("allows only the documented transitions", () => {
    expect(canTransition("PENDING", "CONFIRMED")).toBe(true);
    expect(canTransition("PENDING", "SHIPPED")).toBe(false);
    expect(canTransition("DELIVERED", "PENDING")).toBe(false);
    expect(canTransition("SHIPPED", "CANCELLED")).toBe(false);
    expect(ORDER_TRANSITIONS.REFUNDED).toHaveLength(0);
  });
  it("restocks only when cancelling before shipment", () => {
    expect(restocksOn("PENDING", "CANCELLED")).toBe(true);
    expect(restocksOn("PROCESSING", "CANCELLED")).toBe(true);
    expect(restocksOn("DELIVERED", "REFUNDED")).toBe(false);
  });
});

describe("permissions", () => {
  it("gives admins everything and customers nothing", () => {
    for (const p of PERMISSIONS) {
      expect(can("ADMIN", p)).toBe(true);
      expect(can("CUSTOMER", p)).toBe(false);
    }
  });
  it("keeps staff away from settings, categories and customer account changes", () => {
    expect(can("STAFF", "orders:write")).toBe(true);
    expect(can("STAFF", "settings:write")).toBe(false);
    expect(can("STAFF", "categories:write")).toBe(false);
    expect(can("STAFF", "customers:write")).toBe(false);
    expect(isStaffRole("CUSTOMER")).toBe(false);
  });
  it("lets staff edit size charts and customs data but only admins approve them (separation of duties)", () => {
    expect(can("STAFF", "sizecharts:write")).toBe(true);
    expect(can("STAFF", "customs:write")).toBe(true);
    expect(can("STAFF", "sizecharts:approve")).toBe(false);
    expect(can("STAFF", "customs:approve")).toBe(false);
    expect(can("ADMIN", "sizecharts:approve")).toBe(true);
    expect(can("ADMIN", "customs:approve")).toBe(true);
    expect(can("CUSTOMER", "customs:write")).toBe(false);
  });
});

describe("rate limiter", () => {
  it("blocks after the limit within the window and reports retry time", () => {
    resetRateLimits();
    const key = `test:${Math.random()}`;
    for (let i = 0; i < 3; i++) expect(rateLimit(key, 3, 60_000).allowed).toBe(true);
    const blocked = rateLimit(key, 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});
