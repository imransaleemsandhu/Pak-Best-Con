import { expect, test } from "@playwright/test";

/** Touch-device journeys (Pixel 7 profile, see playwright.config.ts → chrome-mobile). */
test.describe("mobile", () => {
  test("no horizontal overflow on key pages", async ({ page }) => {
    for (const p of ["/", "/shop", "/shop/chemicals", "/product/straight-fit-denim-jeans", "/divisions", "/cart", "/login", "/contact"]) {
      await page.goto(p);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${p} overflows horizontally`).toBeLessThanOrEqual(0);
    }
  });

  test("menu drawer navigates to a department and closes", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Open menu" }).tap();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeVisible();
    // Padel Rackets is a sub-category of Sports Equipment, inside "Shop by department".
    const departments = drawer.getByRole("button", { name: "Shop by department" });
    await departments.tap();
    await expect(departments).toHaveAttribute("aria-expanded", "true");
    await drawer.getByRole("button", { name: "Sports Equipment" }).tap();
    await drawer.getByRole("link", { name: "Padel Rackets" }).tap();
    await expect(page).toHaveURL(/\/shop\/padel/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("touch shopping: add to cart, adjust quantity in the drawer", async ({ page }) => {
    await page.goto("/product/straight-fit-denim-jeans");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Add to cart" }).tap();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByText("Straight-Fit Denim Jeans")).toBeVisible();
    await drawer.getByRole("button", { name: /increase/i }).first().tap();
    await expect(drawer.getByRole("spinbutton").or(drawer.getByRole("textbox")).first()).toHaveValue("2");
    await drawer.getByRole("button", { name: /Remove Straight-Fit Denim Jeans/ }).tap();
    await expect(drawer.getByText(/cart is empty/i)).toBeVisible();
  });
});
