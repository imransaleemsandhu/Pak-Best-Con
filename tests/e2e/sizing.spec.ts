import "dotenv/config";
import { expect, test, type Page } from "@playwright/test";
import { completeSignIn } from "./support/otp";

/**
 * Chart-based sizing and customs, end to end. Storefront: the seeded loafers use the (sample) men's footwear chart
 * EU/UK/US. Admin: size chart create → approve, product customs → review, order shows the purchased size and customs
 * data. Records created here are prefixed "E2E" and removed by `npm run test:e2e:cleanup`.
 */
const ADMIN_EMAIL = (process.env.ADMIN_ALLOWED_EMAILS ?? "").split(",")[0]!.trim();
// Administrator password for the local cluster, from the environment only (never committed).
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? process.env.ADMIN_BOOTSTRAP_PASSWORD ?? "";
const RUN = Date.now().toString(36).toUpperCase();
const LOAFERS = "/product/leather-tassel-loafers-black";

/** page.goto that retries only Firefox's NS_BINDING_ABORTED (a goto superseded by the app's own soft refresh). */
async function gotoSettled(page: Page, url: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      await page.goto(url);
      return;
    } catch (e) {
      // A late router refresh can cancel the navigation: Firefox reports NS_BINDING_ABORTED, WebKit "interrupted by".
      if (attempt >= 3 || !/NS_BINDING_ABORTED|interrupted by another navigation/.test(String(e))) throw e;
    }
  }
}

async function adminLogin(page: Page) {
  await page.goto("/admin/login");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/^E-mail/).fill(ADMIN_EMAIL);
  await page.getByLabel(/^Password/).fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await completeSignIn(page, ADMIN_EMAIL, /\/admin$/);
  await page.waitForLoadState("networkidle"); // Firefox aborts a goto issued while the dashboard is still loading
}

