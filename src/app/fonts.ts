import localFont from "next/font/local";

/**
 * Typography (docs/architecture/DESIGN_SYSTEM.md "Typography"). All SIL Open Font License, self-hosted from npm so builds
 * never depend on a font CDN.
 * - Plus Jakarta Sans (variable) — the storefront: UI, body and headings. Chosen for legible small sizes, tabular
 *   figures for prices and totals, and a warmer, less generic shape than the usual UI grotesks.
 * - Geist (variable) — the admin, where density matters more than character.
 * - Geist Mono — SKUs, order numbers, HS codes and other technical values in both.
 */
export const geistSans = localFont({
  src: "../../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2",
  weight: "100 900",
  variable: "--font-geist-sans",
  display: "swap",
  fallback: ["Segoe UI", "Helvetica Neue", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const geistMono = localFont({
  src: "../../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2",
  weight: "100 900",
  variable: "--font-geist-mono",
  display: "swap",
  fallback: ["Consolas", "Menlo", "monospace"],
  preload: false,
});

export const jakarta = localFont({
  src: "../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--font-jakarta",
  display: "swap",
  fallback: ["Segoe UI", "Helvetica Neue", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});
