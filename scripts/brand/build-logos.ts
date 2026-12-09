/**
 * Builds the PakBestCon logo system as true vector SVG (text converted to outlines with opentype.js,
 * so the files do not depend on installed fonts), plus favicon/app icons rendered from the vectors.
 *
 *   npm run brand:build
 *
 * Outputs
 *   docs/visual/logo-concepts/*.svg + concepts-sheet.png   (exploration, not used by the site)
 *   public/images/brand/logo/*.svg                         (production logo system)
 *   src/app/icon.svg, src/app/apple-icon.png, src/app/favicon.ico
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import opentype from "opentype.js";
import sharp from "sharp";

const ROOT = path.resolve(__dirname, "..", "..");
const font = (weight: number) =>
  opentype.parse(readFileSync(path.join(ROOT, `node_modules/@fontsource/sora/files/sora-latin-${weight}-normal.woff`)).buffer as ArrayBuffer);
const SORA_700 = font(700);
const SORA_600 = font(600);
const SORA_500 = font(500);

export const BRAND = {
  ink: "#0A1633",
  brand: "#1F4FE0",
  brandLight: "#5B8CFF",
  signal: "#F2A900",
  white: "#FFFFFF",
} as const;

const BRAND_NAME = "PakBestCon";

interface TextRun {
  text: string;
  fill: string;
  font?: opentype.Font;
}

/**
 * Serialise glyph commands ourselves: opentype.js 2.0 `toPathData(decimals)` can emit "NaN"
 * (observed on the Sora "t"), which silently drops glyphs. Fail loudly on any non-finite value.
 */
function pathData(p: opentype.Path): string {
  const n = (v: number | undefined) => {
    if (v === undefined || !Number.isFinite(v)) throw new Error(`Non-finite glyph coordinate: ${v}`);
    return Number(v.toFixed(2)).toString();
  };
  return p.commands
    .map((c) => {
      switch (c.type) {
        case "M":
        case "L":
          return `${c.type}${n(c.x)} ${n(c.y)}`;
        case "Q":
          return `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`;
        case "C":
          return `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`;
        case "Z":
          return "Z";
      }
    })
    .join("");
}

/** Lay out coloured runs on one baseline; returns SVG paths and total advance width. */
function textRuns(runs: TextRun[], x: number, baseline: number, size: number, tracking = 0): { svg: string; width: number } {
  let cursor = x;
  const parts: string[] = [];
  for (const run of runs) {
    const f = run.font ?? SORA_700;
    for (const ch of run.text) {
      const glyph = f.charToGlyph(ch);
      const p = glyph.getPath(cursor, baseline, size);
      parts.push(`<path fill="${run.fill}" d="${pathData(p)}"/>`);
      cursor += ((glyph.advanceWidth ?? 0) / f.unitsPerEm) * size + tracking * size;
    }
  }
  return { svg: parts.join(""), width: cursor - x - tracking * size };
}

function wordmarkRuns(mono?: string): TextRun[] {
  return [
    { text: "Pak", fill: mono ?? BRAND.ink },
    { text: "Best", fill: mono ?? BRAND.brand },
    { text: "Con", fill: mono ?? BRAND.ink },
  ];
}

// ───────────── Selected concept A: "Monogram Bridge" (P + B built on one stem) ─────────────
/**
 * 64×64 symbol. A single stem carries two bowls: the upper bowl reads as "P", both bowls as "B" —
 * one structure supporting several businesses. The amber foot is a nod to the heritage logo's gold.
 */
function symbolA(colors: { stem: string; upper: string; lower: string; foot: string }): string {
  return [
    // One continuous stem; the foot is a flat-topped overlay so the stem never reads as "!".
    `<rect x="8" y="5" width="14" height="54" rx="3.5" fill="${colors.stem}"/>`,
    `<path fill="${colors.foot}" d="M8 49H22V55.5A3.5 3.5 0 0 1 18.5 59H11.5A3.5 3.5 0 0 1 8 55.5Z"/>`,
    `<path fill="${colors.upper}" fill-rule="evenodd" d="M24 5H38.5A13 13 0 0 1 38.5 31H24ZM24 13.5H37.5A4.5 4.5 0 0 1 37.5 22.5H24Z"/>`,
    `<path fill="${colors.lower}" fill-rule="evenodd" d="M24 34H41A12.5 12.5 0 0 1 41 59H24ZM24 42.5H40A4 4 0 0 1 40 50.5H24Z"/>`,
  ].join("");
}

