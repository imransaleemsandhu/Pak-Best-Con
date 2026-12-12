// Usage: node scripts/qa/sweep.mjs [baseUrl]
// Visits key pages at every QA width (CLAUDE.md) and reports HTTP status, horizontal overflow and console errors.
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3100";
const WIDTHS = [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920, 2560];
const PATHS = ["/", "/shop", "/shop/surgical-instruments", "/product/leather-tassel-loafers-black", "/product/straight-fit-denim-jeans", "/cart", "/about", "/contact", "/login", "/register", "/divisions", "/wishlist"];

const browser = await chromium.launch({ channel: "chrome" });
const problems = [];
for (const width of WIDTHS) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  for (const path of PATHS) {
    errors.length = 0;
    const res = await page.goto(base + path, { waitUntil: "networkidle", timeout: 120000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (res?.status() !== 200 || overflow > 0 || errors.length) problems.push({ width, path, status: res?.status(), overflow, errors: errors.slice(0, 2) });
  }
  await page.close();
}
await browser.close();
console.log(problems.length ? JSON.stringify(problems, null, 1) : `OK: ${WIDTHS.length} widths × ${PATHS.length} pages — status 200, no overflow, no console errors`);
