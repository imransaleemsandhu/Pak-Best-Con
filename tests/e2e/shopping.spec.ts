import { expect, test } from "@playwright/test";

test.describe("customer shopping journey", () => {
  test("home → category → product gallery & variants", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("link", { name: "Padel", exact: true }).first().click();
    await expect(page).toHaveURL(/\/shop\/padel/);
    await expect(page.getByRole("heading", { level: 1, name: "Padel Rackets" })).toBeVisible();
    await page.getByRole("link", { name: /Carbon Racket — Pink Edge Pro/ }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: /Pink Edge Pro/ })).toBeVisible();
    // Gallery navigation (desktop: the thumbnail column; keyboard: arrow keys)
    await expect(page.getByText("1 / 4")).toBeVisible();
    await page.getByRole("button", { name: "Show image 2" }).click();
    await expect(page.getByText("2 / 4")).toBeVisible();
    await expect(page.getByRole("button", { name: "Show image 2" })).toHaveAttribute("aria-current", "true");
    await page.keyboard.press("ArrowRight");
    await expect(page.getByText("3 / 4")).toBeVisible();
  });

  test("search and filters", async ({ page }) => {
    await page.goto("/shop?q=spencer");
    await expect(page.locator("main article")).toHaveCount(1);
    await expect(page.locator("main article").first()).toContainText("Spencer Wells Artery Forceps");
    // SKU search
    await page.goto("/shop?q=PAD-PINKEDGE");
    await expect(page.locator("main article").first()).toContainText("Pink Edge Pro");
    await page.goto("/shop/chemicals?sort=price-asc");
    const prices = await page.locator("article").first().textContent();
    expect(prices).toContain("Rs");
    await page.goto("/shop/chemicals?min=3000");
    await expect(page.locator("article")).not.toHaveCount(0);
  });

  test("guest: add to cart, change quantity, remove, checkout (COD)", async ({ page }) => {
    await page.goto("/product/straight-fit-denim-jeans");
    await page.getByRole("button", { name: "Tint wash" }).click();
    await page.getByRole("button", { name: "32", exact: true }).click();
    await expect(page.getByRole("definition").filter({ hasText: "MED-JEAN-TINT-32" })).toBeVisible();
    await page.getByRole("button", { name: "Add to cart" }).click();
    const drawer = page.getByRole("dialog", { name: /Your cart/ });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText("Straight-Fit Denim Jeans")).toBeVisible();
    await drawer.getByRole("button", { name: /Increase quantity/ }).click();
    await expect(drawer.getByRole("textbox", { name: /Quantity/ }).or(drawer.getByRole("spinbutton", { name: /Quantity/ }))).toHaveValue("2");
    await page.keyboard.press("Escape");

    // Add a second product, then remove it from the cart page.
    await page.goto("/product/kidney-dish-stainless-steel");
    await page.getByRole("button", { name: "Add to cart" }).click();
    // Wait until the server has added it (the drawer lists it) before leaving the page.
    await expect(drawer.getByText(/Kidney Dish/)).toBeVisible();
    await page.keyboard.press("Escape");
    await page.goto("/cart");
    await page.getByRole("button", { name: /Remove Kidney Dish/ }).click();
    await expect(page.getByRole("button", { name: /Remove Kidney Dish/ })).toHaveCount(0);

    await page.getByRole("link", { name: /Proceed to checkout/ }).click();
    await expect(page).toHaveURL(/\/checkout/);
    await page.getByLabel("Full name").fill("Test Customer");
    await page.getByLabel("E-mail").fill(`guest+${Date.now()}@example.com`);
    await page.getByLabel("Mobile number").fill("03001234567");
    await page.getByLabel("Street address").fill("House 1, Street 2, Model Town");
    await page.getByLabel("City").fill("Lahore");
    await page.getByRole("combobox", { name: /Province/ }).click();
    await page.getByRole("option", { name: "Punjab" }).click();
    await page.getByRole("radio", { name: /Cash on delivery/ }).check();
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page).toHaveURL(/\/order\/PBC-\d{6}-[A-Z0-9]{5}\?t=/);
    await expect(page.getByRole("heading", { name: /order received/ })).toBeVisible();
    await expect(page.getByText("Straight-Fit Denim Jeans")).toBeVisible();
    // Cart is emptied after ordering.
    await expect(page.getByRole("button", { name: /Open cart, 0 items/ })).toBeVisible();
  });

  test("order pages are private without the token", async ({ request }) => {
    // Non-existent order and a wrong token for a real-format number both return the same 404.
    expect((await request.get("/order/PBC-260101-ABCDE")).status()).toBe(404);
    expect((await request.get("/order/PBC-260101-ABCDE?t=not-the-token")).status()).toBe(404);
  });
});
