/** Static site configuration (content that admins edit lives in SiteSetting instead). */
export const SITE = {
  name: "PakBestCon",
  domain: "PakBestCon.com",
  legalName: "PakBestCon",
  description:
    "PakBestCon is a Pakistani group of companies manufacturing, supplying and exporting agricultural and technical chemicals, padel and sports equipment, leather footwear, denim garments and surgical instruments.",
  locale: "en_PK",
  currency: "PKR",
} as const;

/**
 * Raster exports of the official logo (owner-supplied pack; see docs/visual/BRAND_IDENTITY.md) for places that cannot
 * draw the inline <Logo> component: structured data and e-mail. Pages use the component.
 */
export const LOGO = {
  png: "/brand/png/logo-1600w.png",
  emailPng: { src: "/brand/png/logo-800w.png", width: 200, height: 62 },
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
