import path from "node:path";
import { expect, test } from "@playwright/test";

const DRAWING = path.resolve("public/images/chemicals/6-benzylaminopurine.webp");

test.describe("submit your product idea / sample", () => {
  test("homepage and services page link to the idea service", async ({ page }) => {
    await page.goto("/");
    const section = page.locator("section", { has: page.locator("#idea-home-heading") });
    await expect(section.getByRole("heading", { name: /We don’t only find products/ })).toBeVisible();
    await expect(section.getByRole("list", { name: "Your idea is protected" }).getByRole("listitem")).toHaveCount(3);
    await section.getByRole("link", { name: "Submit your product idea" }).click();
    await expect(page).toHaveURL(/\/product-idea$/);
    await expect(page.getByRole("heading", { level: 1, name: "Submit your product idea or sample" })).toBeVisible();

    await page.goto("/services");
    await page.getByRole("link", { name: "Submit your idea" }).click();
    await expect(page).toHaveURL(/\/product-idea$/);
  });

  test("validates, attaches files and submits an idea with an NDA request", async ({ page }) => {
    await page.goto("/product-idea");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: /Submit my idea/i }).click();
    await expect(page.getByText("Please choose what you are sending")).toBeVisible();
    await expect(page.getByText("Please choose your country")).toBeVisible();

    await page.locator("#idea-kind").click();
    await page.getByRole("option", { name: "A drawing or technical design" }).click();
    await page.locator("#idea-country").click();
    await page.getByRole("option", { name: "Germany (DE)" }).click();
    await page.getByLabel(/Product name/).fill("E2E folding step stool");
    await page.getByLabel(/Describe your idea/).fill("E2E aluminium folding stool, two steps, 150 kg load, anodised finish.");
    await page.getByLabel("Expected quantity").fill("1,000 pieces");

    // A file of the wrong type is refused in the browser; a valid one is listed and can be removed again.
    const picker = page.locator('input[type="file"]');
    await picker.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
    await expect(page.getByText(/"notes.txt" is not a JPEG/)).toBeVisible();
    await picker.setInputFiles(DRAWING);
    const files = page.getByRole("list", { name: "Attached files" });
    await expect(files.getByRole("listitem")).toHaveCount(1);
    await picker.setInputFiles({ name: "extra.png", mimeType: "image/png", buffer: Buffer.from("x") });
    await files.getByRole("button", { name: "Remove extra.png" }).click();
    await expect(files.getByRole("listitem")).toHaveCount(1);

    await page.getByRole("checkbox", { name: /non-disclosure agreement/ }).click();
    await page.getByRole("checkbox", { name: /physical sample/ }).click();
    await page.getByLabel(/Your name/).fill("E2E Idea Sender");
    await page.getByLabel("Phone / WhatsApp").fill("+49 30 1234567");
    await page.getByRole("button", { name: /Submit my idea/i }).click();
    await expect(page.getByRole("alert").filter({ hasText: /We send the NDA by e-mail/ })).toBeVisible();
    await page.getByLabel("E-mail", { exact: true }).fill(`e2e-idea-${Date.now()}@example.com`);
    await page.getByRole("button", { name: /Submit my idea/i }).click();
    // Scoped: in development Next.js adds its own role="status" "Rendering…" indicator.
    await expect(page.getByRole("region", { name: "Tell us about your product" }).getByRole("status")).toContainText("received in confidence");
  });

  test("a disguised file is refused by the server", async ({ page }) => {
    await page.goto("/product-idea");
    await page.waitForLoadState("networkidle");
    await page.locator("#idea-kind").click();
    await page.getByRole("option", { name: "A product idea or concept" }).click();
    await page.locator("#idea-country").click();
    await page.getByRole("option", { name: "Canada (CA)" }).click();
    await page.getByLabel(/Product name/).fill("E2E disguised file");
    await page.getByLabel(/Describe your idea/).fill("E2E this upload pretends to be an image but is not one.");
    await page.locator('input[type="file"]').setInputFiles({ name: "photo.jpg", mimeType: "image/jpeg", buffer: Buffer.from("<html>not an image</html>") });
    await page.getByLabel(/Your name/).fill("E2E Idea Sender");
    await page.getByLabel("E-mail", { exact: true }).fill(`e2e-idea-bad-${Date.now()}@example.com`);
    await page.getByRole("button", { name: /Submit my idea/i }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Only JPEG, PNG, WebP or PDF" })).toBeVisible();
  });

  test("attachments are not downloadable without an admin session", async ({ request }) => {
    const res = await request.get("/api/admin/enquiries/attachments/clabc1234567890abcdefghij");
    expect(res.status()).toBe(403);
  });
});
