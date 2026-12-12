import localFont from "next/font/local";

/**
 * Typography (docs/design/DESIGN_DIRECTION.md), after the vercel/shop foundation (MIT):
 * - Geist (variable) — UI, body copy and headings; tracking tightens as size grows.
 * - Instrument Serif — editorial accent only (italic words in display headlines, pull quotes). Never for UI.
 * - Geist Mono — SKUs, order numbers, codes and small technical labels.
 * All SIL Open Font License, self-hosted from npm so builds never depend on a font CDN.
 */
export const geistSans = localFont({
  src: "../../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2",
  weight: "100 900",
  variable: "--font-geist-sans",
  display: "swap",
  fallback: ["Segoe UI", "Helvetica Neue", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const instrumentSerif = localFont({
  src: [
    { path: "../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-instrument-serif",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});

export const geistMono = localFont({
  src: "../../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2",
  weight: "100 900",
  variable: "--font-geist-mono",
  display: "swap",
  fallback: ["Consolas", "Menlo", "monospace"],
  preload: false,
});
