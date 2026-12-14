import "dotenv/config";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { completeSignIn, latestMail } from "./support/otp";

/**
 * Logout (customer and admin), e-mail OTP verification and admin user management.
 * Test users are e2e-*@example.com (removed by `npm run test:e2e:cleanup`). The server under test must deliver
 * e-mail to the test outbox (EMAIL_PROVIDER=outbox, same EMAIL_OUTBOX_DIR): verification is mandatory.
 */
const ADMIN_EMAIL = (process.env.ADMIN_ALLOWED_EMAILS ?? "").split(",")[0]!.trim();
const ADMIN_PASSWORD = process.env.ADMIN_BOOTSTRAP_PASSWORD ?? "";
const RUN = Date.now().toString(36);
const PASSWORD = "Customer-pass-123";

async function hydrated(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}

async function fillRegistration(page: Page, name: string, email: string) {
  await hydrated(page, "/register");
  await page.getByLabel(/^Full name/).fill(name);
  await page.getByLabel(/^E-mail/).fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByLabel(/^Confirm password/).fill(PASSWORD);
  await page.getByRole("button", { name: /create account/i }).click();
}

async function registerCustomer(browser: Browser, tag: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const email = `e2e-${tag}-${RUN}@example.com`;
  await fillRegistration(page, `E2E ${tag}`, email);
  await completeSignIn(page, email, /\/account/);
  return { context, page, email };
}

async function signIn(page: Page, url: "/login" | "/admin/login", email: string, password: string) {
  await hydrated(page, url);
  await page.getByLabel(/^E-mail/).fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
}

async function pickSelect(page: Page, label: string | RegExp, option: string | RegExp) {
  await page.getByLabel(label).click();
  await page.getByRole("option", { name: option }).first().click();
  await expect(page.getByRole("listbox")).toBeHidden();
}

test.describe("logout", () => {
  test("customer: sign out lands on the login page, ends the session and Back cannot reopen the account", async ({ browser }) => {
    const { context, page } = await registerCustomer(browser, "logout");
    await hydrated(page, "/account/orders");
    const old = (await context.cookies()).find((c) => c.name === "pbc_session");
    expect(old).toBeTruthy();
    await page.evaluate(() => window.localStorage.setItem("pbc:wishlist", "[]"));

    await page.getByRole("navigation", { name: "Account" }).getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    expect((await context.cookies()).some((c) => c.name === "pbc_session")).toBe(false);
    expect(await page.evaluate(() => window.localStorage.getItem("pbc:wishlist"))).toBeNull();

    // Back does not show the account again: the server re-checks and sends the visitor to sign in.
    await page.goBack();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

    // The old session token is invalid on the server, not merely deleted from this browser.
    const replay = await browser.newContext();
    await replay.addCookies([old!]);
    const p2 = await replay.newPage();
    await p2.goto("/account");
    await expect(p2).toHaveURL(/\/login\?next=/);
    await replay.close();
    await context.close();
  });

  test("admin: sign out lands on the admin login and the old admin session is refused", async ({ browser }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Admin credentials not configured in .env");
    const context = await browser.newContext();
    const page = await context.newPage();
    await signIn(page, "/admin/login", ADMIN_EMAIL, ADMIN_PASSWORD);
    await completeSignIn(page, ADMIN_EMAIL, /\/admin$/);
    await hydrated(page, "/admin/orders");
    const old = (await context.cookies()).find((c) => c.name === "pbc_admin");
    expect(old).toBeTruthy();

    await page.getByRole("button", { name: /^Account:/ }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    expect((await context.cookies()).some((c) => c.name === "pbc_admin")).toBe(false);
    await page.goBack();
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByRole("heading", { name: "Admin sign in" })).toBeVisible();

    const replay = await browser.newContext();
    await replay.addCookies([old!]);
    const p2 = await replay.newPage();
    await p2.goto("/admin/orders");
    await expect(p2).toHaveURL(/\/admin\/login/);
    await replay.close();
    await context.close();
  });
});