type Palette = "color" | "onDark" | "black" | "white";

function symbolColors(p: Palette) {
  switch (p) {
    case "color":
      return { stem: BRAND.ink, upper: BRAND.brand, lower: BRAND.brandLight, foot: BRAND.signal };
    case "onDark":
      return { stem: BRAND.white, upper: BRAND.brandLight, lower: "#9DBBFF", foot: BRAND.signal };
    case "black":
      return { stem: "#000", upper: "#000", lower: "#000", foot: "#000" };
    case "white":
      return { stem: "#FFF", upper: "#FFF", lower: "#FFF", foot: "#FFF" };
  }
}

function wordColor(p: Palette): string | undefined {
  if (p === "black") return "#000";
  if (p === "white") return "#FFF";
  return undefined;
}

function wordRunsFor(p: Palette): TextRun[] {
  if (p === "onDark") return [{ text: "Pak", fill: BRAND.white }, { text: "Best", fill: BRAND.brandLight }, { text: "Con", fill: BRAND.white }];
  return wordmarkRuns(wordColor(p));
}

/** 1200×630 social card: brand panel + real product photography tiles (no generated imagery). */
async function ogImage(): Promise<Buffer> {
  const W = 1200;
  const H = 630;
  const grid = Array.from({ length: 30 }, (_, i) => `<path d="M${i * 48} 0V${H}M0 ${i * 48}H${W}" stroke="#ffffff" stroke-opacity="0.05"/>`).join("");
  const word = textRuns(wordRunsFor("onDark"), 72, 300, 84, -0.01);
  const tag = textRuns([{ text: "TRADING · MANUFACTURING · EXPORT", fill: "#9DBBFF", font: SORA_500 }], 76, 352, 20, 0.16);
  const line = textRuns([{ text: "Chemicals · Padel · Footwear · Surgical · Denim · Leather", fill: "#C9D6F5", font: SORA_500 }], 76, 520, 20, 0);
  const svg = svgDoc(
    W,
    H,
    `<defs><radialGradient id="g" cx="0.85" cy="0.1" r="0.7"><stop offset="0" stop-color="#1F4FE0" stop-opacity="0.55"/><stop offset="1" stop-color="#0A1633" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="#0A1633"/><rect width="${W}" height="${H}" fill="url(#g)"/>${grid}<g transform="translate(72 96) scale(1.6)">${symbolA(symbolColors("onDark"))}</g>${word.svg}${tag.svg}<rect x="76" y="470" width="64" height="5" rx="2.5" fill="#F2A900"/>${line.svg}`,
    "PakBestCon",
  );
  const tiles = [
    { file: "public/images/padel/racket-lime-with-cover.webp", left: 770, top: 70, w: 190, h: 240 },
    { file: "public/images/footwear/tassel-loafer-black.webp", left: 980, top: 70, w: 160, h: 240 },
    { file: "public/images/chemicals/pgr-bottle-range.webp", left: 770, top: 330, w: 190, h: 230 },
    { file: "public/images/surgical/general-instruments.webp", left: 980, top: 330, w: 160, h: 230 },
  ];
  const composites = await Promise.all(
    tiles.map(async (t) => {
      const mask = Buffer.from(`<svg width="${t.w}" height="${t.h}"><rect width="${t.w}" height="${t.h}" rx="18" fill="#fff"/></svg>`);
      const img = await sharp(t.file).resize(t.w, t.h, { fit: "cover" }).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
      return { input: img, left: t.left, top: t.top };
    }),
  );
  return sharp(Buffer.from(svg)).composite(composites).png({ compressionLevel: 9 }).toBuffer();
}

function svgDoc(width: number, height: number, body: string, title: string, bg?: string): string {
  const rect = bg ? `<rect width="${width}" height="${height}" fill="${bg}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${title}"><title>${title}</title>${rect}${body}</svg>\n`;
}

