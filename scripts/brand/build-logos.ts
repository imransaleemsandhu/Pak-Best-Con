/**
 * Builds every web variant of the official PakBestCon logo from the vector master that
 * `scripts/brand/extract_official_logo.py` copies out of the owner-supplied `Related Material/Logo.pdf`.
 *
 *   python scripts/brand/extract_official_logo.py   # only when the source PDF changes
 *   npm run brand:build
 *
 * The logo artwork is never modified: variants only change what surrounds it (canvas, padding,
 * a background plate or a keyline behind the oval). See docs/visual/BRAND_IDENTITY.md.
 *
 * Outputs
 *   public/images/brand/logo/pakbestcon-logo-original-on-dark.svg      master + white keyline (navy backgrounds)
 *   public/images/brand/logo/pakbestcon-logo-original.png     transparent raster (structured data, print)
 *   public/images/brand/logo/pakbestcon-logo-original-on-dark.png      transparent raster of the dark variant
 *   public/images/brands/pakbestcon-logo.png                  brand logo referenced by the database seed
 *   src/app/icon.svg, src/app/apple-icon.png, src/app/favicon.ico, public/images/brand/favicon/icon-{192,512}.png
 *   public/images/brand/og-default.png                        1200×630 social card
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import opentype from "opentype.js";
import sharp from "sharp";

const ROOT = path.resolve(__dirname, "..", "..");
const MASTER = "public/images/brand/logo/pakbestcon-logo-original.svg";

/** Website palette (src/app/globals.css). */
const SITE_COLORS = { ink: "#0A1633", brand: "#1F4FE0", white: "#FFFFFF" } as const;
/** Keyline width around the oval on dark backgrounds, in master units (master height = 360). */
const KEYLINE = 10;

const SORA_500 = opentype.parse(
  readFileSync(path.join(ROOT, "node_modules/@fontsource/sora/files/sora-latin-500-normal.woff")).buffer as ArrayBuffer,
);

interface Master {
  width: number;
  height: number;
  /** The original <path> elements, untouched. */
  art: string;
}

function readMaster(): Master {
  const svg = readFileSync(path.join(ROOT, MASTER), "utf8");
  const vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
  const art = svg.match(/<path [^>]*\/>/g);
  if (!vb || !art || art.length !== 6) throw new Error(`${MASTER} is not the extracted master (expected 6 paths). Re-run the extractor.`);
  return { width: Number(vb[1]), height: Number(vb[2]), art: art.join("") };
}

function svgDoc(viewBox: string, width: number, height: number, body: string, title = "PakBestCon"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${round(width)}" height="${round(height)}" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>\n`;
}

const round = (v: number) => Number(v.toFixed(2));

/** Dark-background variant: a white keyline ellipse behind the oval so the black rim separates from navy. */
function onDark(m: Master): string {
  const cx = m.width / 2;
  const cy = m.height / 2;
  const keyline = `<ellipse cx="${round(cx)}" cy="${round(cy)}" rx="${round(cx + KEYLINE)}" ry="${round(cy + KEYLINE)}" fill="${SITE_COLORS.white}"/>`;
  return svgDoc(
    `${-KEYLINE} ${-KEYLINE} ${round(m.width + 2 * KEYLINE)} ${round(m.height + 2 * KEYLINE)}`,
    m.width + 2 * KEYLINE,
    m.height + 2 * KEYLINE,
    keyline + m.art,
  );
}

/** Square icon: the whole logo centred, proportions kept. `pad` is a fraction of the side; `bg` optional. */
function squareIcon(m: Master, pad: number, bg?: string, radius = 0): string {
  const side = m.width / (1 - 2 * pad);
  const x = (side - m.width) / 2;
  const y = (side - m.height) / 2;
  const plate = bg ? `<rect width="${round(side)}" height="${round(side)}" rx="${round(side * radius)}" fill="${bg}"/>` : "";
  return svgDoc(`0 0 ${round(side)} ${round(side)}`, side, side, `${plate}<g transform="translate(${round(x)} ${round(y)})">${m.art}</g>`);
}

function png(svg: string, width: number): Promise<Buffer> {
  return sharp(Buffer.from(svg), { density: 600 }).resize({ width }).png({ compressionLevel: 9 }).toBuffer();
}

/**
 * Serialise glyph commands ourselves: opentype.js 2.0 `toPathData(decimals)` can emit "NaN",
 * which silently drops glyphs. Fail loudly on any non-finite value.
 */
