// Usage: node scripts/qa/html-shot.mjs <out.png> <width> <file.html> — screenshot a local HTML file (e-mail previews).
import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
const [out, width, file] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: Number(width), height: 800 } });
await p.goto(pathToFileURL(file).href, { waitUntil: "networkidle" });
await p.screenshot({ path: out, fullPage: true });
await b.close();