function horizontal(p: Palette, bg?: string): string {
  const size = 40;
  const word = textRuns(wordRunsFor(p), 78, 45, size, -0.01);
  const width = Math.ceil(78 + word.width + 4);
  return svgDoc(width, 64, `<g>${symbolA(symbolColors(p))}</g>${word.svg}`, "PakBestCon", bg);
}

function stacked(p: Palette, bg?: string): string {
  const size = 44;
  const word = textRuns(wordRunsFor(p), 0, 0, size, -0.01);
  const tagFill = p === "onDark" || p === "white" ? "#C9D6F5" : p === "black" ? "#000" : "#5A6788";
  const tag = textRuns([{ text: "TRADING · MANUFACTURING · EXPORT", fill: tagFill, font: SORA_500 }], 0, 0, 11, 0.16);
  const width = Math.ceil(Math.max(word.width, tag.width) + 16);
  const symbolScale = 1.5;
  const symX = (width - 64 * symbolScale) / 2 + 2;
  const wordX = (width - word.width) / 2;
  const tagX = (width - tag.width) / 2;
  const w2 = textRuns(wordRunsFor(p), wordX, 150, size, -0.01);
  const t2 = textRuns([{ text: "TRADING · MANUFACTURING · EXPORT", fill: tagFill, font: SORA_500 }], tagX, 176, 11, 0.16);
  return svgDoc(width, 188, `<g transform="translate(${symX.toFixed(1)} 4) scale(${symbolScale})">${symbolA(symbolColors(p))}</g>${w2.svg}${t2.svg}`, "PakBestCon", bg);
}

function symbolOnly(p: Palette, padding = 4, bg?: string): string {
  const s = 64 + padding * 2;
  return svgDoc(s, s, `<g transform="translate(${padding - 2} ${padding - 2})">${symbolA(symbolColors(p))}</g>`, "PakBestCon symbol", bg);
}

/** Favicon / app icon: symbol on a rounded ink tile — reads at 16px. */
function appIcon(size = 512): string {
  const s = 64;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" width="${size}" height="${size}"><rect width="64" height="64" rx="14" fill="${BRAND.ink}"/><g transform="translate(13.5 10) scale(0.7)">${symbolA(symbolColors("onDark"))}</g></svg>\n`;
}

// ───────────── Exploration concepts (documented, not used in production) ─────────────

function conceptB(): string {
  // "Trade Orbit": two crossing routes around a node — reads as logistics/global trade.
  const mark = `<circle cx="32" cy="32" r="26" fill="none" stroke="${BRAND.brand}" stroke-width="7"/><path d="M10 42 C 26 30, 38 30, 54 18" fill="none" stroke="${BRAND.ink}" stroke-width="7" stroke-linecap="round"/><circle cx="54" cy="18" r="6" fill="${BRAND.signal}"/>`;
  const word = textRuns(wordmarkRuns(), 78, 45, 40, -0.01);
  return svgDoc(Math.ceil(82 + word.width), 64, mark + word.svg, "Concept B — Trade Orbit");
}

function conceptC(): string {
  // "Hex Crate": hexagonal container with PB monogram — industrial, but generic.
  const mark = `<path d="M32 3 57 17.5v29L32 61 7 46.5v-29Z" fill="${BRAND.ink}"/>${textRuns([{ text: "PB", fill: "#fff" }], 13.5, 41, 24, -0.02).svg}`;
  const word = textRuns(wordmarkRuns(), 78, 45, 40, -0.01);
  return svgDoc(Math.ceil(82 + word.width), 64, mark + word.svg, "Concept C — Hex Crate");
}

function conceptD(): string {
  // Wordmark-only, spaced capitals with an amber accent bar.
  const word = textRuns([{ text: "PAKBESTCON", fill: BRAND.ink, font: SORA_600 }], 0, 44, 36, 0.12);
  return svgDoc(Math.ceil(word.width + 4), 64, `${word.svg}<rect x="0" y="52" width="46" height="5" rx="2.5" fill="${BRAND.signal}"/>`, "Concept D — Spaced Wordmark");
}

function write(rel: string, content: string | Buffer) {
  const full = path.join(ROOT, rel);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, content);
  console.log("  wrote", rel);
}

