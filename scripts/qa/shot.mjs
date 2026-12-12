// Usage: node scripts/qa/shot.mjs <outDir> <width> <path> [path...]
// Captures full-page screenshots with the installed Chrome and reports console errors + horizontal overflow.
// QA_ADMIN=1 signs in to /admin first using ADMIN_BOOTSTRAP_PASSWORD from .env (never printed).
import "dotenv/config";
import { chromium } from "@playwright/test";
const [outDir, width, ...paths] = process.argv.slice(2);
const base = process.env.QA_BASE_URL ?? "http://localhost:3100";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: Number(width), height: 900 } });
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
if (process.env.QA_ADMIN) {
  await page.goto(`${base}/admin/login`, { waitUntil: "networkidle", timeout: 120000 });
  await page.getByLabel(/^E-mail/).fill((process.env.ADMIN_ALLOWED_EMAILS ?? "").split(",")[0].trim());
  await page.getByLabel(/^Password/).fill(process.env.ADMIN_BOOTSTRAP_PASSWORD ?? "");
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/admin/login"), { timeout: 60000 });
}
for (const p of paths) {
  errors.length = 0;
  const url = p === "home" ? "/" : p.startsWith("/") ? p : `/${p}`;
  const res = await page.goto(`${base}${url}`, { waitUntil: "networkidle", timeout: 120000 });
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0, 0); });
  await page.waitForTimeout(700);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const name = `${p.replace(/[^a-z0-9]+/gi, "_") || "home"}-${width}.png`;
  await page.screenshot({ path: `${outDir}/${name}`, fullPage: true });
  console.log(JSON.stringify({ path: p, status: res?.status(), finalUrl: new URL(page.url()).pathname, overflow, errors: [...errors] }));
}
await browser.close();
