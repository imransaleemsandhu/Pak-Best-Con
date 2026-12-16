import "dotenv/config";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { completeSignIn } from "./support/otp";

/**
 * Admin journeys. Uses the bootstrapped administrator (ADMIN_ALLOWED_EMAILS / ADMIN_BOOTSTRAP_PASSWORD from .env —
 * values are never logged). Every record created here is prefixed "E2E" and removed/archived at the end.
 */
const ADMIN_EMAIL = (process.env.ADMIN_ALLOWED_EMAILS ?? "").split(",")[0]!.trim();
const ADMIN_PASSWORD = process.env.ADMIN_BOOTSTRAP_PASSWORD ?? "";
const RUN = Date.now().toString(36).toUpperCase();
const FIXTURE_IMAGE = path.resolve("public/images/chemicals/6-benzylaminopurine.webp");

test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Admin credentials not configured in .env");

async function adminLogin(page: Page) {
  await page.goto("/admin/login");
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/^E-mail/).fill(ADMIN_EMAIL);
  await page.getByLabel(/^Password/).fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await completeSignIn(page, ADMIN_EMAIL, /\/admin$/);
}

async function pickSelect(page: Page, label: string | RegExp, option: string | RegExp) {
  await page.getByLabel(label).click();
  await page.getByRole("option", { name: option }).first().click();
  await expect(page.getByRole("listbox")).toBeHidden();
}

/** Guest checkout (cash on delivery) of the E2E test product in a separate browser context. */
async function placeGuestOrder(page: Page): Promise<{ orderNumber: string; orderUrl: string }> {
  const shop = await (await page.context().browser()!.newContext()).newPage();
  await shop.goto(`/product/e2e-test-product-${RUN.toLowerCase()}`);
  await shop.waitForLoadState("networkidle");
  await shop.getByRole("button", { name: /add to cart/i }).click();
  await shop.getByRole("dialog").getByRole("link", { name: "Checkout" }).click();
  await expect(shop).toHaveURL(/\/checkout/);
  await shop.waitForLoadState("networkidle");
  await shop.getByLabel(/^Full name/).fill("E2E Order Customer");
  await shop.getByLabel(/^E-mail/).fill("e2e-order@example.com");
  await shop.getByLabel(/^Mobile number/).fill("03001234567");
  await shop.getByLabel(/^Street address/).fill("1 Test Street");
  await shop.getByLabel(/^City/).fill("Lahore");
  await shop.getByRole("combobox", { name: /Province/ }).click();
  await shop.getByRole("option", { name: "Punjab" }).click();
  await shop.getByRole("radio", { name: /Cash on delivery/ }).check();
  await shop.getByRole("button", { name: /place order/i }).click();
  await expect(shop).toHaveURL(/\/order\/PBC-/);
  const orderUrl = new URL(shop.url()).pathname + new URL(shop.url()).search;
  const orderNumber = (shop.url().match(/PBC-[A-Z0-9-]+/) ?? [""])[0];
  await shop.context().close();
  return { orderNumber, orderUrl };
}

