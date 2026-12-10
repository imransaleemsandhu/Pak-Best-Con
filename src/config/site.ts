/** Static site configuration (content that admins edit lives in SiteSetting instead). */
export const SITE = {
  name: "PakBestCon",
  domain: "PakBestCon.com",
  legalName: "PakBestCon",
  description:
    "PakBestCon is a Pakistani group of companies manufacturing, supplying and exporting agricultural and technical chemicals, padel and sports equipment, leather footwear, denim garments and surgical instruments.",
  locale: "en_PK",
  currency: "PKR",
  ogImage: "/images/brand/og-default.png",
} as const;

/**
 * Official logo (extracted from the owner-supplied Related Material/Logo.pdf; see docs/visual/BRAND_IDENTITY.md).
 * `light` is the untouched artwork for white/light surfaces; `dark` adds a white keyline behind the oval for navy
 * surfaces. Width/height are the intrinsic SVG sizes — render with a fixed height and `w-auto` to keep proportions.
 */
export const LOGO = {
  light: { src: "/images/brand/logo/pakbestcon-logo-original.svg", width: 623, height: 360 },
  dark: { src: "/images/brand/logo/pakbestcon-logo-original-on-dark.svg", width: 643, height: 380 },
  png: "/images/brand/logo/pakbestcon-logo-original.png",
  alt: "PakBestCon",
} as const;

/** Primary navigation. Departments link to the shop; divisions are listed in the mega menu. */
export const DEPARTMENTS = [
  { slug: "chemicals", label: "Chemicals", description: "PGRs & technical-grade chemicals" },
  { slug: "padel", label: "Padel", description: "Carbon rackets & covers" },
  { slug: "shoes", label: "Shoes", description: "Leather loafers & boots" },
  { slug: "surgical-instruments", label: "Surgical", description: "IS Sandhu instruments" },
  { slug: "denim", label: "Denim", description: "Jeans & custom washes" },
  { slug: "sports-equipment", label: "Sports", description: "Leather boxing kits" },
] as const;