/** Minimal ICO container with embedded PNG images (supported by all modern browsers). */
function pngsToIco(pngs: { size: number; data: Buffer }[]): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  const entries: Buffer[] = [];
  let offset = 6 + 16 * pngs.length;
  for (const png of pngs) {
    const e = Buffer.alloc(16);
    e.writeUInt8(png.size >= 256 ? 0 : png.size, 0);
    e.writeUInt8(png.size >= 256 ? 0 : png.size, 1);
    e.writeUInt8(0, 2);
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(png.data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += png.data.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

async function main() {
  console.log("concepts");
  const concepts: [string, string][] = [
    ["concept-a-monogram-bridge.svg", horizontal("color")],
    ["concept-b-trade-orbit.svg", conceptB()],
    ["concept-c-hex-crate.svg", conceptC()],
    ["concept-d-spaced-wordmark.svg", conceptD()],
  ];
  for (const [name, svg] of concepts) write(`docs/visual/logo-concepts/${name}`, svg);

  // Comparison sheet: each concept on light and dark, plus a 32px favicon-size test.
  const tiles: Buffer[] = [];
  for (const [, svg] of concepts) {
    tiles.push(await sharp(Buffer.from(svg), { density: 300 }).resize({ height: 90 }).png().toBuffer());
  }
  const sheetW = 900;
  const composites = await Promise.all(
    tiles.map(async (t, i) => {
      const meta = await sharp(t).metadata();
      return { input: t, top: 30 + i * 130, left: Math.round((sheetW - (meta.width ?? 0)) / 2) };
    }),
  );
  const sheet = await sharp({ create: { width: sheetW, height: 560, channels: 4, background: "#ffffff" } }).composite(composites).png().toBuffer();
  write("docs/visual/logo-concepts/concepts-sheet.png", sheet);

  console.log("production logo system");
  const out = "public/images/brand/logo";
  write(`${out}/pakbestcon-logo-primary.svg`, horizontal("color"));
  write(`${out}/pakbestcon-logo-on-dark.svg`, horizontal("onDark"));
  write(`${out}/pakbestcon-logo-black.svg`, horizontal("black"));
  write(`${out}/pakbestcon-logo-white.svg`, horizontal("white"));
  write(`${out}/pakbestcon-logo-stacked.svg`, stacked("color"));
  write(`${out}/pakbestcon-logo-stacked-on-dark.svg`, stacked("onDark"));
  write(`${out}/pakbestcon-symbol.svg`, symbolOnly("color"));
  write(`${out}/pakbestcon-symbol-on-dark.svg`, symbolOnly("onDark"));
  write(`${out}/pakbestcon-symbol-black.svg`, symbolOnly("black"));
  write(`${out}/pakbestcon-symbol-white.svg`, symbolOnly("white"));
  write(`${out}/pakbestcon-app-icon.svg`, appIcon());
  // High-resolution transparent master rasters for print/social use.
  write(`${out}/pakbestcon-logo-primary-master.png`, await sharp(Buffer.from(horizontal("color")), { density: 1200 }).png().toBuffer());
  write(`${out}/pakbestcon-logo-on-dark-master.png`, await sharp(Buffer.from(horizontal("onDark")), { density: 1200 }).png().toBuffer());

  console.log("favicons");
  const icon = appIcon();
  write("src/app/icon.svg", icon);
  write("src/app/apple-icon.png", await sharp(Buffer.from(icon), { density: 600 }).resize(180, 180).png().toBuffer());
  const sizes = [16, 32, 48];
  const pngs = await Promise.all(sizes.map(async (size) => ({ size, data: await sharp(Buffer.from(icon), { density: 300 }).resize(size, size).png().toBuffer() })));
  write("src/app/favicon.ico", pngsToIco(pngs));
  write("public/images/brand/favicon/icon-192.png", await sharp(Buffer.from(icon), { density: 600 }).resize(192, 192).png().toBuffer());
  write("public/images/brand/favicon/icon-512.png", await sharp(Buffer.from(icon), { density: 600 }).resize(512, 512).png().toBuffer());

  console.log("open graph image");
  write("public/images/brand/og-default.png", await ogImage());

  console.log(`\nVerify spelling: "${BRAND_NAME}"`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
