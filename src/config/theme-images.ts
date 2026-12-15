/**
 * Editorial images of the "Luxe" theme migration (public/images/theme/, prepared by
 * scripts/assets/prepare_theme_images.py from the owner's AI image set; full source mapping in
 * docs/reports/PakBestCon_Asset_Audit_Report.md). These are mood and department pictures — never shown as a specific
 * product. Category circles and company heroes live in the database (Category.imagePath, BusinessDivision.heroImage).
 */
export interface ThemeImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface HeroSlideImage extends ThemeImage {
  /** Slide background behind the copy (theme data-bg), close to the photograph's own backdrop. */
  tint: string;
}

export const THEME_IMAGES = {
  hero: {
    group: { src: "/images/theme/hero/hero-group.webp", alt: "Products from the group: hairdressing scissors, forceps, chemical bottles, a padel racket, boxing gloves, loafers and jeans", width: 756, height: 756, tint: "#f1f1ef" },
    chemicals: { src: "/images/theme/hero/hero-chemicals.webp", alt: "White chemical bottle beside a young seedling", width: 1024, height: 1024, tint: "#eef3ef" },
    padel: { src: "/images/theme/hero/hero-padel.webp", alt: "Carbon padel racket with a ball", width: 1024, height: 1024, tint: "#f1f5ec" },
    surgical: { src: "/images/theme/hero/hero-surgical.webp", alt: "Stainless-steel forceps arranged in a circle", width: 1024, height: 1024, tint: "#eceef1" },
    // Owner's own photograph (scripts/assets/prepare_shoe_images.py), not the AI set.
    footwear: { src: "/images/theme/hero/hero-footwear-photo.webp", alt: "Pair of tan PakBestCon leather penny loafers on grass", width: 1024, height: 1024, tint: "#e6e8e4" },
  } satisfies Record<string, HeroSlideImage>,
  promoBulk: { src: "/images/theme/banners/promo-bulk-custom.webp", alt: "", width: 1200, height: 800 },
  promoExport: { src: "/images/theme/banners/promo-wholesale-export.webp", alt: "", width: 1200, height: 800 },
  megaPromo: { src: "/images/theme/banners/mega-promo.webp", alt: "", width: 800, height: 600 },
  surgicalSpotlight: { src: "/images/theme/editorial/surgical-spotlight.webp", alt: "Stainless-steel surgical instruments on a dark blue surface", width: 1008, height: 756 },
  authPanel: { src: "/images/theme/editorial/group-flatlay-tall.webp", alt: "", width: 756, height: 1176 },
  groupRange: { src: "/images/theme/editorial/group-flatlay-dark.webp", alt: "Products from the group's companies: jeans, boxing gloves, loafers, a padel racket, instruments and chemical bottles", width: 1344, height: 756 },
} as const;
