// Lab web-vitals probe (no extra dependency): Chrome via Playwright + CDP throttling.
//   node scripts/qa/vitals.mjs <baseUrl> <path...>        e.g. node scripts/qa/vitals.mjs https://pak-best-con.vercel.app / /shop
// Profile: 390x844 mobile viewport, 4x CPU slowdown, ~1.6 Mbps / 150 ms RTT ("slow 4G"-like), cold cache per page.
// Reports FCP, LCP (+ element), CLS, TTFB and transferred bytes by type. Lab numbers: compare runs, not field data.
import { chromium } from "@playwright/test";

const [base, ...paths] = process.argv.slice(2);
if (!base || paths.length === 0) {
  console.error("usage: node scripts/qa/vitals.mjs <baseUrl> <path...>");
  process.exit(1);
}
const browser = await chromium.launch({ channel: "chrome" });
for (const p of paths) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const bytes = {};
  cdp.on("Network.loadingFinished", (e) => {
    const t = types.get(e.requestId) ?? "Other";
    bytes[t] = (bytes[t] ?? 0) + e.encodedDataLength;
  });
  const types = new Map();
  cdp.on("Network.responseReceived", (e) => types.set(e.requestId, e.type));
  await page.addInitScript(() => {
    window.__v = { lcp: 0, lcpEl: "", cls: 0 };
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        window.__v.lcp = e.startTime;
        window.__v.lcpEl = e.element ? `${e.element.tagName.toLowerCase()}${e.url ? " " + e.url.split("?")[0].split("/").slice(-1)[0] : ""}` : "";
      }
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__v.cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  const res = await page.goto(base + p, { waitUntil: "load", timeout: 180000 });
  await page.waitForTimeout(3000);
  const v = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const fcp = performance.getEntriesByName("first-contentful-paint")[0];
    return { ttfb: Math.round(nav.responseStart), fcp: Math.round(fcp?.startTime ?? 0), lcp: Math.round(window.__v.lcp), lcpEl: window.__v.lcpEl, cls: +window.__v.cls.toFixed(3) };
  });
  const kb = Object.fromEntries(Object.entries(bytes).map(([k, n]) => [k, Math.round(n / 1024)]));
  console.log(JSON.stringify({ path: p, status: res?.status(), ...v, kb }));
  await context.close();
}
await browser.close();
