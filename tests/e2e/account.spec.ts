import "dotenv/config";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { completeSignIn, latestMail } from "./support/otp";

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
  await completeSignIn(page, email, /\/account/);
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
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login/);
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/^E-mail/).fill(email);
  await page.getByLabel(/^Password/).fill("wrong-password-1");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page.getByRole("alert").filter({ hasText: /incorrect|invalid/i }).first()).toBeVisible();
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await completeSignIn(page, email, /\/account/);
  await page.context().close();
});

test("forgot password: OTP dialog with 60 s resend countdown, wrong code refused, reset dialog, new password works", async ({ browser, page }) => {
  test.setTimeout(150_000);
  const { page: customer, email } = await register(browser, "reset");
  await customer.context().close();

  // Unknown addresses get the same dialog (no account enumeration) and no e-mail.
  await hydrated(page, "/forgot-password");
  await page.getByLabel(/^E-mail/).fill(`nobody-${RUN}@example.com`);
  await page.getByRole("button", { name: "Send verification code" }).click();
  const otpDialog = page.getByRole("dialog", { name: "Verify Your Email" });
  await expect(otpDialog).toBeVisible();
  await expect(otpDialog.getByText("We have sent a verification code to your email address.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(otpDialog).toBeHidden();

  await page.getByLabel(/^E-mail/).fill(email);
  const sentAt = Date.now() - 1000;
  await page.getByRole("button", { name: "Send verification code" }).click();
  await expect(otpDialog).toBeVisible();
  await expect(otpDialog.getByText(/^e2••••••@example\.com$/)).toBeVisible();
  const first = await latestMail(email, sentAt, "password reset");
  expect(first.subject).toBe("PakBestCon Password Reset OTP");

  // 60-second resend countdown, then a new code that replaces the first.
  const resend = otpDialog.getByRole("button", { name: /Resend OTP/ });
  await expect(resend).toBeDisabled();
  await expect(resend).toHaveText(/Resend OTP in (60|59|58) seconds/);
  await page.waitForTimeout(2200);
  await expect(resend).toHaveText(/Resend OTP in 5[5-8] seconds/);

  // Incomplete and wrong codes are refused; the password dialog does not open.
  await otpDialog.getByLabel(/^Verification code/).fill("123");
  await otpDialog.getByRole("button", { name: "Verify OTP" }).click();
  await expect(otpDialog.getByText("Enter the 6-digit code from the e-mail.")).toBeVisible();
  await otpDialog.getByLabel(/^Verification code/).fill(first.code === "000000" ? "111111" : "000000");
  await otpDialog.getByRole("button", { name: "Verify OTP" }).click();
  await expect(otpDialog.getByRole("alert").filter({ hasText: "Incorrect code. 4 attempts left." })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Reset Your Password" })).toHaveCount(0);

  await expect(resend).toHaveText("Resend OTP", { timeout: 70_000 });
  await expect(resend).toBeEnabled();
  const resentAt = Date.now() - 500;
  await resend.click();
  await expect(otpDialog.getByText("A new code has been sent. Earlier codes no longer work.")).toBeVisible();
  await expect(resend).toHaveText(/Resend OTP in (60|59) seconds/);
  const second = await latestMail(email, resentAt, "password reset");
  if (second.code !== first.code) {
    await otpDialog.getByLabel(/^Verification code/).fill(first.code);
    await otpDialog.getByRole("button", { name: "Verify OTP" }).click();
    // The dialog now checks the new code record, so the old code simply no longer matches.
    await expect(otpDialog.getByRole("alert").filter({ hasText: "Incorrect code. 4 attempts left." })).toBeVisible();
  }
  await otpDialog.getByLabel(/^Verification code/).fill(second.code);
  await otpDialog.getByRole("button", { name: "Verify OTP" }).click();

  const resetDialog = page.getByRole("dialog", { name: "Reset Your Password" });
  await expect(resetDialog).toBeVisible();
  await expect(otpDialog).toHaveCount(0);
  await resetDialog.getByLabel(/^New Password/).fill(NEW_PASSWORD);
  await resetDialog.getByLabel(/^Confirm New Password/).fill(`${NEW_PASSWORD}x`);
  await resetDialog.getByRole("button", { name: "Reset Password" }).click();
  await expect(resetDialog.getByText("Passwords do not match")).toBeVisible();
  await resetDialog.getByLabel(/^Confirm New Password/).fill(NEW_PASSWORD);
  await resetDialog.getByRole("button", { name: "Reset Password" }).click();
  await expect(resetDialog.getByText(/Password reset successfully/)).toBeVisible();
  await expect(page).toHaveURL(/\/login\?reset=1/);
  await expect(page.getByText("Password updated. Please sign in with your new password.")).toBeVisible();

  // Old reset links land on the forgot-password page.
  await page.goto("/reset-password?token=abc");
  await expect(page).toHaveURL(/\/forgot-password$/);

  // Old password refused, new password accepted.
  await hydrated(page, "/login");
  await page.getByLabel(/^E-mail/).fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page.getByText("Incorrect e-mail or password.").first()).toBeVisible();
  await page.getByLabel(/^Password/).fill(NEW_PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/account/);
});

test("order history, favourites and customer isolation", async ({ browser }) => {
  const a = await register(browser, "owner");
  const orderNumber = await placeOrder(a.page);

  await hydrated(a.page, "/account/orders");
  await a.page.getByRole("link", { name: orderNumber }).first().click();
  await expect(a.page).toHaveURL(new RegExp(`/account/orders/${orderNumber}`));
  await expect(a.page.getByText("Straight-Fit Denim Jeans").first()).toBeVisible();

  await hydrated(a.page, PRODUCT);
  const fav = a.page.getByRole("button", { name: /Save Straight-Fit Denim Jeans to wishlist/ }).first();
  await fav.click();
  await expect(a.page.getByRole("button", { name: /Remove Straight-Fit Denim Jeans from wishlist/ }).first()).toBeVisible();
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
