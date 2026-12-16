import { expect, test } from "@playwright/test";

test.describe("global sourcing: fee schedule and requirement form", () => {
  test("fee schedule lists the five services and links to a pre-selected request", async ({ page }) => {
    await page.goto("/services");
    await expect(page.getByRole("heading", { level: 1, name: /Global business solutions/ })).toBeVisible();
    const fees = page.getByRole("list", { name: "Service fees" }).getByRole("listitem");
    await expect(fees).toHaveCount(5);
    await expect(fees.nth(0)).toContainText("$75");
    await expect(fees.nth(3)).toContainText("$500–1,000");
    await expect(fees.nth(4)).toContainText("3–7%");
    await fees.nth(2).getByRole("link", { name: /Request this service/ }).click();
    await expect(page).toHaveURL(/\/sourcing\?service=product-sourcing/);
    await expect(page.locator("#src-service")).toContainText("Global product sourcing");
  });

  test("homepage services section links to a pre-selected request", async ({ page }) => {
    await page.goto("/");
    const section = page.locator("section", { has: page.locator("#services-heading") });
    await expect(section.getByRole("heading", { name: "Business solutions worldwide" })).toBeVisible();
    await expect(section.getByRole("link", { name: /Monthly consultancy retainer/ })).toContainText("$500–1,000");
    await section.getByRole("link", { name: /Monthly consultancy retainer/ }).click();
    await expect(page).toHaveURL(/\/sourcing\?service=monthly-retainer/);
    await expect(page.locator("#src-service")).toContainText("Monthly consultancy retainer");
  });

  test("validates and submits a requirement", async ({ page }) => {
    await page.goto("/sourcing");
    await expect(page.getByRole("heading", { level: 1, name: "Tell us what you need" })).toBeVisible();
    await page.getByRole("button", { name: /Send my requirement/i }).click();
    await expect(page.getByText("Please choose what you need")).toBeVisible();
    await expect(page.getByText("Please choose the destination country")).toBeVisible();

    await page.locator("#src-need").click();
    await page.getByRole("option", { name: "Industrial product" }).click();
    await page.locator("#src-country").click();
    await page.getByRole("option", { name: "Switzerland (CH)" }).click();
    await expect(page.locator("#src-country")).toContainText("Switzerland");
    await page.getByLabel(/Describe the product/).fill("E2E stainless steel ball valves, DN50 PN16, with material certificates.");
    await page.getByLabel("Required quantity").fill("500 pieces");
    await page.getByLabel("Target budget or price").fill("US$12 per unit");
    await page.getByLabel(/Your name/).fill("E2E Sourcing Buyer");
    await page.getByLabel("Phone / WhatsApp").fill("12");
    await page.getByRole("button", { name: /Send my requirement/i }).click();
    await expect(page.getByText(/phone number with its country code/)).toBeVisible();
    await page.getByLabel("Phone / WhatsApp").fill("+41 44 123 45 67");
    await page.getByLabel("E-mail").fill(`e2e-sourcing-${Date.now()}@example.com`);
    await page.getByRole("button", { name: /Send my requirement/i }).click();
    await expect(page.getByRole("status")).toContainText("your requirement has been received");
  });
});
