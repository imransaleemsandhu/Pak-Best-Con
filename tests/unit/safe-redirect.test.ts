import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/safe-redirect";

describe("safeRedirectPath", () => {
  it.each(["/account", "/account/orders?page=2", "/product/x#reviews", "/shop/padel"])("keeps same-origin path %s", (p) => {
    expect(safeRedirectPath(p, "/fallback")).toBe(p);
  });

  it.each([
    undefined,
    "",
    "account",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    " /account",
    "/\u0000/evil.example",
    "javascript:alert(1)",
    "/" + "a".repeat(3000),
  ])("refuses %j", (p) => {
    expect(safeRedirectPath(p, "/fallback")).toBe("/fallback");
  });
});
