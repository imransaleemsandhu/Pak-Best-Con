// Usage: node scripts/qa/scroll-shots.mjs <outDir> <width> <height> <path> <selector> [baseUrl]
// Scrolls a section through the viewport and captures frames at 0/35/70% of its scroll span (checks pinned/3D sections).
import { chromium } from "@playwright/test";
const [outDir, width, height, path, selector, base = "http://localhost:3100"] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: Number(width), height: Number(height) } });
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(base + path, { waitUntil: "networkidle", timeout: 120000 });
const top = await page.locator(selector).evaluate((el) => el.getBoundingClientRect().top + scrollY);
const span = await page.locator(selector).evaluate((el) => Math.max(0, el.offsetHeight - innerHeight));
for (const f of [0, 0.35, 0.7]) {
  await page.evaluate((y) => scrollTo(0, y), top + span * f);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${outDir}/scroll-${width}-${Math.round(f * 100)}.png` });
}
console.log(JSON.stringify({ errors, canvas: await page.locator(`${selector} canvas`).count() }));
await browser.close();
