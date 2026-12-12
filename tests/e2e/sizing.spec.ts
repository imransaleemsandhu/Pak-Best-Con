import { expect, test } from "@playwright/test";

test.describe("international footwear sizing", () => {
  test("switch to UK sizes, pick a size, and the cart shows EU/UK/US with the EU-stocked SKU", async ({ page }) => {
    await page.goto("/product/leather-tassel-loafers-black");
    const system = page.getByRole("radiogroup", { name: "Size system" });
    await expect(system).toBeVisible();

    await system.getByText("UK", { exact: true }).click();
    // EU 41 = UK 7.5 (Paris point → barleycorn definitions)
    await page.getByRole("button", { name: "7.5", exact: true }).click();
    await expect(page.getByText("UK 7.5 · EU 41")).toBeVisible();
    await expect(page.getByText("SKU FSL-LOAF-BLK-41")).toBeVisible();

    // Choice is remembered across pages on this device.
    await page.reload();
    await expect(system.getByRole("radio", { name: "UK" })).toBeChecked();

    await page.getByRole("button", { name: "7.5", exact: true }).click();
    await page.getByRole("button", { name: "Add to cart" }).click();
    const drawer = page.getByRole("dialog", { name: /Your cart/ });
    await expect(drawer.getByRole("combobox", { name: /Option for Leather Tassel Loafers/ })).toHaveText(/EU 41 · UK 7\.5 · US 8\.5/);
  });

  test("size guide opens as an accessible dialog and closes with Escape", async ({ page }) => {
    await page.goto("/product/leather-tassel-loafers-black");
    await page.getByRole("button", { name: "Size guide" }).click();
    const guide = page.getByRole("dialog", { name: "Footwear size guide" });
    await expect(guide.getByRole("table")).toBeVisible();
    await expect(guide.getByRole("row").filter({ hasText: /^4510\.511\.5/ })).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(guide).toBeHidden();
  });
});
