import { expect, test, type Page } from "@playwright/test";

/**
 * Desktop header navigation (owner report 2026-12-16): the Shop / Our companies triggers are links, the mega menus
 * show their content on the first hover, exactly one item is highlighted, and the menus work by keyboard.
 * The blank-panel bug only showed on GPU compositing, so this spec also asserts the panel's motion contract: the
 * clipping panel never animates a transform (the rise plays on the content).
 */
const header = (page: Page) => page.locator("header");
const highlighted = (page: Page) => header(page).locator("nav [data-active]").allInnerTexts();
const panel = (page: Page) => header(page).locator("nav div[data-state=open][style*='viewport']");
/** Hover a menu trigger until its menu opens (the first hover can land before hydration on a cold dev server). */
async function openByHover(page: Page, name: string) {
  await expect(async () => {
    await page.mouse.move(700, 700);
    await page.getByRole("link", { name, exact: true }).first().hover();
    await expect(panel(page)).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 20_000 });
}

test.describe("header navigation", () => {
  test("menus open with content on first hover and the panel itself never moves", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    for (const [name, sample] of [["Shop", "Plant Growth Regulators"], ["Our companies", "IS Sandhu Surgical"]] as const) {
      await openByHover(page, name);
      await expect(panel(page).getByRole("link", { name: sample }).first()).toBeVisible();
      const panelAnimation = await panel(page).evaluate((el) => getComputedStyle(el).animationName);
      expect(panelAnimation).not.toBe("fade-up");
      await expect.poll(() => panel(page).evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    }
  });

  test("Shop and Our companies navigate on click, and one item is highlighted", async ({ page }) => {
    await page.goto("/about");
    await page.getByRole("link", { name: "Shop", exact: true }).first().click();
    await expect(page).toHaveURL(/\/shop$/);
    await expect.poll(() => highlighted(page)).toEqual(["Shop"]);
    // The pointer still rests on Shop after the click: hover must not reopen the menu over the new page.
    await page.mouse.move(5, 5).catch(() => {});
    const shopBox = (await page.getByRole("link", { name: "Shop", exact: true }).first().boundingBox())!;
    await page.mouse.move(shopBox.x + shopBox.width / 2, shopBox.y + shopBox.height / 2);
    await page.getByRole("link", { name: "Shop", exact: true }).first().click();
    await page.mouse.move(shopBox.x + shopBox.width / 2 + 2, shopBox.y + shopBox.height / 2, { steps: 4 });
    await page.waitForTimeout(800);
    await expect(panel(page)).toHaveCount(0);
    await page.getByRole("link", { name: "Our companies", exact: true }).first().click();
    await expect(page).toHaveURL(/\/divisions$/);
    await expect.poll(() => highlighted(page)).toEqual(["Our companies"]);

    await page.goto("/", { waitUntil: "networkidle" });
    await openByHover(page, "Shop");
    await panel(page).getByRole("link", { name: "Chemicals", exact: true }).click();
    await expect(page).toHaveURL(/\/shop\/chemicals$/);
    await expect.poll(() => highlighted(page)).toEqual(["Chemicals"]);
    await expect(panel(page)).toHaveCount(0);
  });

  test("keyboard: Arrow-Down opens the menu, Escape returns focus, Enter follows the link", async ({ page }) => {
    await page.goto("/about", { waitUntil: "networkidle" });
    await page.mouse.move(700, 700);
    const shop = page.getByRole("link", { name: "Shop", exact: true }).first();
    await shop.focus();
    await page.keyboard.press("ArrowDown");
    await expect(panel(page)).toBeVisible();
    await expect(page.locator(":focus")).toHaveText("Chemicals");
    await page.keyboard.press("Escape");
    await expect(panel(page)).toHaveCount(0);
    await expect(shop).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/shop$/);
  });
});
