import localFont from "next/font/local";

/**
 * Typography (docs/architecture/DESIGN_SYSTEM.md "Typography"). SIL Open Font License, self-hosted from npm so builds
 * never depend on a font CDN.
 * - Jost (variable 100–900) — the one typeface of the "Luxe" theme, used by the storefront and the admin.
 * - Geist Mono — SKUs, order numbers, HS codes and other technical values in the admin.
 */
export const jost = localFont({
  src: "../../node_modules/@fontsource-variable/jost/files/jost-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-jost",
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
