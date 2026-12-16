import "dotenv/config";
import { expect, test, type Page } from "@playwright/test";
import { completeSignIn } from "./support/otp";

/**
 * "Cosmetics" category + "Momin Esa" seeds brand (owner request 2026-12-16), end to end: empty states, admin create
 * and edit with seed details, then category page, brand page, brand filter, search and product page. The product is
 * named "E2E …" so `npm run test:e2e:cleanup` removes it.
 */
const ADMIN_EMAIL = (process.env.ADMIN_ALLOWED_EMAILS ?? "").split(",")[0]!.trim();
const ADMIN_PASSWORD = process.env.ADMIN_BOOTSTRAP_PASSWORD ?? "";
const RUN = Date.now().toString(36).toUpperCase();
const NAME = `E2E Momin Esa Seed ${RUN}`;
const SLUG = `e2e-momin-esa-seed-${RUN.toLowerCase()}`;

async function pickSelect(page: Page, label: string | RegExp, option: string | RegExp) {
  await page.getByLabel(label).click();
  await page.getByRole("option", { name: option }).first().click();
  await expect(page.getByRole("listbox")).toBeHidden();
}

test.describe.serial("Cosmetics category and Momin Esa brand", () => {
  test("category and brand pages exist with honest empty states and navigation", async ({ page }) => {
    await page.goto("/shop/cosmetics");
    await expect(page).toHaveTitle(/Cosmetics — Momin Esa agricultural seeds/);
    await expect(page.getByRole("heading", { level: 1, name: "Cosmetics" })).toBeVisible();
    await expect(page.getByText("Agricultural seeds from Momin Esa")).toBeVisible();
    // Before any seed product is published the page says so instead of showing filler.
    if ((await page.locator("article").count()) === 0) await expect(page.getByText("Products coming soon")).toBeVisible();

    await page.goto("/brands/momin-esa");
    await expect(page.getByRole("heading", { level: 1, name: "Momin Esa" })).toBeVisible();
    await expect(page.getByText("brand for agricultural seeds")).toBeVisible();
    await expect(page.getByRole("link", { name: "PakBestCon Chemicals and General Trading" })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/brands\/momin-esa$/);

    // Header Shop menu (desktop) and footer list the new root category.
    await page.getByRole("link", { name: "Shop", exact: true }).first().hover();
    await expect(page.getByRole("navigation").getByRole("link", { name: "Cosmetics", exact: true }).first()).toBeVisible();
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Cosmetics", exact: true })).toBeVisible();

    expect((await page.request.get("/brands/no-such-brand")).status()).toBe(404);
  });

  test.describe("with an admin-created seed product", () => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Admin credentials not configured in .env");
    let admin: Page;
    test.beforeAll(async ({ browser }) => {
      admin = await (await browser.newContext()).newPage();
      await admin.goto("/admin/login");
      await admin.waitForLoadState("networkidle");
      await admin.getByLabel(/^E-mail/).fill(ADMIN_EMAIL);
      await admin.getByLabel(/^Password/).fill(ADMIN_PASSWORD);
      await admin.getByRole("button", { name: /sign in/i }).click();
      await completeSignIn(admin, ADMIN_EMAIL, /\/admin$/);
    });
    test.afterAll(async () => admin.context().close());

    test("admin lists the category and brand and creates a seed product with seed details", async () => {
      await admin.goto("/admin/categories");
      await expect(admin.getByRole("main").getByText("Cosmetics", { exact: true })).toBeVisible();
      await expect(admin.getByRole("main").getByText(/\/shop\/cosmetics · \d+ products?/)).toBeVisible();
      await admin.goto("/admin/brands");
      await expect(admin.getByRole("table").getByText("Momin Esa", { exact: true })).toBeVisible();
      await expect(admin.getByRole("table").getByText("Momin Essa", { exact: true })).toBeVisible(); // denim brand untouched

      await admin.goto("/admin/products/new");
      await admin.waitForLoadState("networkidle");
      await admin.getByLabel(/^Product name/).fill(NAME);
      await expect(admin.getByLabel(/^URL slug/)).toHaveValue(SLUG);
      await admin.getByLabel(/^Short description/).fill("Created by the automated seeds test.");
      await admin.getByLabel(/^Full description/).fill("E2E test seed packet used to check the Momin Esa brand pages.");
      await admin.getByRole("tab", { name: "Categories" }).click();
      await pickSelect(admin, /^Company \/ division/, "PakBestCon Chemicals and General Trading");
      await pickSelect(admin, /^Category/, /^Cosmetics$/);
      await pickSelect(admin, /^Brand/, /^Momin Esa$/);
      await pickSelect(admin, /^Status/, "Published");

      // The seed template suggests labels; values are typed by the administrator.
      await admin.getByRole("tab", { name: "General" }).click();
      const template = admin.getByRole("group", { name: "Seed details" });
      await template.getByRole("button", { name: "Seed variety" }).click();
      await expect(admin.getByLabel("Specification 1 value")).toBeFocused();
      await admin.getByLabel("Specification 1 value").fill("E2E Variety");
      await template.getByRole("button", { name: "Pack weight" }).click();
      await admin.getByLabel("Specification 2 value").fill("50 g");
      await expect(template.getByRole("button", { name: "Seed variety" })).toHaveCount(0);

      await admin.getByRole("tab", { name: /Variants & sizes/ }).click();
      await admin.getByLabel(/^SKU/).fill(`E2E-SEED-${RUN}`);
      await admin.getByRole("tab", { name: "Pricing" }).click();
      await admin.getByLabel(/^Price \(Rs\)/).fill("450");
      await admin.getByRole("tab", { name: "Inventory" }).click();
      await admin.getByLabel(/^Opening stock/).fill("20");
      await admin.getByRole("button", { name: "Create product" }).click();
      await expect(admin.getByRole("heading", { name: NAME })).toBeVisible();
      await expect(admin).toHaveURL(/\/admin\/products\/(?!new$)[a-z0-9]+$/);
    });

    test("editing keeps the category and brand", async () => {
      await admin.reload();
      await admin.waitForLoadState("networkidle");
      await admin.getByRole("tab", { name: "Categories" }).click();
      await expect(admin.getByLabel(/^Category/)).toHaveText("Cosmetics");
      await expect(admin.getByLabel(/^Brand/)).toHaveText("Momin Esa");
      await admin.getByRole("tab", { name: "Pricing" }).click();
      await admin.getByLabel(/^Price \(Rs\)/).fill("475");
      await admin.getByRole("button", { name: "Save product" }).click();
      await expect(admin.getByText("Product saved.").first()).toBeVisible();
      await admin.reload();
      await admin.getByRole("tab", { name: "Categories" }).click();
      await expect(admin.getByLabel(/^Category/)).toHaveText("Cosmetics");
      await expect(admin.getByLabel(/^Brand/)).toHaveText("Momin Esa");

      // Admin product list: brand filter and brand shown under the category.
      await admin.goto(`/admin/products?brand=brand_momin_esa&q=${encodeURIComponent(NAME)}`);
      const row = admin.getByRole("row").filter({ hasText: NAME });
      await expect(row).toContainText("Cosmetics");
      await expect(row).toContainText("Momin Esa");
    });

    test("the storefront shows it on the category page, brand page, brand filter, search and product page", async ({ page }) => {
      await page.goto("/shop/cosmetics");
      const card = page.locator("article").filter({ hasText: NAME });
      await expect(card).toContainText("Momin Esa");
      await expect(card).toContainText("Rs 475");

      await page.goto("/brands/momin-esa");
      await expect(page.locator("article").filter({ hasText: NAME })).toBeVisible();
      await expect(page.getByLabel("Filter by brand")).toHaveCount(0); // the brand is fixed on its own page

      // Shop-wide brand filter: only Momin Esa products remain, and other brands' products are gone.
      await page.goto("/shop");
      await page.waitForLoadState("networkidle");
      await page.locator("aside").getByLabel("Filter by brand").click();
      await page.getByRole("option", { name: "Momin Esa", exact: true }).click();
      await expect(page).toHaveURL(/[?&]brand=momin-esa/);
      await expect(page.locator("article").filter({ hasText: NAME })).toBeVisible();
      const cards = page.locator("article");
      for (let i = 0; i < (await cards.count()); i++) await expect(cards.nth(i)).toContainText("Momin Esa");

      // Search by brand name and by product name.
      await page.goto(`/shop?q=${encodeURIComponent("momin esa")}`);
      await expect(page.locator("article").filter({ hasText: NAME })).toBeVisible();
      await page.goto(`/shop?q=${encodeURIComponent(NAME)}`);
      await expect(page.locator("article")).toHaveCount(1);

      // Product page: breadcrumb, brand link, seed details exactly as entered.
      await page.goto(`/product/${SLUG}`);
      await expect(page.getByRole("heading", { level: 1, name: NAME })).toBeVisible();
      await expect(page.getByRole("navigation", { name: /breadcrumb/i }).getByRole("link", { name: "Cosmetics" })).toBeVisible();
      await page.getByRole("tab", { name: "Specifications" }).click();
      const specs = page.getByRole("tabpanel", { name: "Specifications" }).locator("dl");
      await expect(specs.locator("div").filter({ hasText: /^Seed variety/ })).toContainText("E2E Variety");
      await expect(specs.locator("div").filter({ hasText: /^Pack weight/ })).toContainText("50 g");
      await expect(specs).not.toContainText("Germination"); // fields the admin did not fill are not shown
      await page.getByRole("link", { name: /Brand: Momin Esa/ }).click();
      await expect(page).toHaveURL(/\/brands\/momin-esa$/);
    });
  });
});
