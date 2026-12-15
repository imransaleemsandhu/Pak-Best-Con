import { chromium } from "@playwright/test";
const [out, width, ...files] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: Number(width), height: 900 } });
for (const f of files) {
  await p.goto("file:///C:/Users/syedb/Faizan/pakbestcon-theme/" + f, { waitUntil: "load" });
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 80)); } scrollTo(0, 0); });
  await p.evaluate(() => document.querySelectorAll("[data-reveal]").forEach(e => e.classList.add("in"))); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/${f.replace(/[^a-z0-9]+/gi, "_")}-${width}.png`, fullPage: true });
}
await b.close();
