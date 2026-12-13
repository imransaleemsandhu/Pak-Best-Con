import { expect, test, type Page } from "@playwright/test";
import { completeSignIn } from "./support/otp";

/**
 * Cloudflare Turnstile on the public forms. Runs only against a server configured with Cloudflare's official test keys
 * (site 1x00000000000000000000AA, secret 1x0000000000000000000000000000000AA) and E2E_TURNSTILE=1 in the test
 * environment. The other specs run against a server without Turnstile, because the widget keeps a connection open
 * and `networkidle` never settles while it is on the page.
 */
test.skip(process.env.E2E_TURNSTILE !== "1", "set E2E_TURNSTILE=1 and start the server with the Turnstile test keys");

const RUN = Date.now().toString(36);
const PASSWORD = "Customer-pass-123";

async function openWithWidget(page: Page, url: string) {
  await page.goto(url);
  await expect(page.getByTestId("turnstile")).toBeAttached();
  // The widget writes its token into a hidden input once the (test) challenge passes.
  await expect.poll(() => page.locator('[name="cf-turnstile-response"]').first().inputValue(), { timeout: 20_000 }).not.toBe("");
}

test("every public form renders the security check", async ({ page }) => {
  for (const url of ["/login", "/register", "/forgot-password", "/admin/login", "/contact"]) {
    await openWithWidget(page, url);
  }
});

test("the server refuses requests without a valid token, even when the form is bypassed", async ({ page, baseURL }) => {
  await page.goto("/forgot-password");
  const headers = { Origin: new URL(baseURL!).origin, "Content-Type": "application/json" };
  const missing = await page.request.post("/api/auth/generate-otp", { headers, data: { email: "nobody@example.com" } });
  expect(missing.status()).toBe(400);
  expect((await missing.json()).code).toBe("VALIDATION");
  // Rejection of forged/expired tokens is covered in tests/unit/turnstile.test.ts: the always-pass test secret used
  // here accepts any token, so it cannot demonstrate that.
});

test("sign-in passes the check and reaches the password verification", async ({ page }) => {
  await openWithWidget(page, "/login");
  await page.getByLabel(/^E-mail/).fill(`e2e-ts-nobody-${RUN}@example.com`);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  // Past the security check the server answers about the credentials, not about Turnstile.
  await expect(page.getByRole("alert").filter({ hasText: /e-mail or password/i })).toBeVisible();
});

test("registration with the check leads to e-mail verification", async ({ page }) => {
  const email = `e2e-ts-${RUN}@example.com`;
  await openWithWidget(page, "/register");
  await page.getByLabel(/^Full name/).fill("E2E Turnstile");
  await page.getByLabel(/^E-mail/).fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByLabel(/^Confirm password/).fill(PASSWORD);
  await page.getByRole("button", { name: /create account/i }).click();
  await completeSignIn(page, email, /\/account/);
});