test.describe("storefront sizing", () => {
  test("switches size system, remembers it, and keeps the size through cart, checkout and the order", async ({ page }) => {
    await page.goto(LOAFERS);
    await page.waitForLoadState("networkidle");
    const system = page.getByRole("radiogroup", { name: "Size system" });
    await expect(system).toBeVisible();
    // No delivery country known locally → the chart's primary system (EU; no International column for footwear).
    await expect(system.getByRole("radio", { name: "Europe" })).toBeChecked();

    await system.getByText("UK", { exact: true }).click();
    await page.getByRole("button", { name: "UK 7.5", exact: true }).click();
    await expect(page.getByTestId("selected-size")).toHaveText("UK 7.5 · EU 41 · US 8.5");
    await expect(page.getByRole("definition").filter({ hasText: "FSL-LOAF-BLK-41" })).toBeVisible();

    // Same product in US sizes: same variant, US labels.
    await system.getByText("US", { exact: true }).click();
    await expect(page.getByRole("button", { name: "US 8.5", exact: true })).toHaveAttribute("aria-pressed", "true");

    // The choice is remembered on this device.
    await system.getByText("UK", { exact: true }).click();
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(system.getByRole("radio", { name: "United Kingdom" })).toBeChecked();

    await page.getByRole("button", { name: "UK 7.5", exact: true }).click();
    await page.getByRole("button", { name: "Add to cart" }).click();
    const drawer = page.getByRole("dialog", { name: /Your cart/ });
    await expect(drawer.getByText("Size UK 7.5")).toBeVisible();
    await expect(drawer.getByText("EU 41 · US 8.5")).toBeVisible();
    await expect(drawer.getByRole("combobox", { name: /Option for Leather Tassel Loafers/ })).toHaveText(/UK 7\.5/);

    await drawer.getByRole("link", { name: "Checkout" }).click();
    await expect(page).toHaveURL(/\/checkout/);
    await page.waitForLoadState("networkidle");
    await page.getByLabel(/^Full name/).fill("E2E Size Customer");
    await page.getByLabel(/^E-mail/).fill(`e2e-size-${RUN.toLowerCase()}@example.com`);
    await page.getByLabel(/^Mobile number/).fill("03001234567");
    await page.getByLabel(/^Street address/).fill("1 Test Street");
    await page.getByLabel(/^City/).fill("Lahore");
    await page.getByRole("combobox", { name: /Province/ }).click();
    await page.getByRole("option", { name: "Punjab" }).click();
    await page.getByRole("radio", { name: /Cash on delivery/ }).check();
    await page.getByRole("button", { name: /place order/i }).click();
    await expect(page).toHaveURL(/\/order\/PBC-/);
    await expect(page.getByText("Size UK 7.5 (equivalent EU 41 · US 8.5)")).toBeVisible();
  });

  test("an out-of-stock size is marked and cannot be added", async ({ page }) => {
    await page.goto(LOAFERS);
    await page.waitForLoadState("networkidle");
    const sizes = page.getByRole("button", { name: /^EU \d+(\.\d)?(, out of stock)?$/ });
    expect(await sizes.count()).toBeGreaterThan(3);
    const out = page.getByRole("button", { name: /, out of stock$/ });
    if (await out.count()) {
      await out.first().click();
      await expect(page.getByRole("button", { name: "Out of stock", exact: true })).toBeDisabled();
      await expect(page.getByRole("button", { name: "Add to cart" })).toHaveCount(0);
    }
  });

  test("size chart: accessible dialog with sizes, cm/in measurements and a measuring guide", async ({ page }) => {
    await page.goto(LOAFERS);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Size chart" }).click();
    const chart = page.getByRole("dialog", { name: "Men's footwear size chart" });
    await expect(chart.getByRole("table")).toBeVisible();
    await expect(chart.getByText(/Sample chart/)).toBeVisible();
    const row45 = chart.getByRole("row").filter({ has: page.getByRole("rowheader", { name: "45", exact: true }) });
    await expect(row45).toContainText("10.5");
    await expect(row45).toContainText("11.5");
    await expect(row45).toContainText("30"); // last length 300 mm
    await chart.getByRole("radiogroup", { name: "Measurement unit" }).getByTitle("Inches").click();
    await expect(row45).toContainText("11.8"); // 300 mm in inches
    await expect(chart.getByRole("heading", { name: /How to measure/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(chart).toBeHidden();
  });
});

test.describe("admin sizing & customs", () => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Admin credentials not configured (E2E_ADMIN_PASSWORD)");

  test("creates a size chart as draft and approves it", async ({ page }) => {
    await adminLogin(page);
    await page.goto("/admin/size-charts/new");
    await page.waitForLoadState("networkidle");
    await page.getByRole("textbox", { name: "Name", exact: true }).fill(`E2E Men's shirts ${RUN}`);
    await page.getByLabel("Size 1 INT label").fill("S");
    await page.getByLabel("Size 1 UK label").fill("36");
    await page.getByLabel("Size 1 US label").fill("36");
    await page.getByLabel("Size 1 Chest in cm").fill("91-96");
    await page.getByRole("button", { name: "Add size" }).click();
    await page.getByLabel("Size 2 INT label").fill("S");
    // Duplicate primary label is caught before saving.
    await expect(page.getByText(/primary labels must be unique/i)).toBeVisible();
    await page.getByLabel("Size 2 INT label").fill("M");
    await page.getByLabel("Size 2 Chest in cm").fill("97-102");
    await page.getByLabel("Source").fill("E2E fixture — not a real chart");
    await page.getByRole("button", { name: "Create chart" }).click();
    await expect(page).toHaveURL(/\/admin\/size-charts\/[a-z0-9]+$/);
    await expect(page.getByText("Draft").first()).toBeVisible();

    await expect(page.getByRole("button", { name: "Approve chart" })).toBeEnabled(); // a freshly loaded chart is not "dirty"
    // Inches view converts the stored millimetres.
    await page.getByRole("radiogroup", { name: "Measurement unit" }).getByTitle("Inches").click();
    await expect(page.getByLabel("Size 2 Chest in in")).toHaveValue("38.2–40.2");
    // Viewing another unit is not an edit: approval stays available.
    await expect(page.getByRole("button", { name: "Approve chart" })).toBeEnabled();

    await page.getByRole("button", { name: "Approve chart" }).click();
    await expect(page.getByText("Approved").first()).toBeVisible();
  });

  test("records a customs classification for review and shows it on the order", async ({ page }) => {
    await adminLogin(page);
    await page.goto("/admin/products?q=leather-tassel-loafers-black");
    await page.getByRole("link", { name: "Leather Tassel Loafers" }).first().click();
    await page.waitForURL(/\/admin\/products\/[a-z0-9]+$/);
    await page.waitForLoadState("networkidle");
    await page.getByRole("tab", { name: /Trade & customs/ }).click();
    const panel = page.getByRole("region", { name: "Customs classification" }).or(page.locator("[aria-label='Customs classification']"));
    await panel.getByLabel("HS code (6 digits)").fill("6403.99");
    await panel.getByLabel("Description for customs").fill("Men's leather loafers, leather uppers and soles");
    // Varies per browser: a classification change always reopens review, even after another run verified it.
    await panel.getByLabel("Material composition").fill(`Leather upper, leather sole (${test.info().project.name})`);
    await panel.getByLabel("Country of origin").click();
    await page.getByRole("option", { name: "Pakistan (PK)" }).click();
    await panel.getByLabel("Classification source").fill("E2E fixture");
    await panel.getByLabel("Customs notes").fill(`E2E ${RUN} ${test.info().project.name}`); // unique per run and browser
    await panel.getByRole("button", { name: "Save customs information" }).click();
    await expect(page.getByText("Saved — awaiting review by an administrator.").first()).toBeVisible();
    await panel.getByRole("button", { name: "Verify classification" }).click();
    await expect(page.getByText("Verified").first()).toBeVisible();
    // The refreshed server state disables approval once verified — wait for it before navigating away.
    await expect(panel.getByRole("button", { name: "Verify classification" })).toBeDisabled();
    await page.waitForLoadState("networkidle");

    // The latest order with the loafers (from the storefront test) shows the size purchased and the declaration data.
    await gotoSettled(page, "/admin/orders?q=e2e-size-");
    await page.getByRole("link", { name: /PBC-/ }).first().click();
    await expect(page.getByText("Size UK 7.5 (equivalent EU 41 · US 8.5)").first()).toBeVisible();
    const declaration = page.getByRole("region", { name: "Customs declaration data" }).or(page.locator("section", { hasText: "Customs declaration data" }));
    await expect(declaration.getByRole("table")).toBeVisible();
  });
});

test.describe("admin product sizes", () => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Admin credentials not configured (E2E_ADMIN_PASSWORD)");

  test("limits the size systems a product offers, and the storefront follows", async ({ page }) => {
    await adminLogin(page);
    await page.goto("/admin/products?q=leather-tassel-loafers-black");
    await page.getByRole("link", { name: "Leather Tassel Loafers" }).first().click();
    await page.waitForURL(/\/admin\/products\/[a-z0-9]+$/);
    await page.waitForLoadState("networkidle");
    const editUrl = page.url();
    await page.getByRole("tab", { name: /Variants & sizes/ }).click();
    await expect(page.getByText("Approved chart")).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Europe sizes" })).toBeDisabled(); // primary system
    // The loafers have no EU 38 yet: the generator adds exactly that size (not saved — the page is reloaded).
    await page.getByRole("button", { name: "Add a variant for every size" }).click();
    await expect(page.getByText("Added 1 size. Review SKUs, then set prices and stock.").first()).toBeVisible();
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.getByRole("tab", { name: /Variants & sizes/ }).click();

    const us = page.getByRole("checkbox", { name: "United States sizes" });
    await expect(us).toBeChecked(); // precondition: never toggle from an unexpected state
    await us.click();
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page.getByText("Product saved.").first()).toBeVisible();

    const shop = await (await page.context().browser()!.newContext()).newPage();
    await shop.goto(LOAFERS);
    const system = shop.getByRole("radiogroup", { name: "Size system" });
    await expect(system.getByRole("radio", { name: "United Kingdom" })).toBeVisible();
    await expect(system.getByRole("radio", { name: "United States" })).toHaveCount(0);

    // Restore.
    await page.goto(editUrl);
    await page.waitForLoadState("networkidle");
    await page.getByRole("tab", { name: /Variants & sizes/ }).click();
    await page.getByRole("checkbox", { name: "United States sizes" }).click();
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page.getByText("Product saved.").first()).toBeVisible();
    await shop.reload();
    await expect(system.getByRole("radio", { name: "United States" })).toBeVisible();
    await shop.context().close();
  });
});