function pathData(p: opentype.Path): string {
  const n = (v: number | undefined) => {
    if (v === undefined || !Number.isFinite(v)) throw new Error(`Non-finite glyph coordinate: ${v}`);
    return round(v).toString();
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

function textPath(text: string, x: number, baseline: number, size: number, fill: string, tracking = 0): string {
  let cursor = x;
  const parts: string[] = [];
  for (const ch of text) {
    const glyph = SORA_500.charToGlyph(ch);
    parts.push(`<path fill="${fill}" d="${pathData(glyph.getPath(cursor, baseline, size))}"/>`);
    cursor += ((glyph.advanceWidth ?? 0) / SORA_500.unitsPerEm) * size + tracking * size;
  }
  return parts.join("");
}

/** 1200×630 social card: navy panel with the official logo + real product photography tiles. */
async function ogImage(m: Master): Promise<Buffer> {
  const W = 1200;
  const H = 630;
  const grid = Array.from({ length: 30 }, (_, i) => `<path d="M${i * 48} 0V${H}M0 ${i * 48}H${W}" stroke="#ffffff" stroke-opacity="0.05"/>`).join("");
  const logoH = 230;
  const scale = logoH / (m.height + 2 * KEYLINE);
  const logo = `<g transform="translate(${76 + KEYLINE * scale} ${92 + KEYLINE * scale}) scale(${round(scale)})"><ellipse cx="${round(m.width / 2)}" cy="${round(m.height / 2)}" rx="${round(m.width / 2 + KEYLINE)}" ry="${round(m.height / 2 + KEYLINE)}" fill="#fff"/>${m.art}</g>`;
  const body = [
    `<defs><radialGradient id="g" cx="0.85" cy="0.1" r="0.7"><stop offset="0" stop-color="${SITE_COLORS.brand}" stop-opacity="0.55"/><stop offset="1" stop-color="${SITE_COLORS.ink}" stop-opacity="0"/></radialGradient></defs>`,
    `<rect width="${W}" height="${H}" fill="${SITE_COLORS.ink}"/><rect width="${W}" height="${H}" fill="url(#g)"/>${grid}`,
    logo,
    textPath("TRADING · MANUFACTURING · EXPORT", 78, 392, 20, "#9DBBFF", 0.16),
    `<rect x="78" y="470" width="64" height="5" rx="2.5" fill="#F2A900"/>`,
    textPath("Chemicals · Padel · Footwear · Surgical · Denim · Leather", 78, 520, 20, "#C9D6F5"),
  ].join("");
  const svg = svgDoc(`0 0 ${W} ${H}`, W, H, body);
  const tiles = [
    { file: "public/images/padel/racket-lime-with-cover.webp", left: 770, top: 70, w: 190, h: 240 },
    { file: "public/images/footwear/tassel-loafer-black.webp", left: 980, top: 70, w: 160, h: 240 },
    { file: "public/images/chemicals/pgr-bottle-range.webp", left: 770, top: 330, w: 190, h: 230 },
    { file: "public/images/surgical/general-instruments.webp", left: 980, top: 330, w: 160, h: 230 },
  ];
  const composites = await Promise.all(
    tiles.map(async (t) => {
      const mask = Buffer.from(`<svg width="${t.w}" height="${t.h}"><rect width="${t.w}" height="${t.h}" rx="18" fill="#fff"/></svg>`);
      const img = await sharp(path.join(ROOT, t.file)).resize(t.w, t.h, { fit: "cover" }).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
      return { input: img, left: t.left, top: t.top };
    }),
  );
  return sharp(Buffer.from(svg)).composite(composites).png({ compressionLevel: 9 }).toBuffer();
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
  for (const p of pngs) {
    const e = Buffer.alloc(16);
    e.writeUInt8(p.size >= 256 ? 0 : p.size, 0);
    e.writeUInt8(p.size >= 256 ? 0 : p.size, 1);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(p.data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += p.data.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

async function main() {
  const m = readMaster();
  const master = readFileSync(path.join(ROOT, MASTER), "utf8");

  console.log("logo variants");
  const dark = onDark(m);
  write("public/images/brand/logo/pakbestcon-logo-original-on-dark.svg", dark);
  write("public/images/brand/logo/pakbestcon-logo-original.png", await png(master, 1600));
  write("public/images/brand/logo/pakbestcon-logo-original-on-dark.png", await png(dark, 1600));
  write("public/images/brands/pakbestcon-logo.png", await png(master, 900));

  console.log("icons");
  // Browser tab: transparent, minimal padding so the oval uses the full width.
  const tab = squareIcon(m, 0.02);
  write("src/app/icon.svg", tab);
  const sizes = [16, 32, 48];
  write("src/app/favicon.ico", pngsToIco(await Promise.all(sizes.map(async (size) => ({ size, data: await png(tab, size) })))));
  // Home-screen icons: iOS/Android fill transparency with black, so use a white plate.
  const home = squareIcon(m, 0.08, SITE_COLORS.white);
  write("src/app/apple-icon.png", await png(home, 180));
  write("public/images/brand/favicon/icon-192.png", await png(squareIcon(m, 0.08, SITE_COLORS.white, 0.22), 192));
  write("public/images/brand/favicon/icon-512.png", await png(squareIcon(m, 0.08, SITE_COLORS.white, 0.22), 512));

  console.log("open graph image");
  write("public/images/brand/og-default.png", await ogImage(m));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
