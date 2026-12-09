import "dotenv/config";
import { createHash, randomBytes } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";
import pg from "pg";

/**
 * Customer account journeys: registration, sign-in, profile, addresses, password recovery, order history,
 * favourites and customer isolation. Test users are e2e-*@example.com (removed by `npm run test:e2e:cleanup`).
 */
const RUN = Date.now().toString(36);
const PASSWORD = "Customer-pass-123";
const NEW_PASSWORD = "Changed-pass-456";
const PRODUCT = "/product/straight-fit-denim-jeans";

async function hydrated(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}

async function register(browser: Browser, tag: string) {
  const page = await (await browser.newContext()).newPage();
  const email = `e2e-${tag}-${RUN}@example.com`;
  await hydrated(page, "/register");
  await page.getByLabel(/^Full name/).fill(`E2E ${tag}`);
  await page.getByLabel(/^E-mail/).fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByLabel(/^Confirm password/).fill(PASSWORD);
  await page.getByRole("button", { name: /create account/i }).click();
  await expect(page).toHaveURL(/\/account/);
  return { page, email };
}

async function placeOrder(page: Page): Promise<string> {
  await hydrated(page, PRODUCT);
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Checkout" }).click();
  await expect(page).toHaveURL(/\/checkout/);
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/^Mobile number/).fill("03001234567");
  await page.getByLabel(/^Street address/).fill("House 1, Test Road");
  await page.getByLabel(/^City/).fill("Karachi");
  await page.getByRole("combobox", { name: /Province/ }).click();
  await page.getByRole("option", { name: "Sindh" }).click();
  await page.getByRole("radio", { name: /Cash on delivery/ }).check();
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page).toHaveURL(/\/order\/PBC-/);
  return page.url().match(/PBC-\d{6}-[A-Z0-9]{5}/)![0];
}

test("account pages require sign-in and return the visitor afterwards", async ({ page }) => {
  for (const p of ["/account", "/account/orders", "/account/addresses", "/account/favourites", "/account/security"]) {
    await page.goto(p);
    await expect(page).toHaveURL(/\/login\?next=/);
  }
});

test("register, edit profile, manage addresses, sign out and sign in again", async ({ browser }) => {
  const { page, email } = await register(browser, "profile");

  await hydrated(page, "/account");
  await page.getByLabel(/^Mobile number/).fill("03111234567");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText(/saved|updated/i).first()).toBeVisible();

  await hydrated(page, "/account/addresses");
  await page.getByRole("button", { name: "Add address" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel(/^Label/).fill("Office");
  await dlg.getByLabel(/^Recipient name/).fill("E2E Profile");
  await dlg.getByLabel(/^Phone/).fill("03001234567");
  await dlg.getByLabel(/^City/).fill("Lahore");
  await dlg.getByLabel(/^Street address/).fill("12 Mall Road");
  await dlg.getByRole("combobox", { name: /Province/ }).click();
  await page.getByRole("option", { name: "Punjab" }).click();
  await dlg.getByRole("button", { name: "Save address" }).click();
  await expect(page.getByText("12 Mall Road")).toBeVisible();

  // Sign out via the header account menu, then sign in (a wrong password is rejected first).
  await page.getByRole("button", { name: /account/i }).first().click();
  await page.getByRole("menuitem", { name: /sign out/i }).click();
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login/);
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/^E-mail/).fill(email);
  await page.getByLabel(/^Password/).fill("wrong-password-1");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page.getByRole("alert").filter({ hasText: /incorrect|invalid/i }).first()).toBeVisible();
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/account/);
  await page.context().close();
});

test("password recovery: generic response, single-use reset link", async ({ browser, page }) => {
  const { page: customer, email } = await register(browser, "reset");
  await customer.context().close();

  // The response is identical for unknown and known addresses (no account enumeration).
  for (const address of [`nobody-${RUN}@example.com`, email]) {
    await hydrated(page, "/forgot-password");
    await page.getByLabel(/^E-mail/).fill(address);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText(/If an account exists for that e-mail/i)).toBeVisible();
  }

  // E-mail delivery is a console provider locally, so mint a token the same way the server does.
  const token = randomBytes(32).toString("base64url");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query(
      `INSERT INTO "PasswordResetToken" (id, "tokenHash", "userId", "expiresAt")
       SELECT $1, $2, id, now() + interval '30 minutes' FROM "User" WHERE email = $3`,
      [`e2e${RUN}${Math.random().toString(36).slice(2, 8)}`, createHash("sha256").update(token).digest("hex"), email],
    );
  } finally {
    await client.end();
  }

  await hydrated(page, `/reset-password?token=${token}`);
  await page.getByLabel(/^New password/).fill(NEW_PASSWORD);
  await page.getByLabel(/^Confirm new password/).fill(NEW_PASSWORD);
  await page.getByRole("button", { name: /password/i }).last().click();
  await expect(page).toHaveURL(/\/login\?reset=1/);

  await page.waitForLoadState("networkidle");
  await page.getByLabel(/^E-mail/).fill(email);
  await page.getByLabel(/^Password/).fill(NEW_PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/account/);

  // The same link cannot be used twice.
  await hydrated(page, `/reset-password?token=${token}`);
  await page.getByLabel(/^New password/).fill("Another-pass-789");
  await page.getByLabel(/^Confirm new password/).fill("Another-pass-789");
  await page.getByRole("button", { name: /password/i }).last().click();
  await expect(page.getByText(/invalid or has expired/i).first()).toBeVisible();
});

test("order history, favourites and customer isolation", async ({ browser }) => {
  const a = await register(browser, "owner");
  const orderNumber = await placeOrder(a.page);

  await hydrated(a.page, "/account/orders");
  await a.page.getByRole("link", { name: orderNumber }).first().click();
  await expect(a.page).toHaveURL(new RegExp(`/account/orders/${orderNumber}`));
  await expect(a.page.getByText("Straight-Fit Denim Jeans").first()).toBeVisible();

  await hydrated(a.page, PRODUCT);
  const fav = a.page.getByRole("button", { name: /Save Straight-Fit Denim Jeans to favourites/ }).first();
  await fav.click();
  await expect(a.page.getByRole("button", { name: /Remove Straight-Fit Denim Jeans from favourites/ }).first()).toBeVisible();
  await hydrated(a.page, "/account/favourites");
  await expect(a.page.getByText("Straight-Fit Denim Jeans").first()).toBeVisible();

  // Another customer can see neither the order (account route) nor the public order page without its token.
  const b = await register(browser, "other");
  const own = await b.page.goto(`/account/orders/${orderNumber}`);
  expect(own?.status()).toBe(404);
  const pub = await b.page.request.get(`/order/${orderNumber}`);
  expect(pub.status()).toBe(404);
  await hydrated(b.page, "/account/orders");
  await expect(b.page.getByText(orderNumber)).toHaveCount(0);

  await a.page.context().close();
  await b.page.context().close();
});
