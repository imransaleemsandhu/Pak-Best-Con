// Cross-browser interaction smoke test for the storefront theme (Chrome, Edge, Firefox, WebKit).
//   node scripts/qa/cross-browser.mjs <baseUrl> <outDir>
// Per engine, desktop 1440 and mobile 390: home loads without console errors or horizontal overflow; hero next/prev
// changes slide; search opens and closes with Escape; cart drawer opens/closes; mobile drawer disclosure works;
// product page zoom dialog opens; reduced motion stops the marquee and hero autoplay. Screenshots per engine.
import { chromium, firefox, webkit } from "@playwright/test";

const [base, outDir] = process.argv.slice(2);
const engines = [
  ["chrome", () => chromium.launch({ channel: "chrome" })],
  ["edge", () => chromium.launch({ channel: "msedge" })],
  ["firefox", () => firefox.launch()],
  ["webkit", () => webkit.launch()],
];
const results = [];
for (const [name, launch] of engines) {
  const browser = await launch();
  for (const width of [1440, 390]) {
    const r = { engine: name, width, checks: {}, errors: [] };
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, ...(width < 500 && name !== "firefox" ? { isMobile: true, hasTouch: true } : {}) });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => r.errors.push(String(e).slice(0, 160)));
    page.on("console", (m) => m.type() === "error" && r.errors.push(m.text().slice(0, 160)));
    const check = async (label, fn) => {
      try {
        await fn();
        r.checks[label] = "ok";
      } catch (e) {
        r.checks[label] = `FAIL ${String(e.message ?? e).split("\n")[0].slice(0, 140)}`;
      }
    };
    await page.goto(`${base}/`, { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(1500);
    await check("overflow", async () => {
      const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (o > 0) throw new Error(`overflow ${o}px`);
    });
    await check("hero", async () => {
      const active = () => page.locator(".hero-slide[data-active='true'] .hero-copy > :first-child").first().textContent();
      const before = await active();
      if (width >= 640) await page.getByRole("button", { name: "Next slide" }).click();
      else await page.getByRole("tab", { name: /^Slide 2/ }).click();
      await page.waitForTimeout(900);
      if ((await active()) === before) throw new Error("slide did not change");
    });
    await check("search", async () => {
      await page.getByRole("button", { name: "Search products" }).click();
      const box = page.getByRole("dialog").getByRole("combobox", { name: "Search products" });
      await box.waitFor({ state: "visible", timeout: 8000 });
      await box.fill("forceps");
      await page.getByRole("dialog").getByRole("option").first().waitFor({ state: "visible", timeout: 15000 });
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").waitFor({ state: "detached", timeout: 8000 });
    });
    await check("cart", async () => {
      await page.getByRole("button", { name: /^Open cart/ }).click();
      await page.getByRole("dialog", { name: /Your cart/ }).waitFor({ state: "visible", timeout: 8000 });
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").waitFor({ state: "detached", timeout: 8000 });
    });
    if (width < 500) {
      await check("mobile-menu", async () => {
        await page.getByRole("button", { name: "Open menu" }).click();
        const d = page.getByRole("dialog");
        await d.getByRole("button", { name: "Shop by department" }).click();
        await d.getByRole("button", { name: "Sports Equipment" }).click();
        await d.getByRole("link", { name: "Padel Rackets" }).waitFor({ state: "visible", timeout: 8000 });
        await page.keyboard.press("Escape");
      });
    }
    await page.screenshot({ path: `${outDir}/${name}-${width}-home.png` });
    await page.goto(`${base}/product/carbon-padel-racket-lime`, { waitUntil: "load", timeout: 120000 });
    await check("pdp-enlarge", async () => {
      await page.getByRole("button", { name: "Enlarge image" }).click();
      await page.getByRole("dialog").waitFor({ state: "visible", timeout: 8000 });
      await page.keyboard.press("Escape");
    });
    await check("pdp-overflow", async () => {
      const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (o > 0) throw new Error(`overflow ${o}px`);
    });
    await page.screenshot({ path: `${outDir}/${name}-${width}-pdp.png` });
    await ctx.close();
    results.push(r);
  }
  // Reduced motion: marquee animation off, hero does not advance on its own.
  const rm = { engine: name, width: "reduced-motion", checks: {}, errors: [] };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(`${base}/`, { waitUntil: "load", timeout: 120000 });
  const anim = await page.evaluate(() => getComputedStyle(document.querySelector(".marquee-track")).animationName);
  rm.checks.marquee = anim === "none" ? "ok" : `FAIL animation ${anim}`;
  const first = await page.locator(".hero-slide[data-active='true']").first().getAttribute("aria-label");
  await page.waitForTimeout(7500);
  const later = await page.locator(".hero-slide[data-active='true']").first().getAttribute("aria-label");
  rm.checks.heroAutoplay = first === later ? "ok" : "FAIL advanced";
  await ctx.close();
  results.push(rm);
  await browser.close();
}
for (const r of results) console.log(JSON.stringify(r));
