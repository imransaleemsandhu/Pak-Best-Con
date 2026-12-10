import { expect, test, type Page } from "@playwright/test";
import { completeSignIn } from "./support/otp";

/**
 * Wishlist: the heart on a product card only toggles (never opens the product), works for guests, shows a count
 * in the header, lists items on /wishlist and is merged into the account on registration/sign-in.
 * Test users are e2e-*@example.com (removed by `npm run test:e2e:cleanup`).
 */
const RUN = Date.now().toString(36);
const PASSWORD = "Customer-pass-123";

async function hydrated(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}

const headerWishlist = (page: Page) => page.getByRole("banner").getByRole("link", { name: /^Wishlist, \d+ items?$/ });

test("guest heart on a product card saves without navigating, and the list follows into the account", async ({ page }) => {
  await hydrated(page, "/shop");
  const shopUrl = page.url();
  await expect(headerWishlist(page)).toHaveAccessibleName("Wishlist, 0 items");

  const heart = page.getByRole("button", { name: /^Save .+ to wishlist$/ }).first();
  const productName = (await heart.getAttribute("aria-label"))!.replace(/^Save (.+) to wishlist$/, "$1");
  await heart.click();

  // Stays on the listing; the heart is pressed; the header counts it.
  await expect(page).toHaveURL(shopUrl);
  await expect(page.getByRole("button", { name: `Remove ${productName} from wishlist` }).first()).toHaveAttribute("aria-pressed", "true");
  await expect(headerWishlist(page)).toHaveAccessibleName("Wishlist, 1 item");

  // Survives a reload (browser storage) and appears on the wishlist page.
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(headerWishlist(page)).toHaveAccessibleName("Wishlist, 1 item");
  await headerWishlist(page).click();
  await expect(page).toHaveURL(/\/wishlist$/);
  await expect(page.getByRole("heading", { name: productName })).toBeVisible();

  // Registering merges the guest list into the new account.
  await hydrated(page, "/register");
  await page.getByLabel(/^Full name/).fill("E2E wishlist");
  await page.getByLabel(/^E-mail/).fill(`e2e-wishlist-${RUN}@example.com`);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByLabel(/^Confirm password/).fill(PASSWORD);
  await page.getByRole("button", { name: /create account/i }).click();
  await completeSignIn(page, `e2e-wishlist-${RUN}@example.com`, /\/account/);
  await expect(page.getByText("Wishlist saved to your account", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.localStorage.getItem("pbc:wishlist"))).toBeNull();

  await hydrated(page, "/account/favourites");
  await expect(page.getByRole("heading", { name: productName })).toBeVisible();

  // Removing it on the wishlist page empties the list straight away.
  await hydrated(page, "/wishlist");
  await page.getByRole("button", { name: `Remove ${productName} from wishlist` }).click();
  await expect(page.getByText("Your wishlist is empty")).toBeVisible();
  await expect(headerWishlist(page)).toHaveAccessibleName("Wishlist, 0 items");
});