test.describe("e-mail OTP", () => {

  test("registration: the e-mailed code is required; wrong code refused; resend replaces the code; right code signs in", async ({ browser }) => {
    test.setTimeout(150_000);
    const context = await browser.newContext();
    const page = await context.newPage();
    const email = `e2e-otp-${RUN}@example.com`;
    const t0 = Date.now() - 1000;
    await fillRegistration(page, "E2E OTP", email);
    await expect(page).toHaveURL(/\/verify-email$/);
    await page.waitForLoadState("networkidle");
    // The page shows a masked address, never the full one.
    await expect(page.getByText(/^e2•+@example\.com$/)).toBeVisible();
    await expect(page.getByText(email)).toHaveCount(0);

    const first = await latestMail(email, t0);
    expect(first.subject).toBe("PakBestCon Email Verification OTP");
    expect(first.subject).not.toContain(first.code); // no code in lock-screen previews
    expect(first.html).toContain("Do not share this code");
    expect(first.html).toContain("5 minutes");

    // No session yet: the password step alone does not sign in.
    const probe = await context.newPage();
    await probe.goto("/account");
    await expect(probe).toHaveURL(/\/login\?next=/);
    await probe.close();

    const wrong = first.code === "000000" ? "111111" : "000000";
    await page.getByLabel(/^Verification code/).fill(wrong);
    await page.getByRole("button", { name: "Verify e-mail" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Incorrect code. 4 attempts left." })).toBeVisible();
    await expect(page).toHaveURL(/\/verify-email$/);

    // Resend is held back by the cooldown, then sends a new code that replaces the first one.
    const resend = page.getByRole("button", { name: /resend code/i });
    await expect(resend).toBeDisabled();
    await expect(resend).toHaveText(/Resend code in \d+s/);
    await expect(resend).toBeEnabled({ timeout: 75_000 });
    const t1 = Date.now();
    await resend.click();
    await expect(page.getByText("A new code has been sent. Earlier codes no longer work.")).toBeVisible();
    const second = await latestMail(email, t1 - 1);
    expect(second.code).toMatch(/^\d{6}$/);
    if (second.code !== first.code) {
      await page.getByLabel(/^Verification code/).fill(first.code);
      await page.getByRole("button", { name: "Verify e-mail" }).click();
      await expect(page.getByRole("alert").filter({ hasText: /Incorrect code/ })).toBeVisible();
    }

    await page.getByLabel(/^Verification code/).fill(second.code);
    await page.getByRole("button", { name: "Verify e-mail" }).click();
    await expect(page).toHaveURL(/\/account/);
    // The finished verification cannot be reopened.
    await page.goto("/verify-email");
    await expect(page).toHaveURL(/\/account/);
    await context.close();
  });

  test("an unverified account is asked for a code when it signs in", async ({ browser }) => {
    test.setTimeout(120_000);
    const email = `e2e-otplogin-${RUN}@example.com`;
    const a = await browser.newContext();
    const pa = await a.newPage();
    await fillRegistration(pa, "E2E OTP login", email);
    await expect(pa).toHaveURL(/\/verify-email$/);
    await a.close(); // abandoned without entering the code

    // Registering again does not create a second account; it points to sign-in instead.
    const c = await browser.newContext();
    const pc = await c.newPage();
    await fillRegistration(pc, "E2E duplicate", email);
    await expect(pc.getByText(/already registered but not verified/).first()).toBeVisible();
    await expect(pc).toHaveURL(/\/register$/);
    // Unverified: no protected page opens.
    for (const url of ["/account", "/account/orders", "/account/addresses"]) {
      await pc.goto(url);
      await expect(pc).toHaveURL(/\/login\?next=/);
    }
    await c.close();

    // Wait out the resend cooldown, then sign in with the password: a new code is required.
    await new Promise((r) => setTimeout(r, 61_000));
    const b = await browser.newContext();
    const pb = await b.newPage();
    const t0 = Date.now() - 1000;
    await signIn(pb, "/login", email, PASSWORD);
    await expect(pb).toHaveURL(/\/verify-email$/);
    await completeSignIn(pb, email, /\/account/, t0);
    await b.close();
  });
});

test.describe("admin user management", () => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "Admin credentials not configured in .env");

  test("all users with search, filters and details; role change; staff and customers are kept out", async ({ browser }) => {
    test.setTimeout(150_000);
    const cust = await registerCustomer(browser, "users");
    const name = `E2E users`;

    // A customer session cannot open user management.
    await cust.page.goto("/admin/users");
    await expect(cust.page).toHaveURL(/\/admin\/login/);

    const admin = await browser.newContext();
    const ap = await admin.newPage();
    await signIn(ap, "/admin/login", ADMIN_EMAIL, ADMIN_PASSWORD);
    await completeSignIn(ap, ADMIN_EMAIL, /\/admin$/);
    await hydrated(ap, "/admin/users");
    await expect(ap.getByRole("heading", { name: "Users", exact: true })).toBeVisible();

    // Staff and administrators are listed, not only customers.
    await pickSelect(ap, "Roles", "Administrators");
    await expect(ap).toHaveURL(/[?&]role=ADMIN/);
    await expect(ap.getByText(ADMIN_EMAIL).first()).toBeVisible();

    await hydrated(ap, "/admin/users");
    await ap.getByRole("searchbox", { name: "Search" }).fill(cust.email);
    await ap.getByRole("button", { name: "Search", exact: true }).click();
    await expect(ap.getByText(cust.email).first()).toBeVisible();
    await pickSelect(ap, "Roles", "Customers");
    await expect(ap.getByText(cust.email).first()).toBeVisible();
    // Role, status and verification are rendered as labels (server-rendered, not only in client controls).
    await expect(ap.getByRole("main").getByText("Customer", { exact: true }).first()).toBeVisible();
    await expect(ap.getByRole("main").getByText("Verified", { exact: true }).first()).toBeVisible();
    await pickSelect(ap, "Statuses", "Active");
    await expect(ap.getByText(cust.email).first()).toBeVisible();
    await pickSelect(ap, "Roles", "Staff");
    await expect(ap.getByText("No users match these filters.").first()).toBeVisible();
    await pickSelect(ap, "Roles", "Customers");

    await ap.getByRole("link", { name }).first().click();
    await expect(ap.getByRole("heading", { name })).toBeVisible();
    const userUrl = ap.url();
    await expect(ap.getByText(/^Yes, /).first()).toBeVisible();
    await expect(ap.getByText("Registered", { exact: true })).toBeVisible();
    await expect(ap.getByRole("main").getByText(/^Customer ·/).first()).toBeVisible();
    // No secrets in the page.
    const html = await ap.content();
    expect(html).not.toMatch(/passwordHash|tokenHash|\$argon2/);

    // Promote to staff (confirmed).
    await pickSelect(ap, /^Role/, "Staff");
    await ap.getByRole("alertdialog").getByRole("button", { name: "Change role" }).click();
    await expect(ap.getByText(/Role updated/).first()).toBeVisible();
    await ap.reload();
    await expect(ap.getByLabel(/^Role/)).toHaveText(/Staff/);

    // The user was signed out everywhere.
    await cust.page.goto("/account");
    await expect(cust.page).toHaveURL(/\/login/);

    // Staff can use the admin area but not user management.
    const staff = await browser.newContext();
    const sp = await staff.newPage();
    await signIn(sp, "/admin/login", cust.email, PASSWORD);
    await completeSignIn(sp, cust.email, /\/admin$/);
    await expect(sp.getByRole("link", { name: "Users", exact: true })).toHaveCount(0);
    await sp.goto("/admin/users");
    await expect(sp).toHaveURL(/\/admin\?denied=1/);
    await sp.goto(userUrl);
    await expect(sp).toHaveURL(/\/admin\?denied=1/);
    await staff.close();

    // The administrator's own account is read-only here (no self-escalation or self-lockout).
    await hydrated(ap, `/admin/users?q=${encodeURIComponent(ADMIN_EMAIL)}`);
    await ap.getByRole("main").locator('a[href^="/admin/users/"]').first().click();
    await expect(ap.getByText(/This is your own account/)).toBeVisible();
    await expect(ap.getByRole("button", { name: /deactivate account/i })).toHaveCount(0);

    // Deactivate and reactivate the test user, then restore the customer role.
    await hydrated(ap, userUrl);
    await ap.getByRole("button", { name: "Deactivate account" }).click();
    await ap.getByRole("alertdialog").getByRole("button", { name: "Deactivate account" }).click();
    await expect(ap.getByText(/Account deactivated/).first()).toBeVisible();
    await expect(ap.getByText("Deactivated").first()).toBeVisible();
    await ap.getByRole("button", { name: "Activate account" }).click();
    await ap.getByRole("alertdialog").getByRole("button", { name: "Activate account" }).click();
    await expect(ap.getByText(/Account activated/).first()).toBeVisible();
    await pickSelect(ap, /^Role/, "Customer");
    await ap.getByRole("alertdialog").getByRole("button", { name: "Change role" }).click();
    await expect(ap.getByText(/Role updated/).first()).toBeVisible();

    await admin.close();
    await cust.context.close();
  });
});
