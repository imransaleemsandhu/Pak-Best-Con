// Usage: node scripts/qa/overflow.mjs <path> [width] — lists unclipped elements wider than the viewport.
import { chromium } from "@playwright/test";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: Number(process.argv[3] ?? 390), height: 900 } });
await p.goto("http://localhost:3100" + (process.argv[2] ?? "/"), { waitUntil: "networkidle" });
const r = await p.evaluate(() => {
  const W = document.documentElement.clientWidth; const out = [];
  for (const el of document.querySelectorAll("body *")) {
    const rc = el.getBoundingClientRect();
    if (rc.right > W + 1 && rc.width > 0) {
      let a = el.parentElement, clipped = false;
      while (a && a !== document.body) { const o = getComputedStyle(a).overflowX; if (o !== "visible") { clipped = true; break; } a = a.parentElement; }
      if (!clipped) out.push(`${el.tagName}.${String(el.className).slice(0, 90)} right=${Math.round(rc.right)}`);
    }
  }
  return out.slice(0, 12);
});
console.log(r.join("\n")); await b.close();