test.describe("admin authorisation", () => {
  test("development username 'admin' signs in as the authorised administrator", async ({ page }) => {
    await page.goto("/admin/login");
    await page.waitForLoadState("networkidle");
    await page.getByLabel(/^E-mail or username/).fill("admin");
    await page.getByLabel(/^Password/).fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: /sign in/i }).click();
    await completeSignIn(page, ADMIN_EMAIL, /\/admin$/);
    await page.goto("/admin/profile");
    await expect(page.getByText(ADMIN_EMAIL).first()).toBeVisible();
  });

  test("an unknown username is refused with a generic message", async ({ page }) => {
    await page.goto("/admin/login");
    await page.waitForLoadState("networkidle");
    await page.getByLabel(/^E-mail or username/).fill("root");
    await page.getByLabel(/^Password/).fill("whatever");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByText(/e-mail address or username/i)).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("anonymous visitors are sent to the admin login, and admin APIs refuse them", async ({ page, request }) => {
    for (const p of ["/admin", "/admin/products", "/admin/orders", "/admin/settings"]) {
      await page.goto(p);
      await page.waitForLoadState("networkidle");
      await expect(page).toHaveURL(/\/admin\/login/);
    }
    const res = await request.get("/api/admin/orders/export");
    expect(res.status()).toBe(403);
  });

  test("a customer session does not grant admin access", async ({ page }) => {
    const email = `e2e-cust-${RUN.toLowerCase()}@example.com`;
    await page.goto("/register");
    await page.waitForLoadState("networkidle");
    await page.getByLabel(/^Full name/).fill("E2E Customer");
    await page.getByLabel(/^E-mail/).fill(email);
    await page.getByLabel(/^Password/).fill("Customer-pass-123");
    await page.getByLabel(/^Confirm password/).fill("Customer-pass-123");
    await page.getByRole("button", { name: /create account/i }).click();
    await completeSignIn(page, email, /\/account/);
    await page.goto("/admin");
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveURL(/\/admin\/login/);
    // Customer credentials are rejected on the admin sign-in.
    await page.getByLabel(/^E-mail/).fill(email);
    await page.getByLabel(/^Password/).fill("Customer-pass-123");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});

test.describe.serial("admin management journeys", () => {
  let page: Page;
  let productUrl = "";
  const productName = `E2E Test Product ${RUN}`;
  const sku = `E2E-${RUN}`;

  test.beforeAll(async ({ browser }) => {
    page = await (await browser.newContext()).newPage();
    await adminLogin(page);
  });
  test.afterAll(async () => page.context().close());

  test("dashboard shows live figures scoped by one date range", async () => {
    await page.goto("/admin");
    await page.waitForLoadState("networkidle");
    const main = page.getByRole("main");
    await expect(page.getByRole("heading", { name: /welcome/i })).toBeVisible();
    for (const title of ["Order pipeline", "Inventory health", "Enquiries", "Top products", "Sales by category", "Latest orders"]) {
      await expect(main.getByRole("heading", { name: title, exact: true })).toBeVisible();
    }
    for (const label of ["Orders placed", "Average order value", "New customers"]) await expect(main.getByText(label, { exact: true }).first()).toBeVisible();
    const range = page.getByRole("navigation", { name: "Date range" });
    await expect(range.getByRole("link", { name: "30 days" })).toHaveAttribute("aria-current", "page");
    await range.getByRole("link", { name: "7 days" }).click();
    await expect(page).toHaveURL(/\/admin\?range=7$/);
    await expect(range.getByRole("link", { name: "7 days" })).toHaveAttribute("aria-current", "page");
    // The revenue chart reads day by day from the keyboard, and its data is also available as a table.
    // With no payments in the period the chart says so instead of drawing a flat line.
    const chart = main.getByRole("application", { name: /^Paid revenue, 7 days/ });
    await expect(chart.or(main.getByText("No payments recorded in this period."))).toBeVisible();
    if (await chart.isVisible()) {
      await chart.focus();
      await page.keyboard.press("End");
      await expect(main.getByRole("status").filter({ hasText: "Paid revenue" })).toBeVisible();
    }
    await main.getByText("Show as table").first().click();
    await expect(main.getByRole("table", { name: "Paid revenue" }).getByRole("row")).toHaveCount(8);
  });

  test("sidebar collapses to a rail and remembers it; search jumps to a page", async () => {
    await page.goto("/admin");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name: "Orders" })).toBeVisible();
    await page.getByRole("button", { name: "Expand sidebar" }).click();
    await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();

    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog", { name: "Search the admin" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("combobox").fill("size");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/admin\/size-charts$/);
    await expect(page.getByRole("navigation", { name: "Breadcrumb" }).getByText("Size charts")).toBeVisible();
  });

  test("create a product with a variant and specification", async () => {
    await page.goto("/admin/products/new");
    await page.waitForLoadState("networkidle");
    await page.getByLabel(/^Product name/).fill(productName);
    await expect(page.getByLabel(/^URL slug/)).toHaveValue(`e2e-test-product-${RUN.toLowerCase()}`);
    await page.getByLabel(/^Short description/).fill("Created by the automated admin test.");
    await page.getByRole("button", { name: "Add specification" }).click();
    await page.getByLabel("Specification 1 label").fill("Pack");
    await page.getByLabel("Specification 1 value").fill("Test pack");
    // The editor is organised in tabs (General, Pricing, Images, Categories, Variants & sizes, Inventory, …).
    await page.getByRole("tab", { name: "Categories" }).click();
    await pickSelect(page, /^Company \/ division/, "PakBestCon Chemicals and General Trading");
    await pickSelect(page, /^Category/, /Plant Growth Regulators/);
    await page.getByRole("tab", { name: /Variants & sizes/ }).click();
    await page.getByLabel(/^SKU/).fill(sku);
    await page.getByRole("tab", { name: "Pricing" }).click();
    await page.getByLabel(/^Price \(Rs\)/).fill("1250.50");
    await page.getByRole("tab", { name: "Inventory" }).click();
    await page.getByLabel(/^Opening stock/).fill("7");
    await page.getByRole("button", { name: "Create product" }).click();
    await expect(page.getByRole("heading", { name: productName })).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/products\/(?!new$)[a-z0-9]+$/);
    productUrl = page.url();
  });

  test("edit the product: price, publish", async () => {
    await page.goto(productUrl);
    await page.waitForLoadState("networkidle");
    await page.getByRole("tab", { name: "Pricing" }).click();
    await page.getByLabel(/^Price \(Rs\)/).fill("1300");
    await page.getByRole("tab", { name: "Categories" }).click();
    await pickSelect(page, /^Status/, "Published");
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page.getByText("Product saved.").first()).toBeVisible();
    await page.reload();
    await expect(page.getByLabel(/^Price \(Rs\)/)).toHaveValue("1300");
    // Visible in the store with the server-formatted price.
    const slug = `e2e-test-product-${RUN.toLowerCase()}`;
    const store = await page.context().newPage();
    await store.goto(`/product/${slug}`);
    await expect(store.getByRole("heading", { name: productName })).toBeVisible();
    await expect(store.getByText("Rs 1,300").first()).toBeVisible();
    await store.close();
  });

  test("product list: search by name and filter by company and category", async () => {
    await page.goto("/admin/products");
    await page.waitForLoadState("networkidle");
    await page.getByRole("searchbox", { name: "Search" }).fill(productName);
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page).toHaveURL(/[?&]q=/);
    await expect(page.getByRole("link", { name: productName }).first()).toBeVisible();
    await expect(page.getByText(/^1 product$/)).toBeVisible();

    await pickSelect(page, "Companies", "PakBestCon Chemicals and General Trading");
    await expect(page).toHaveURL(/[?&]division=/);
    await expect(page.getByRole("link", { name: productName }).first()).toBeVisible();
    await pickSelect(page, "Categories", /Plant Growth Regulators/);
    await expect(page.getByRole("link", { name: productName }).first()).toBeVisible();

    // Another company: the product is not listed.
    await pickSelect(page, "Companies", "IS Sandhu Surgical");
    await expect(page.getByText("No products match these filters.").first()).toBeVisible();
  });

  test("any product from any company can be edited, and the store shows the change", async () => {
    await page.goto("/admin/products");
    await page.waitForLoadState("networkidle");
    await pickSelect(page, "Companies", "IS Sandhu Surgical");
    await expect(page).toHaveURL(/[?&]division=/);
    const first = page.getByRole("main").locator('a[href^="/admin/products/"]:not([href$="/new"])').first();
    await first.click();
    await expect(page).toHaveURL(/\/admin\/products\/(?!new$)[a-z0-9]+$/);
    await page.waitForLoadState("networkidle");
    const slug = await page.getByLabel(/^URL slug/).inputValue();
    const field = page.getByLabel(/^Short description/);
    const original = await field.inputValue();
    const marker = `E2E edit ${RUN}`;
    try {
      await field.fill(`${original} ${marker}`);
      await page.getByRole("button", { name: "Save product" }).click();
      await expect(page.getByText("Product saved.").first()).toBeVisible();
      const store = await page.context().newPage();
      await store.goto(`/product/${slug}`);
      await expect(store.getByText(marker).first()).toBeVisible();
      await store.close();
    } finally {
      // Restore the real catalogue text.
      await page.reload();
      await page.waitForLoadState("networkidle");
      await page.getByLabel(/^Short description/).fill(original);
      await page.getByRole("button", { name: "Save product" }).click();
      await expect(page.getByText("Product saved.").first()).toBeVisible();
    }
  });

  test("upload, reorder and remove product images (with file validation)", async () => {
    await page.goto(productUrl);
    await page.waitForLoadState("networkidle");
    await page.getByRole("tab", { name: /Images/ }).click();
    const input = page.locator("#product-image-upload");
    await input.setInputFiles([FIXTURE_IMAGE, FIXTURE_IMAGE]);
    await expect(page.getByText("2 images uploaded.").first()).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole("button", { name: "Remove image" })).toHaveCount(2);
    await page.getByRole("button", { name: "Move later" }).first().click();
    await expect(page.getByText("Order saved.").first()).toBeVisible();
    // A non-image disguised by name is rejected client-side; the server also checks the file signature.
    await input.setInputFiles({ name: "fake.png", mimeType: "text/plain", buffer: Buffer.from("not an image") });
    await expect(page.getByText(/only JPEG, PNG, WebP or AVIF/i).first()).toBeVisible();
    await page.getByRole("button", { name: "Remove image" }).first().click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
    await expect(page.getByRole("button", { name: "Remove image" })).toHaveCount(1);
  });

  test("change stock through inventory and see the movement", async () => {
    await page.goto(`/admin/inventory?q=${sku}`);
    await page.waitForLoadState("networkidle");
    await expect(page.getByText(sku).first()).toBeVisible();
    await page.getByRole("button", { name: "Adjust" }).first().click();
    const dlg = page.getByRole("dialog");
    await dlg.getByLabel(/^Change/).fill("5");
    await dlg.getByLabel(/^Note/).fill("E2E restock");
    await expect(dlg.getByText("New stock will be 12")).toBeVisible();
    await dlg.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Stock updated.").first()).toBeVisible();
    await expect(page.getByText(/\+5 .*E2E Test Product/).first()).toBeVisible();
    // Going below zero is refused.
    await page.getByRole("button", { name: "Adjust" }).first().click();
    await page.getByRole("dialog").getByLabel(/^Change/).fill("-999");
    await expect(page.getByRole("dialog").getByRole("button", { name: "Save" })).toBeDisabled();
    await page.keyboard.press("Escape");
  });

  test("create and delete a category", async () => {
    const name = `E2E Category ${RUN}`;
    await page.goto("/admin/categories");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "New category" }).click();
    const dlg = page.getByRole("dialog");
    await dlg.getByLabel(/^Name/).fill(name);
    await dlg.getByRole("button", { name: "Save category" }).click();
    await expect(page.getByText("Category saved.").first()).toBeVisible();
    await expect(page.getByText(name)).toBeVisible();
    await page.getByRole("button", { name: `Delete ${name}` }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(page.getByText("Category deleted.").first()).toBeVisible();
    await expect(page.getByText(name)).toHaveCount(0);
  });

  test("orders: list, filter, open, update status with audit trail", async () => {
    // Place a guest order for the test product so this test is self-contained.
    const { orderNumber } = await placeGuestOrder(page);

    await page.goto(`/admin/orders?q=${orderNumber}`);

    await page.waitForLoadState("networkidle");
    await page.getByRole("link", { name: orderNumber }).first().click();
    await expect(page.getByRole("heading", { name: `Order ${orderNumber}` })).toBeVisible();
    await pickSelect(page, "Move to", "Confirmed");
    await page.getByLabel(/^Note to customer/).fill("E2E confirm");
    await page.getByRole("button", { name: "Update status" }).click();
    await expect(page.getByText("Order status updated.").first()).toBeVisible();
    await expect(page.getByText("E2E confirm").first()).toBeVisible();
    // Cancel (restocks) behind a confirmation dialog.
    await pickSelect(page, "Move to", "Cancelled");
    await page.getByRole("button", { name: "Update status" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: /yes, cancelled/i }).click();
    await expect(page.getByText("Order status updated.").first()).toBeVisible();
    // CSV export (authorised) works.
    const csv = await page.request.get(`/api/admin/orders/export?q=${orderNumber}`);
    expect(csv.status()).toBe(200);
    expect(await csv.text()).toContain(orderNumber);
  });

  test("orders: consecutive status changes with the default next status persist and reach the customer", async () => {
    // Regression: the panel kept the previous target after a change, so every second update was rejected.
    const { orderNumber, orderUrl } = await placeGuestOrder(page);
    await page.goto(`/admin/orders?q=${orderNumber}`);
    await page.getByRole("link", { name: orderNumber }).first().click();
    await expect(page.getByRole("heading", { name: `Order ${orderNumber}` })).toBeVisible();
    const steps = ["Confirmed", "Processing", "Shipped", "Delivered", "Refunded"];
    for (let i = 0; i < steps.length - 1; i++) {
      await expect(page.getByLabel("Move to")).toHaveText(steps[i]!);
      await page.getByRole("button", { name: "Update status" }).click();
      // The panel advances only once the server has saved the change (the toast may still be showing from the last step).
      await expect(page.getByLabel("Move to")).toHaveText(steps[i + 1]!);
      await expect(page.getByText(/An order cannot move/)).toHaveCount(0);
    }
    // Persisted: survives a full reload, and the customer's order page shows it.
    await page.reload();
    await expect(page.getByLabel("Move to")).toHaveText("Refunded");
    const customer = await (await page.context().browser()!.newContext()).newPage();
    await customer.goto(orderUrl);
    await expect(customer.getByText("Delivered").first()).toBeVisible();
    await customer.context().close();
  });

  test("customers and enquiries are viewable", async () => {
    await page.goto("/admin/customers");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { name: "Customers" })).toBeVisible();
    await page.goto("/admin/enquiries");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { name: "Enquiries" })).toBeVisible();
    // A "Tell us what you need" sourcing request shows its structured fields (sourcing.spec.ts creates one).
    await page.goto("/admin/enquiries?type=SOURCING&q=e2e-sourcing");
    await page.waitForLoadState("networkidle");
    const rows = page.getByRole("table").getByRole("button", { name: "View", exact: true });
    if ((await rows.count()) > 0) {
      await rows.first().click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByText("Industrial product", { exact: true })).toBeVisible();
      await expect(dialog.getByText("Switzerland (CH)")).toBeVisible();
      await expect(dialog.getByText("500 pieces")).toBeVisible();
      await page.keyboard.press("Escape");
    }
    // A product idea shows the NDA request and its confidential file, which downloads intact (product-idea.spec.ts).
    await page.goto("/admin/enquiries?type=PRODUCT_IDEA&q=e2e-idea");
    await page.waitForLoadState("networkidle");
    const ideas = page.getByRole("table").getByRole("button", { name: "View", exact: true });
    if ((await ideas.count()) > 0) {
      await ideas.first().click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByText("A drawing or technical design", { exact: true })).toBeVisible();
      await expect(dialog.getByText(/Requested — sign before/)).toBeVisible();
      const link = dialog.getByRole("list", { name: "Confidential attachments" }).getByRole("link").first();
      await expect(link).toContainText("6-benzylaminopurine.webp");
      const res = await page.request.get((await link.getAttribute("href"))!);
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toBe("image/webp");
      expect(res.headers()["content-disposition"]).toMatch(/^attachment;/);
      expect(res.headers()["cache-control"]).toContain("no-store");
      await page.keyboard.press("Escape");
    }
  });

  test("update site content (announcement) and see it on the storefront", async () => {
    await page.goto("/admin/content");
    await page.waitForLoadState("networkidle");
    const card = page.locator("form").filter({ hasText: "Announcement bar" });
    const original = await card.getByLabel(/^Message/).inputValue();
    const wasOn = (await card.getByRole("switch").getAttribute("aria-checked")) === "true";
    const text = `E2E announcement ${RUN}`;
    if (!wasOn) await card.getByRole("switch").click();
    await card.getByLabel(/^Message/).fill(text);
    await card.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Settings saved.").first()).toBeVisible();
    const store = await page.context().newPage();
    await store.goto("/");
    // The marquee repeats items visually; only one copy is exposed to assistive technology.
    await expect(store.getByRole("region", { name: "Announcements" }).getByRole("link", { name: text })).toHaveCount(1);
    await store.close();
    // Restore.
    await card.getByLabel(/^Message/).fill(original);
    if (!wasOn) await card.getByRole("switch").click();
    await card.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Settings saved.").first()).toBeVisible();
  });

  test("edit the service fee schedule and see it on /services", async () => {
    await page.goto("/admin/content");
    await page.waitForLoadState("networkidle");
    const card = page.locator("form").filter({ hasText: "Services & fees" });
    const first = card.locator("fieldset").first();
    const title = first.getByLabel("Title");
    const from = first.getByLabel(/^From/);
    const [origTitle, origFrom] = [await title.inputValue(), await from.inputValue()];
    // Invalid amount is refused in the form.
    await from.fill("abc");
    await expect(first.getByText(/Check the amounts/)).toBeVisible();
    try {
      await title.fill(`E2E consultation ${RUN}`);
      await from.fill("80");
      await card.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText("Settings saved.").first()).toBeVisible();
      const store = await page.context().newPage();
      await store.goto("/services");
      const item = store.getByRole("list", { name: "Service fees" }).getByRole("listitem").first();
      await expect(item.getByRole("heading", { name: `1. E2E consultation ${RUN}` })).toBeVisible();
      await expect(item).toContainText("$80");
      await store.close();
    } finally {
      // Restore, even when an assertion failed.
      await title.fill(origTitle);
      await from.fill(origFrom);
      await card.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText("Settings saved.").first()).toBeVisible();
    }
  });

  test("delete the test product (archived because it has an order)", async () => {
    await page.goto(`/admin/products?q=${sku}`);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Product actions" }).first().click();
    await page.getByRole("menuitem", { name: "Delete…" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(page.getByText("Product has orders — archived instead.").first()).toBeVisible();
    await expect(page.getByText("Archived").first()).toBeVisible();
  });

  test("sign out ends the admin session", async () => {
    await page.goto("/admin");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: /^Account:/ }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto("/admin/orders");
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});
