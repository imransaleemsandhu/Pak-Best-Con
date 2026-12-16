/**
 * Seed content for PakBestCon.
 *
 * Provenance (see docs/architecture/ASSET_INVENTORY.md):
 *  - PGR names and PKR prices: supplied "Plant Growth Regulators (PGRs) Price List" — REAL.
 *  - Surgical names, codes, sizes and short descriptions: IS Sandhu catalogue (Doc1.pdf) — REAL.
 *  - All other prices are ILLUSTRATIVE (isSamplePrice = true) and must be approved by the business.
 *  - Stock quantities are sample values for a working demo.
 *  - Text marked isSampleData = true is placeholder copy that requires business approval.
 */

export interface SeedDivision {
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  accentColor: string;
  logoPath?: string;
  heroImage?: string;
  location?: string;
  services: string[];
  isSampleData: boolean;
}

export const divisions: SeedDivision[] = [
  {
    slug: "is-sandhu-surgical",
    name: "IS Sandhu Surgical",
    shortName: "IS Sandhu",
    tagline: "General surgical, ENT and beauty instruments — trading since 1979.",
    description:
      "IS Sandhu Surgical supplies general surgical instruments — artery forceps, clamps, dissecting and tissue forceps, stainless steel and tungsten carbide scissors, needle holders, retractors, hollow ware and sterilising baskets — together with ear, nose and beauty instruments. The full General Surgical Instruments Catalogue lists product codes and sizes for every instrument.",
    accentColor: "#0E7C86",
    logoPath: "/images/brands/is-sandhu-wordmark.webp",
    heroImage: "/images/theme/divisions/is-sandhu-surgical.webp",
    location: "Daska Road, Sialkot, Pakistan",
    services: ["General surgical instruments", "Ear, nose & throat instruments", "Beauty & hairdressing instruments", "Hollow ware & sterilising baskets"],
    isSampleData: false,
  },
  {
    slug: "pakbestcon-chemicals-general-trading",
    name: "PakBestCon Chemicals and General Trading",
    shortName: "Chemicals & Trading",
    tagline: "Plant growth regulators, technical-grade chemicals and general trading.",
    description:
      "The founding business of the group. PakBestCon Chemicals supplies plant growth regulators (PGRs) and technical-grade chemicals by the gram and in 25 g and 100 g bottles, and handles general trading and export of the group's wider product range — including sports equipment such as padel rackets and leather boxing kits.",
    accentColor: "#1F4FE0",
    logoPath: "/images/brands/pakbestcon-logo.png",
    heroImage: "/images/theme/divisions/pakbestcon-chemicals-general-trading.webp",
    location: "H. No. 253, Mumddot Block, Mustafa Town, Wahdat Road, Lahore",
    services: ["Plant growth regulators", "Technical-grade chemicals", "Sports equipment trading", "Export & general trading"],
    isSampleData: false,
  },
  {
    slug: "rizeem-agricultural-chemicals",
    name: "Rizeem Agricultural Chemicals",
    shortName: "Rizeem Agri",
    tagline: "Agricultural chemicals for growers, nurseries and orchards.",
    description:
      "Rizeem Agricultural Chemicals is the group's agricultural chemicals business, serving farmers, nurseries and orchard growers with plant growth regulators and related agricultural inputs available through the PakBestCon network. Detailed company information will be published after business review.",
    accentColor: "#2E8B3E",
    heroImage: "/images/theme/divisions/rizeem-agricultural-chemicals.webp",
    services: ["Plant growth regulators for crops", "Nursery & cutting support products", "Bulk agricultural supply enquiries"],
    isSampleData: true,
  },
  {
    slug: "maroosh-corporation",
    name: "Maroosh Corporation",
    shortName: "Maroosh",
    tagline: "A member company of the PakBestCon business group.",
    description:
      "Maroosh Corporation is part of the PakBestCon group of companies. Its full company profile, product lines and services will be published here after business review. In the meantime, our team can answer enquiries directly.",
    accentColor: "#5B4BDB",
    services: [],
    isSampleData: true,
  },
  {
    slug: "momin-essa-denim-garments",
    name: "Momin Essa Denim Garments",
    shortName: "Momin Essa Denim",
    tagline: "Denim garments in stone, tint, fade, acid and mud washes.",
    description:
      "Momin Essa Denim Garments manufactures denim jeans and garments with a choice of wash finishes — stone wash, tint wash, fade wash, acid wash and mud wash — for retail and bulk orders.",
    accentColor: "#2F5D8C",
    heroImage: "/images/theme/divisions/momin-essa-denim-garments.webp",
    services: ["Denim jeans", "Wash finishes: stone, tint, fade, acid, mud", "Bulk & private-label orders"],
    isSampleData: false,
  },
  {
    slug: "pakbestcon-business-consultant",
    name: "PakBestCon Business Consultant",
    shortName: "Business Consultant",
    tagline: "Business enquiries and sourcing support across the group.",
    description:
      "PakBestCon Business Consultant is the group's advisory arm, helping customers and partners find the right products and suppliers across the group's divisions. The detailed service list will be published after business review — please contact us with your requirement.",
    accentColor: "#B7791F",
    heroImage: "/images/theme/divisions/pakbestcon-business-consultant.webp",
    services: ["Sourcing support across the group's product range", "Supply & export enquiries", "Business introductions within the group"],
    isSampleData: true,
  },
  {
    slug: "fs-leather-garments-shoes",
    name: "FS Leather Garments and Shoes Industry",
    shortName: "FS Leather",
    tagline: "Leather shoes, boots and leather garments.",
    description:
      "FS Leather Garments and Shoes Industry makes leather footwear — from formal tassel loafers to lace-up boxing boots — and leather garments made to order.",
    accentColor: "#9A4A22",
    heroImage: "/images/theme/divisions/fs-leather-garments-shoes-photo.webp",
    services: ["Formal leather shoes", "Sports & boxing boots", "Made-to-order leather garments"],
    isSampleData: false,
  },
];

export interface SeedCategory {
  slug: string;
  name: string;
  description: string;
  parent?: string;
  imagePath?: string;
  isDepartment?: boolean;
  divisions: string[];
  sortOrder: number;
  seoTitle?: string;
  seoDescription?: string;
}

export const categories: SeedCategory[] = [
  { slug: "chemicals", name: "Chemicals", description: "Plant growth regulators and technical-grade chemicals, sold in 25 g and 100 g bottles.", imagePath: "/images/theme/categories/chemicals.webp", isDepartment: true, divisions: ["pakbestcon-chemicals-general-trading", "rizeem-agricultural-chemicals"], sortOrder: 1 },
  { slug: "plant-growth-regulators", name: "Plant Growth Regulators", description: "Agricultural PGRs for rooting, flowering, fruit set, growth and stress tolerance.", parent: "chemicals", imagePath: "/images/theme/categories/plant-growth-regulators.webp", divisions: ["pakbestcon-chemicals-general-trading", "rizeem-agricultural-chemicals"], sortOrder: 1 },
  { slug: "technical-grade-chemicals", name: "Technical-Grade Chemicals", description: "High-concentration technical-grade material for formulators and bulk buyers.", parent: "chemicals", imagePath: "/images/theme/categories/technical-grade-chemicals.webp", divisions: ["pakbestcon-chemicals-general-trading"], sortOrder: 2 },
  { slug: "padel", name: "Padel Rackets", description: "Carbon-face padel rackets with protective covers.", imagePath: "/images/theme/categories/padel.webp", isDepartment: true, divisions: ["pakbestcon-chemicals-general-trading"], sortOrder: 2 },
  { slug: "shoes", name: "Shoes & Footwear", description: "Leather formal shoes and sports boots.", imagePath: "/images/theme/categories/shoes-photo.webp", isDepartment: true, divisions: ["fs-leather-garments-shoes"], sortOrder: 3 },
  { slug: "formal-shoes", name: "Formal Shoes", description: "Leather loafers and formal footwear.", parent: "shoes", imagePath: "/images/theme/categories/formal-shoes-photo.webp", divisions: ["fs-leather-garments-shoes"], sortOrder: 1 },
  { slug: "sports-boots", name: "Sports Boots", description: "Lace-up leather boxing boots.", parent: "shoes", imagePath: "/images/theme/categories/sports-boots.webp", divisions: ["fs-leather-garments-shoes"], sortOrder: 2 },
  { slug: "surgical-instruments", name: "Surgical Instruments", description: "General surgical, ENT and beauty instruments from IS Sandhu Surgical.", imagePath: "/images/theme/categories/surgical-instruments.webp", divisions: ["is-sandhu-surgical"], sortOrder: 4 },
  { slug: "artery-forceps", name: "Artery Forceps", description: "Box-joint artery forceps in straight and curved patterns.", parent: "surgical-instruments", imagePath: "/images/theme/categories/artery-forceps.webp", divisions: ["is-sandhu-surgical"], sortOrder: 1 },
  { slug: "surgical-scissors", name: "Surgical Scissors", description: "Premium stainless steel operating and dissecting scissors.", parent: "surgical-instruments", imagePath: "/images/theme/categories/surgical-scissors.webp", divisions: ["is-sandhu-surgical"], sortOrder: 2 },
  { slug: "needle-holders", name: "Needle Holders", description: "Tungsten carbide insert needle holders with gold bows.", parent: "surgical-instruments", imagePath: "/images/theme/categories/needle-holders.webp", divisions: ["is-sandhu-surgical"], sortOrder: 3 },
  { slug: "hollow-ware", name: "Hollow Ware", description: "Stainless steel kidney dishes, bowls and instrument trays.", parent: "surgical-instruments", imagePath: "/images/theme/categories/hollow-ware.webp", divisions: ["is-sandhu-surgical"], sortOrder: 4 },
  { slug: "ent-beauty-instruments", name: "ENT & Beauty Instruments", description: "Ear and nose instruments, hairdressing scissors and beauty tools.", parent: "surgical-instruments", imagePath: "/images/theme/categories/ent-beauty-instruments.webp", divisions: ["is-sandhu-surgical"], sortOrder: 5 },
  { slug: "sports-equipment", name: "Sports Equipment", description: "Leather boxing kits — gloves, head guards and groin guards.", imagePath: "/images/theme/categories/sports-equipment.webp", divisions: ["pakbestcon-chemicals-general-trading"], sortOrder: 5 },
  { slug: "denim", name: "Denim Garments", description: "Denim jeans and custom-wash denim from Momin Essa Denim Garments.", imagePath: "/images/theme/categories/denim.webp", divisions: ["momin-essa-denim-garments"], sortOrder: 6 },
  { slug: "leather-garments", name: "Leather Garments", description: "Made-to-order leather garments from FS Leather.", divisions: ["fs-leather-garments-shoes"], sortOrder: 7 },
  // Owner request 2026-12-16: Momin Esa agricultural seeds are listed under "Cosmetics" (exact name kept on purpose).
  // Same rows as migration 20261216170000_cosmetics_category_momin_esa_brand. No image: no photograph exists yet.
  {
    slug: "cosmetics",
    name: "Cosmetics",
    description: "Agricultural seeds from Momin Esa, the PakBestCon group's seed brand.",
    divisions: ["pakbestcon-chemicals-general-trading"],
    sortOrder: 8,
    seoTitle: "Cosmetics — Momin Esa agricultural seeds",
    seoDescription: "Momin Esa agricultural seeds from the PakBestCon group: browse the range, check stock and order online.",
  },
];

export const brands = [
  { slug: "pakbestcon", name: "PakBestCon", division: "pakbestcon-chemicals-general-trading" },
  { slug: "is-sandhu", name: "IS Sandhu", division: "is-sandhu-surgical" },
  { slug: "fs-leather", name: "FS Leather", division: "fs-leather-garments-shoes" },
  { slug: "momin-essa", name: "Momin Essa", division: "momin-essa-denim-garments" },
  // Agricultural seeds brand — separate from the denim brand "Momin Essa" (owner decision 2026-12-16).
  { slug: "momin-esa", name: "Momin Esa", division: "pakbestcon-chemicals-general-trading", description: "Momin Esa is the PakBestCon group's brand for agricultural seeds." },
] as { slug: string; name: string; division: string; description?: string }[];

export interface SeedVariant {
  sku: string;
  label: string;
  options?: Record<string, string>;
  price: number | null; // PKR (major units) — converted to minor units by the seeder
  compareAt?: number;
  stock: number;
  lowStock?: number;
}

export interface SeedProduct {
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  category: string;
  division: string;
  brand?: string;
  featured?: boolean;
  isSampleData?: boolean;
  isSamplePrice?: boolean;
  variantLabel?: string;
  images: { path: string; alt: string }[];
  specs: [string, string][];
  variants: SeedVariant[];
}

/**
 * PakBestCon-branded formal shoes photographed by the owner ("Pak Best Con/" → scripts/assets/prepare_shoe_images.py).
 * Descriptions state only what the photographs show. Prices and stock copy the black tassel loafers (owner decision
 * 2026-12-15) and are flagged as sample prices until the real figures are entered in the admin. Mirrored for existing
 * databases by migration 20261215120000_pakbestcon_shoe_range (same slugs, SKUs and images).
 */
function pakbestconShoe(p: {
  slug: string;
  code: string;
  name: string;
  shortDescription: string;
  description: string;
  style: string;
  colour: string;
  images: { path: string; alt: string }[];
}): SeedProduct {
  return {
    slug: p.slug,
    name: p.name,
    shortDescription: p.shortDescription,
    description: p.description,
    category: "formal-shoes", division: "fs-leather-garments-shoes", brand: "fs-leather", isSamplePrice: true, variantLabel: "Size (EU)",
    images: p.images,
    specs: [["Upper", "Leather"], ["Style", p.style], ["Colour", p.colour], ["Sizes", "EU 39–45"]],
    variants: ["39", "40", "41", "42", "43", "44", "45"].map((s) => ({ sku: `FSL-${p.code}-${s}`, label: `EU ${s}`, options: { size: s }, price: 12500, stock: 6 })),
  };
}

export const PAKBESTCON_SHOES: SeedProduct[] = [
  pakbestconShoe({
    slug: "leather-penny-loafers-tan", code: "PENNY-TAN", name: "Leather Penny Loafers — Tan",
    shortDescription: "Tan leather penny loafers with a burnished, two-tone finish.",
    description: "Slip-on penny loafers in tan leather with a burnished finish that deepens towards the toe and heel, a moc-toe seam and a black lining with the PakBestCon insole.",
    style: "Penny loafer", colour: "Tan",
    images: [
      { path: "/images/footwear/leather-penny-loafers-tan.webp", alt: "Pair of tan leather penny loafers on grass" },
      { path: "/images/footwear/leather-penny-loafers-tan-2.webp", alt: "Tan penny loafers from above, showing the PakBestCon insole" },
      { path: "/images/footwear/leather-penny-loafers-tan-3.webp", alt: "Tan penny loafers propped against a wall, side view" },
    ],
  }),
  pakbestconShoe({
    slug: "leather-penny-loafers-burgundy", code: "PENNY-BUR", name: "Leather Penny Loafers — Burgundy",
    shortDescription: "Burgundy leather penny loafers with a polished finish.",
    description: "Slip-on penny loafers in polished burgundy leather with a saddle strap across the vamp, a moc-toe seam and a black lining with the PakBestCon insole.",
    style: "Penny loafer", colour: "Burgundy",
    images: [
      { path: "/images/footwear/leather-penny-loafers-burgundy.webp", alt: "Pair of burgundy leather penny loafers on grass with autumn leaves" },
      { path: "/images/footwear/leather-penny-loafers-burgundy-2.webp", alt: "Burgundy penny loafers held up, close-up of the strap and toe" },
    ],
  }),
  pakbestconShoe({
    slug: "croc-embossed-horsebit-loafers-red", code: "HBIT-CROC-RED", name: "Croc-Embossed Horsebit Loafers — Red",
    shortDescription: "Red leather loafers with a croc-embossed vamp and gold-tone horsebit.",
    description: "Slip-on loafers in red leather with a darker croc-embossed vamp, a gold-tone horsebit across the instep and a black lining with the PakBestCon insole.",
    style: "Horsebit loafer, croc-embossed vamp", colour: "Red / burgundy",
    images: [
      { path: "/images/footwear/croc-embossed-horsebit-loafers-red.webp", alt: "Red croc-embossed horsebit loafers, close-up of the gold-tone bit" },
      { path: "/images/footwear/croc-embossed-horsebit-loafers-red-2.webp", alt: "Pair of red croc-embossed horsebit loafers side by side on grass" },
    ],
  }),
  pakbestconShoe({
    slug: "horsebit-loafers-burgundy-web-stripe", code: "HBIT-WEB-BUR", name: "Horsebit Loafers with Web Stripe — Burgundy",
    shortDescription: "Burgundy leather loafers with a green-and-red web stripe and gold-tone horsebit.",
    description: "Slip-on loafers in polished burgundy leather with a green-and-red web stripe under a gold-tone horsebit and a black lining with the PakBestCon insole.",
    style: "Horsebit loafer, web stripe", colour: "Burgundy",
    images: [{ path: "/images/footwear/horsebit-loafers-burgundy-web-stripe.webp", alt: "Pair of burgundy horsebit loafers with a green-and-red web stripe, resting on a wooden post" }],
  }),
  pakbestconShoe({
    slug: "leather-tassel-loafers-red", code: "TASSEL-RED", name: "Leather Tassel Loafers — Red",
    shortDescription: "Red leather tassel loafers with a burnished finish.",
    description: "Slip-on tassel loafers in red leather, burnished darker at the toe, with leather tassels on the vamp and a black lining with the PakBestCon insole.",
    style: "Tassel loafer", colour: "Red",
    images: [{ path: "/images/footwear/leather-tassel-loafers-red.webp", alt: "Pair of red leather tassel loafers hanging from a wooden fence" }],
  }),
  pakbestconShoe({
    slug: "woven-leather-tassel-loafers-brown", code: "TASSEL-WOV-BRN", name: "Woven Leather Tassel Loafers — Brown",
    shortDescription: "Brown tassel loafers in woven leather.",
    description: "Slip-on tassel loafers with a woven brown leather upper and a smooth leather strap with tassels across the vamp.",
    style: "Tassel loafer, woven upper", colour: "Brown",
    images: [{ path: "/images/footwear/woven-leather-tassel-loafers-brown.webp", alt: "Brown woven leather tassel loafer on grass, side view" }],
  }),
  pakbestconShoe({
    slug: "double-monk-strap-shoes-burgundy", code: "MONK-BUR", name: "Double Monk Strap Shoes — Burgundy",
    shortDescription: "Polished burgundy leather shoes with two buckle straps.",
    description: "Double monk strap shoes in polished burgundy leather with a cap toe, two buckle straps and a black lining with the PakBestCon insole.",
    style: "Double monk strap, cap toe", colour: "Burgundy",
    images: [{ path: "/images/footwear/double-monk-strap-shoes-burgundy.webp", alt: "Pair of burgundy double monk strap shoes on brick paving" }],
  }),
  pakbestconShoe({
    slug: "double-monk-strap-shoes-black", code: "MONK-BLK", name: "Double Monk Strap Shoes — Black",
    shortDescription: "Black leather shoes with two silver-tone buckle straps.",
    description: "Double monk strap shoes in black leather with two silver-tone buckle straps.",
    style: "Double monk strap", colour: "Black",
    images: [{ path: "/images/footwear/double-monk-strap-shoes-black.webp", alt: "Black double monk strap shoes, close-up of the silver-tone buckles" }],
  }),
  pakbestconShoe({
    slug: "brogue-cap-toe-monk-shoes-black", code: "MONK-BRG-BLK", name: "Brogue Cap-Toe Monk Shoes — Black",
    shortDescription: "Polished black monk strap shoes with a brogued cap toe.",
    description: "Monk strap shoes in polished black leather with a brogue-punched cap toe and punched edging on the strap.",
    style: "Monk strap, brogue cap toe", colour: "Black",
    images: [{ path: "/images/footwear/brogue-cap-toe-monk-shoes-black.webp", alt: "Toes of black monk strap shoes with brogued cap toes on grass" }],
  }),
  pakbestconShoe({
    slug: "perforated-lace-up-shoes-black", code: "LACE-PERF-BLK", name: "Perforated Lace-Up Shoes — Black",
    shortDescription: "Black leather lace-ups with a perforated vamp and polished toe cap.",
    description: "Lace-up shoes in black leather with a perforated vamp, a polished cap toe, black laces and the PakBestCon insole.",
    style: "Lace-up, perforated vamp, cap toe", colour: "Black",
    images: [
      { path: "/images/footwear/perforated-lace-up-shoes-black.webp", alt: "Pair of black perforated lace-up shoes on a wooden bench" },
      { path: "/images/footwear/perforated-lace-up-shoes-black-2.webp", alt: "Black perforated lace-up shoes, close-up of the toe cap and laces" },
    ],
  }),
  pakbestconShoe({
    slug: "apron-toe-lace-up-shoes-dark-brown", code: "LACE-APR-BRN", name: "Apron-Toe Lace-Up Shoes — Dark Brown",
    shortDescription: "Dark brown leather lace-ups with an apron toe.",
    description: "Lace-up shoes in dark brown leather with an apron-toe seam and brown laces.",
    style: "Lace-up, apron toe", colour: "Dark brown",
    images: [{ path: "/images/footwear/apron-toe-lace-up-shoes-dark-brown.webp", alt: "Pair of dark brown apron-toe lace-up shoes on a white background" }],
  }),
  pakbestconShoe({
    slug: "wingtip-brogue-oxfords-black", code: "BROGUE-BLK", name: "Wingtip Brogue Oxfords — Black",
    shortDescription: "Black leather wingtip brogues with full broguing.",
    description: "Lace-up wingtip brogues in black leather with brogue punching along the wingtip and seams.",
    style: "Wingtip brogue, lace-up", colour: "Black",
    images: [{ path: "/images/footwear/wingtip-brogue-oxfords-black.webp", alt: "Pair of black wingtip brogue oxfords on a white background" }],
  }),
];

const CHEM = "pakbestcon-chemicals-general-trading";
const CHEM_NOTE =
  "Technical data sheets and handling information are available on request from our team. Prices are taken from the current PakBestCon PGR price list.";

function pgr(input: {
  slug: string;
  name: string;
  code: string;
  image: string;
  perGram: number | null;
  p25: number | null;
  p100: number | null;
  use: string;
  category?: string;
  featured?: boolean;
  stock25?: number;
  stock100?: number;
}): SeedProduct {
  const variants: SeedVariant[] = [];
  if (input.p25 !== null) variants.push({ sku: `PBC-${input.code}-25G`, label: "25 g bottle", options: { pack: "25 g" }, price: input.p25, stock: input.stock25 ?? 40 });
  if (input.p100 !== null) variants.push({ sku: `PBC-${input.code}-100G`, label: "100 g bottle", options: { pack: "100 g" }, price: input.p100, stock: input.stock100 ?? 20 });
  if (variants.length === 0) variants.push({ sku: `PBC-${input.code}`, label: "Price on request", price: null, stock: 0 });
  const specs: [string, string][] = [
    ["Product", input.name],
    ["Type", "Plant growth regulator (PGR)"],
    ["Pack sizes", variants.map((v) => v.label).join(", ")],
  ];
  if (input.perGram !== null) specs.push(["Loose price", `Rs ${input.perGram} per gram (bulk quantities on request)`]);
  specs.push(["Documentation", "Technical documentation available on request"]);
  return {
    slug: input.slug,
    name: input.name,
    shortDescription: input.use,
    description: `${input.name} is a plant growth regulator supplied by PakBestCon Chemicals. ${input.use} ${CHEM_NOTE}`,
    category: input.category ?? "plant-growth-regulators",
    division: CHEM,
    brand: "pakbestcon",
    featured: input.featured,
    variantLabel: "Pack size",
    images: [
      { path: `/images/chemicals/${input.image}.webp`, alt: `${input.name} — product illustration` },
      ...(input.image !== "none" ? [{ path: `/images/chemicals/${input.image}-panel.webp`, alt: `${input.name} — supplier information panel (Urdu)` }] : []),
    ],
    specs,
    variants,
  };
}

const mm = (code: string, label: string, options: Record<string, string>, price: number, stock = 25): SeedVariant => ({
  sku: code,
  label,
  options,
  price,
  stock,
});

export const products: SeedProduct[] = [
  // ───────── Chemicals (real prices from the supplied price list) ─────────
  pgr({ slug: "gibberellic-acid-10", name: "Gibberellic Acid 10% (GA3)", code: "GA10", image: "gibberellic-acid", perGram: 10, p25: 250, p100: 970, use: "Listed by the supplier for plant growth, germination and flowering/fruit-set programmes.", featured: true }),
  pgr({ slug: "gibberellic-acid-90-technical", name: "Gibberellic Acid 90% Technical Grade", code: "GA90", image: "gibberellic-acid", perGram: 170, p25: 4000, p100: 14500, use: "High-concentration technical-grade gibberellic acid for formulators and bulk buyers.", category: "technical-grade-chemicals", featured: true, stock100: 6 }),
  {
    ...pgr({ slug: "gibberellic-acid-tablet-10", name: "Gibberellic Acid Tablet 10% (10 g) + Boron + Amino", code: "GATAB", image: "gibberellic-acid", perGram: null, p25: null, p100: null, use: "Tablet format of gibberellic acid 10% with boron and amino acids, as listed on the supplier price list." }),
    variants: [{ sku: "PBC-GATAB-10G", label: "Tablet pack (10 g)", options: { pack: "10 g tablet" }, price: 150, stock: 60 }],
    specs: [["Product", "Gibberellic Acid Tablet 10% + Boron + Amino"], ["Pack", "10 g tablet"], ["Documentation", "Technical documentation available on request"]],
  },
  pgr({ slug: "naphthalene-acetic-acid-98", name: "Naphthalene Acetic Acid (NAA) 98%", code: "NAA98", image: "naphthalene-acetic-acid", perGram: 115, p25: 2700, p100: 9800, use: "Listed by the supplier for rooting, flowering and fruit set.", featured: true }),
  pgr({ slug: "6-benzylaminopurine", name: "6-Benzylaminopurine (6-BAP)", code: "6BAP", image: "6-benzylaminopurine", perGram: 150, p25: 3200, p100: 11000, use: "Cytokinin listed by the supplier for shoot development and flowering programmes." }),
  pgr({ slug: "sodium-nitrophenolate-98", name: "Sodium Nitrophenolate 98%", code: "SNP98", image: "sodium-nitrophenolate", perGram: 80, p25: 1800, p100: 6800, use: "Listed by the supplier for overall growth and yield programmes." }),
  pgr({ slug: "triacontanol-5", name: "Triacontanol 5%", code: "TRIA5", image: "triacontanol", perGram: 80, p25: 1800, p100: 6800, use: "Listed by the supplier for growth and yield programmes.", stock25: 4 }),
  pgr({ slug: "da-6-98", name: "DA-6 (Diethyl Aminoethyl Hexanoate) 98%", code: "DA698", image: "da-6", perGram: 80, p25: 1800, p100: 6800, use: "Listed by the supplier for growth, yield and stress-tolerance programmes.", featured: true }),
  pgr({ slug: "indole-3-butyric-acid-technical", name: "Indole-3-Butyric Acid (IBA) Technical Grade", code: "IBA", image: "indole-butyric-acid", perGram: 150, p25: 3500, p100: 13000, use: "Technical-grade auxin listed by the supplier for rooting of cuttings and nursery use.", category: "technical-grade-chemicals" }),
  pgr({ slug: "indole-3-acetic-acid", name: "Indole-3-Acetic Acid (IAA)", code: "IAA", image: "indole-acetic-acid", perGram: 140, p25: 3300, p100: 12000, use: "Auxin listed by the supplier for root and shoot development." }),
  pgr({ slug: "natca", name: "N-Acetyl Thiazolidine-4-Carboxylic Acid (NATCA)", code: "NATCA", image: "natca", perGram: 120, p25: 3100, p100: 11000, use: "Listed by the supplier for stress-tolerance programmes.", stock100: 0 }),
  pgr({ slug: "glycine-betaine", name: "Glycine Betaine", code: "GB", image: "glycine-betaine", perGram: 60, p25: 1600, p100: 6200, use: "Listed by the supplier for heat, drought and salinity stress programmes." }),
  pgr({ slug: "abscisic-acid", name: "Abscisic Acid (ABA)", code: "ABA", image: "abscisic-acid", perGram: 120, p25: 2800, p100: 11000, use: "Listed by the supplier for stress tolerance and fruit colouring programmes." }),
  pgr({ slug: "beta-naphthoxyacetic-acid", name: "β-Naphthoxyacetic Acid (BNOA)", code: "BNOA", image: "bnoa", perGram: 110, p25: 2900, p100: 9800, use: "Listed by the supplier for flowering and fruit set." }),
  {
    ...pgr({ slug: "paclobutrazol", name: "Paclobutrazol", code: "PBZ", image: "none", perGram: null, p25: null, p100: null, use: "Listed on the supplier price list; pricing is provided on request." }),
    images: [],
    specs: [["Product", "Paclobutrazol"], ["Pricing", "On request"], ["Documentation", "Technical documentation available on request"]],
  },

  // ───────── Padel (illustrative prices) ─────────
  {
    slug: "carbon-padel-racket-lime",
    name: "Carbon Padel Racket — Lime with Cover",
    shortDescription: "Perforated carbon-face padel racket in black and lime, supplied with a protective cover.",
    description: "A perforated-face padel racket finished in black with a lime pattern, supplied with a matching black protective cover and wrist cord as pictured. Specifications such as weight and core material are available from our team on request.",
    category: "padel", division: CHEM, brand: "pakbestcon", featured: true, isSamplePrice: true,
    images: [{ path: "/images/padel/racket-lime-with-cover.webp", alt: "Black and lime padel racket next to its black protective cover" }],
    specs: [["Face", "Perforated (as pictured)"], ["Colour", "Black / lime"], ["Included", "Protective cover, wrist cord"], ["Weight & core", "Available on request"]],
    variants: [{ sku: "PAD-LIME-01", label: "Standard", price: 18500, compareAt: 21000, stock: 12 }],
  },
  {
    slug: "carbon-racket-pink-edge-pro",
    name: "Carbon Racket — Pink Edge Pro",
    shortDescription: "Carbon-weave face with a pink protective edge guard.",
    description: "A carbon-weave racket with a high-visibility pink edge guard and black grip, shown in the supplier's product video. Detailed specifications are available on request.",
    category: "padel", division: CHEM, brand: "pakbestcon", featured: true, isSamplePrice: true,
    images: [
      { path: "/images/padel/racket-carbon-pink-edge-1.webp", alt: "Carbon racket with pink edge guard, front view" },
      { path: "/images/padel/racket-carbon-pink-edge-3.webp", alt: "Carbon racket with pink edge guard, angled view" },
      { path: "/images/padel/racket-carbon-pink-edge-2.webp", alt: "Carbon racket with pink edge guard, side view" },
    ],
    specs: [["Face", "Carbon weave (as pictured)"], ["Edge guard", "Pink"], ["Weight & core", "Available on request"]],
    variants: [{ sku: "PAD-PINKEDGE-01", label: "Standard", price: 22000, stock: 8 }],
  },
  {
    slug: "carbon-racket-orange-splash",
    name: "Carbon Racket — Orange Splash",
    shortDescription: "Black carbon face with orange splash graphics, supplied with a cover.",
    description: "Black racket with an orange splash pattern and orange frame, supplied with a black protective cover as pictured.",
    category: "padel", division: CHEM, brand: "pakbestcon", isSamplePrice: true,
    images: [
      { path: "/images/padel/racket-orange-splash.webp", alt: "Orange splash racket in its cover" },
      { path: "/images/padel/racket-orange-with-cover.webp", alt: "Orange splash racket beside its black cover" },
      { path: "/images/padel/racket-orange-with-cover-2.webp", alt: "Orange splash racket resting on its cover" },
    ],
    specs: [["Colour", "Black / orange"], ["Included", "Protective cover"], ["Weight & core", "Available on request"]],
    variants: [{ sku: "PAD-SPLASH-ORG", label: "Standard", price: 16500, stock: 10 }],
  },
  {
    slug: "carbon-racket-pink-splash",
    name: "Carbon Racket — Pink Splash",
    shortDescription: "Black face with pink splash graphics and pink frame.",
    description: "Black racket with pink splash graphics and pink frame, supplied with a protective cover.",
    category: "padel", division: CHEM, brand: "pakbestcon", isSamplePrice: true,
    images: [{ path: "/images/padel/racket-pink-splash.webp", alt: "Pink splash racket in its protective cover" }],
    specs: [["Colour", "Black / pink"], ["Included", "Protective cover"], ["Weight & core", "Available on request"]],
    variants: [{ sku: "PAD-SPLASH-PNK", label: "Standard", price: 16500, stock: 3 }],
  },
  {
    slug: "carbon-racket-blue-splash",
    name: "Carbon Racket — Blue Splash",
    shortDescription: "Black face with blue splash graphics and blue frame.",
    description: "Black racket with blue splash graphics and blue frame, supplied with a protective cover.",
    category: "padel", division: CHEM, brand: "pakbestcon", isSamplePrice: true,
    images: [{ path: "/images/padel/racket-blue-splash.webp", alt: "Blue splash racket in its protective cover" }],
    specs: [["Colour", "Black / blue"], ["Included", "Protective cover"], ["Weight & core", "Available on request"]],
    variants: [{ sku: "PAD-SPLASH-BLU", label: "Standard", price: 16500, stock: 0 }],
  },

  // ───────── Sports equipment (illustrative prices) ─────────
  {
    slug: "leather-boxing-kit-pink-blue",
    name: "Leather Boxing Kit — Pink & Blue",
    shortDescription: "Gloves, head guard and groin guard in two-tone pink and blue leather.",
    description: "A matching three-piece boxing kit — gloves, head guard and groin guard — in two-tone pink and blue leather. Custom colours and branding are available for bulk orders on request.",
    category: "sports-equipment", division: CHEM, brand: "pakbestcon", isSamplePrice: true, variantLabel: "Glove weight",
    images: [{ path: "/images/sports/boxing-set-pink-blue.webp", alt: "Pink and blue leather boxing gloves, head guard and groin guard" }],
    specs: [["Set includes", "Gloves, head guard, groin guard"], ["Colour", "Pink / blue"], ["Custom branding", "Available for bulk orders"]],
    variants: ["12 oz", "14 oz", "16 oz"].map((w, i) => ({ sku: `BOX-PB-${w.replace(" ", "")}`.toUpperCase(), label: w, options: { glove: w }, price: 24000 + i * 1000, stock: 5 })),
  },
  {
    slug: "leather-boxing-kit-gold-white",
    name: "Leather Boxing Kit — Gold & White",
    shortDescription: "Lace-up gloves, head guard and groin guard in metallic gold and white.",
    description: "Lace-up boxing gloves with matching head guard and groin guard in metallic gold and white leather. An all-white version is also available.",
    category: "sports-equipment", division: CHEM, brand: "pakbestcon", featured: true, isSamplePrice: true, variantLabel: "Colour",
    images: [
      { path: "/images/sports/boxing-set-gold-white.webp", alt: "Gold and white leather boxing kit with lace-up gloves" },
      { path: "/images/sports/boxing-set-white.webp", alt: "All-white leather boxing kit" },
    ],
    specs: [["Set includes", "Lace-up gloves, head guard, groin guard"], ["Glove closure", "Lace-up"], ["Custom branding", "Available for bulk orders"]],
    variants: [
      { sku: "BOX-GW-16OZ", label: "Gold & white — 16 oz", options: { colour: "Gold & white", glove: "16 oz" }, price: 27500, stock: 4 },
      { sku: "BOX-WH-16OZ", label: "All white — 16 oz", options: { colour: "All white", glove: "16 oz" }, price: 26500, stock: 2 },
    ],
  },

  // ───────── Footwear (illustrative prices) ─────────
  {
    slug: "leather-tassel-loafers-black",
    name: "Leather Tassel Loafers — Black",
    shortDescription: "Black calf-leather tassel loafers with moccasin stitching.",
    description: "Classic black leather tassel loafers with hand-finished moccasin stitching and a leather sole profile, made by FS Leather. Shown on cedar shoe trees.",
    category: "formal-shoes", division: "fs-leather-garments-shoes", brand: "fs-leather", featured: true, isSamplePrice: true, variantLabel: "Size (EU)",
    images: [
      { path: "/images/footwear/tassel-loafer-black.webp", alt: "Pair of black leather tassel loafers on shoe trees" },
      { path: "/images/footwear/tassel-loafer-black-2.webp", alt: "Black tassel loafers, side view" },
    ],
    specs: [["Upper", "Leather"], ["Style", "Tassel loafer, moccasin stitch"], ["Colour", "Black"], ["Sizes", "EU 39–45"]],
    variants: ["39", "40", "41", "42", "43", "44", "45"].map((s) => ({ sku: `FSL-LOAF-BLK-${s}`, label: `EU ${s}`, options: { size: s }, price: 12500, stock: s === "45" ? 0 : 6 })),
  },
  {
    slug: "leather-boxing-boots-red",
    name: "Leather Boxing Boots — Red",
    shortDescription: "High-top lace-up boxing boots in red leather with tan panels.",
    description: "High-top lace-up boxing boots in red leather with contrasting tan panels and long laces, made by FS Leather. Custom colours are available for bulk orders.",
    category: "sports-boots", division: "fs-leather-garments-shoes", brand: "fs-leather", featured: true, isSamplePrice: true, variantLabel: "Size (EU)",
    images: [{ path: "/images/footwear/boxing-boots-red.webp", alt: "Red leather high-top boxing boots" }],
    specs: [["Upper", "Leather"], ["Closure", "Lace-up, high top"], ["Colour", "Red / tan"], ["Sizes", "EU 38–45"]],
    variants: ["38", "39", "40", "41", "42", "43", "44", "45"].map((s) => ({ sku: `FSL-BOOT-RED-${s}`, label: `EU ${s}`, options: { size: s }, price: 9500, stock: 4 })),
  },
  ...PAKBESTCON_SHOES,
  {
    slug: "leather-jacket-made-to-order",
    name: "Leather Jacket — Made to Order",
    shortDescription: "Leather garments made to your size, style and colour.",
    description: "FS Leather produces leather garments to order. Share your style, size, colour and quantity and our team will send a quotation. Product photography will be added after business review.",
    category: "leather-garments", division: "fs-leather-garments-shoes", brand: "fs-leather", isSampleData: true,
    images: [],
    specs: [["Material", "Leather"], ["Production", "Made to order"], ["Pricing", "Quotation"]],
    variants: [{ sku: "FSL-JKT-MTO", label: "Made to order", price: null, stock: 0 }],
  },

  // ───────── Denim (illustrative prices) ─────────
  {
    slug: "straight-fit-denim-jeans",
    name: "Straight-Fit Denim Jeans",
    shortDescription: "Five-pocket straight-fit jeans in five wash finishes.",
    description: "Five-pocket straight-fit denim jeans from Momin Essa Denim Garments, available in stone, tint, fade, acid and mud wash finishes. Bulk and private-label orders are welcome.",
    category: "denim", division: "momin-essa-denim-garments", brand: "momin-essa", featured: true, isSamplePrice: true, variantLabel: "Wash & waist",
    images: [
      { path: "/images/garments/denim-wash-range.webp", alt: "Denim swatches in stone, tint, fade, acid and mud wash" },
      { path: "/images/garments/denim-stone-wash.webp", alt: "Stone wash denim swatch" },
      { path: "/images/garments/denim-acid-wash.webp", alt: "Acid wash denim swatch" },
      { path: "/images/garments/denim-mud-wash.webp", alt: "Mud wash denim swatch" },
    ],
    specs: [["Fit", "Straight"], ["Washes", "Stone, tint, fade, acid, mud"], ["Waist sizes", "30, 32, 34, 36"]],
    variants: ["Stone", "Tint", "Fade", "Acid", "Mud"].flatMap((wash) =>
      ["30", "32", "34", "36"].map((w) => ({
        sku: `MED-JEAN-${wash.toUpperCase()}-${w}`,
        label: `${wash} wash — W${w}`,
        options: { wash: `${wash} wash`, waist: w },
        price: 3800,
        stock: 10,
      })),
    ),
  },
  {
    slug: "custom-wash-denim-bulk",
    name: "Custom-Wash Denim — Bulk Orders",
    shortDescription: "Denim garments in your choice of wash for bulk and private-label orders.",
    description: "Bulk and private-label denim production with stone, tint, fade, acid or mud wash finishes. Tell us the garment, wash, sizes and quantity for a quotation.",
    category: "denim", division: "momin-essa-denim-garments", brand: "momin-essa",
    images: [
      { path: "/images/garments/denim-tint-wash.webp", alt: "Tint wash denim swatch" },
      { path: "/images/garments/denim-fade-wash.webp", alt: "Fade wash denim swatch" },
    ],
    specs: [["Washes", "Stone, tint, fade, acid, mud"], ["Order type", "Bulk / private label"], ["Pricing", "Quotation"]],
    variants: [{ sku: "MED-BULK", label: "Bulk quotation", price: null, stock: 0 }],
  },

  // ───────── Surgical — names, codes & sizes from the IS Sandhu catalogue; prices illustrative ─────────
  {
    slug: "spencer-wells-artery-forceps",
    name: "Spencer Wells Artery Forceps",
    shortDescription: "Box joint, serrated jaws. Straight and curved, 127–203 mm.",
    description: "Spencer Wells artery forceps with box joint and serrated jaws, available straight or curved in four lengths. Catalogue codes SC-GI/035 to SC-GI/042; other sizes available on request.",
    category: "artery-forceps", division: "is-sandhu-surgical", brand: "is-sandhu", featured: true, isSamplePrice: true, variantLabel: "Pattern & length",
    images: [{ path: "/images/surgical/spencer-wells-artery-forceps.webp", alt: "Spencer Wells artery forceps, catalogue drawing" }],
    specs: [["Joint", "Box joint"], ["Jaws", "Serrated"], ["Patterns", "Straight, curved"], ["Lengths", "127, 152, 177, 203 mm"]],
    variants: [
      mm("SC-GI/035", "Straight — 127 mm", { pattern: "Straight", length: "127 mm" }, 650),
      mm("SC-GI/036", "Straight — 152 mm", { pattern: "Straight", length: "152 mm" }, 700),
      mm("SC-GI/037", "Straight — 177 mm", { pattern: "Straight", length: "177 mm" }, 750),
      mm("SC-GI/038", "Straight — 203 mm", { pattern: "Straight", length: "203 mm" }, 800),
      mm("SC-GI/039", "Curved — 127 mm", { pattern: "Curved", length: "127 mm" }, 650),
      mm("SC-GI/040", "Curved — 152 mm", { pattern: "Curved", length: "152 mm" }, 700),
      mm("SC-GI/041", "Curved — 177 mm", { pattern: "Curved", length: "177 mm" }, 750),
      mm("SC-GI/042", "Curved — 203 mm", { pattern: "Curved", length: "203 mm" }, 800),
    ],
  },
  {
    slug: "rochester-pean-artery-forceps",
    name: "Rochester-Pean Artery Forceps",
    shortDescription: "Box joint. Straight and curved, 165–240 mm.",
    description: "Rochester-Pean artery forceps with box joint, available straight or curved. Catalogue codes SC-GI/044 to SC-GI/051.",
    category: "artery-forceps", division: "is-sandhu-surgical", brand: "is-sandhu", isSamplePrice: true, variantLabel: "Pattern & length",
    images: [{ path: "/images/surgical/rochester-pean-artery-forceps.webp", alt: "Rochester-Pean artery forceps, catalogue drawing" }],
    specs: [["Joint", "Box joint"], ["Patterns", "Straight, curved"], ["Lengths", "165–240 mm"]],
    variants: [
      mm("SC-GI/044", "Straight — 165 mm", { pattern: "Straight", length: "165 mm" }, 850),
      mm("SC-GI/045", "Straight — 190 mm", { pattern: "Straight", length: "190 mm" }, 900),
      mm("SC-GI/046", "Straight — 205 mm", { pattern: "Straight", length: "205 mm" }, 950),
      mm("SC-GI/047", "Straight — 240 mm", { pattern: "Straight", length: "240 mm" }, 1050),
      mm("SC-GI/048", "Curved — 165 mm", { pattern: "Curved", length: "165 mm" }, 850),
      mm("SC-GI/049", "Curved — 180 mm", { pattern: "Curved", length: "180 mm" }, 900),
      mm("SC-GI/050", "Curved — 205 mm", { pattern: "Curved", length: "205 mm" }, 950),
      mm("SC-GI/051", "Curved — 240 mm", { pattern: "Curved", length: "240 mm" }, 1050),
    ],
  },
  {
    slug: "moynihan-artery-forceps",
    name: "Moynihan Artery Forceps",
    shortDescription: "Box joint, half-serrated jaws. 145 and 180 mm.",
    description: "Moynihan artery forceps with box joint and half-serrated jaws, straight or curved. Catalogue codes SC-GI/018, 019, 068 and 069.",
    category: "artery-forceps", division: "is-sandhu-surgical", brand: "is-sandhu", isSamplePrice: true, variantLabel: "Pattern & length",
    images: [{ path: "/images/surgical/moynihan-artery-forceps.webp", alt: "Moynihan artery forceps, catalogue drawing" }],
    specs: [["Joint", "Box joint"], ["Jaws", "Half-serrated"], ["Lengths", "145, 180 mm"]],
    variants: [
      mm("SC-GI/018", "Straight — 145 mm", { pattern: "Straight", length: "145 mm" }, 750),
      mm("SC-GI/068", "Straight — 180 mm", { pattern: "Straight", length: "180 mm" }, 850),
      mm("SC-GI/019", "Curved — 145 mm", { pattern: "Curved", length: "145 mm" }, 750),
      mm("SC-GI/069", "Curved — 180 mm", { pattern: "Curved", length: "180 mm" }, 850),
    ],
  },
  {
    slug: "mayo-scissors",
    name: "Mayo Scissors",
    shortDescription: "Premium stainless steel operating scissors, straight and curved, 140–230 mm.",
    description: "Mayo operating scissors in premium quality stainless steel, available straight or curved in four lengths. Catalogue codes SC-GI/409 to SC-GI/412a.",
    category: "surgical-scissors", division: "is-sandhu-surgical", brand: "is-sandhu", featured: true, isSamplePrice: true, variantLabel: "Pattern & length",
    images: [{ path: "/images/surgical/mayo-scissors.webp", alt: "Mayo scissors, catalogue drawing" }],
    specs: [["Material", "Stainless steel"], ["Patterns", "Straight, curved"], ["Lengths", "140, 160, 190, 230 mm"]],
    variants: [
      mm("SC-GI/409", "Straight — 140 mm", { pattern: "Straight", length: "140 mm" }, 900),
      mm("SC-GI/409a", "Straight — 160 mm", { pattern: "Straight", length: "160 mm" }, 950),
      mm("SC-GI/411", "Straight — 190 mm", { pattern: "Straight", length: "190 mm" }, 1050),
      mm("SC-GI/411a", "Straight — 230 mm", { pattern: "Straight", length: "230 mm" }, 1200),
      mm("SC-GI/410", "Curved — 140 mm", { pattern: "Curved", length: "140 mm" }, 900),
      mm("SC-GI/410a", "Curved — 160 mm", { pattern: "Curved", length: "160 mm" }, 950),
      mm("SC-GI/412", "Curved — 190 mm", { pattern: "Curved", length: "190 mm" }, 1050),
      mm("SC-GI/412a", "Curved — 230 mm", { pattern: "Curved", length: "230 mm" }, 1200),
    ],
  },
  {
    slug: "metzenbaum-scissors",
    name: "Metzenbaum Scissors",
    shortDescription: "Premium stainless steel dissecting scissors, 147–280 mm.",
    description: "Metzenbaum dissecting scissors in premium quality stainless steel, straight or curved. Catalogue codes SC-GI/405 to SC-GI/408d.",
    category: "surgical-scissors", division: "is-sandhu-surgical", brand: "is-sandhu", isSamplePrice: true, variantLabel: "Pattern & length",
    images: [{ path: "/images/surgical/metzenbaum-scissors.webp", alt: "Metzenbaum scissors, catalogue drawing" }],
    specs: [["Material", "Stainless steel"], ["Patterns", "Straight, curved"], ["Lengths", "147–280 mm"]],
    variants: [
      mm("SC-GI/406", "Straight — 147 mm", { pattern: "Straight", length: "147 mm" }, 1000),
      mm("SC-GI/405", "Straight — 180 mm", { pattern: "Straight", length: "180 mm" }, 1100),
      mm("SC-GI/406a", "Straight — 200 mm", { pattern: "Straight", length: "200 mm" }, 1200),
      mm("SC-GI/406b", "Straight — 230 mm", { pattern: "Straight", length: "230 mm" }, 1300),
      mm("SC-GI/406c", "Straight — 250 mm", { pattern: "Straight", length: "250 mm" }, 1400),
      mm("SC-GI/406d", "Straight — 280 mm", { pattern: "Straight", length: "280 mm" }, 1500),
      mm("SC-GI/408", "Curved — 147 mm", { pattern: "Curved", length: "147 mm" }, 1000),
      mm("SC-GI/407", "Curved — 185 mm", { pattern: "Curved", length: "185 mm" }, 1100),
      mm("SC-GI/408a", "Curved — 200 mm", { pattern: "Curved", length: "200 mm" }, 1200),
      mm("SC-GI/408b", "Curved — 230 mm", { pattern: "Curved", length: "230 mm" }, 1300),
      mm("SC-GI/408c", "Curved — 250 mm", { pattern: "Curved", length: "250 mm" }, 1400),
      mm("SC-GI/408d", "Curved — 280 mm", { pattern: "Curved", length: "280 mm" }, 1500),
    ],
  },
  {
    slug: "mayo-hegar-needle-holder-tc",
    name: "Mayo-Hegar Needle Holder — Tungsten Carbide",
    shortDescription: "Tungsten carbide insert, box joint, satin finish, straight. Gold bows.",
    description: "Mayo-Hegar needle holder with tungsten carbide insert, box joint and satin finish; gold bows identify the tungsten carbide range. Catalogue codes SC-GI/472 and SC-GI/214–216; longer sizes available.",
    category: "needle-holders", division: "is-sandhu-surgical", brand: "is-sandhu", featured: true, isSamplePrice: true, variantLabel: "Length",
    images: [{ path: "/images/surgical/mayo-hegar-needle-holder.webp", alt: "Mayo-Hegar tungsten carbide needle holder with gold bows, catalogue drawing" }],
    specs: [["Insert", "Tungsten carbide"], ["Joint", "Box joint"], ["Finish", "Satin"], ["Identification", "Gold bows"]],
    variants: [
      mm("SC-GI/472", "130 mm", { length: "130 mm" }, 1600),
      mm("SC-GI/214", "159 mm", { length: "159 mm" }, 1750),
      mm("SC-GI/215", "178 mm", { length: "178 mm" }, 1900),
      mm("SC-GI/216", "209 mm", { length: "209 mm" }, 2100),
    ],
  },
  {
    slug: "debakey-needle-holder-tc",
    name: "DeBakey Needle Holder — Tungsten Carbide, 250 mm",
    shortDescription: "250 mm tungsten carbide needle holder with gold bows.",
    description: "DeBakey needle holder, 250 mm, from the tungsten carbide range with gold bows. Catalogue code THC/SC-5642a.",
    category: "needle-holders", division: "is-sandhu-surgical", brand: "is-sandhu", isSamplePrice: true,
    images: [{ path: "/images/surgical/debakey-needle-holder.webp", alt: "DeBakey tungsten carbide needle holder, catalogue drawing" }],
    specs: [["Insert", "Tungsten carbide"], ["Length", "250 mm"], ["Identification", "Gold bows"]],
    variants: [mm("THC/SC-5642a", "250 mm", { length: "250 mm" }, 2600, 12)],
  },
  {
    slug: "kidney-dish-stainless-steel",
    name: "Kidney Dish — Stainless Steel",
    shortDescription: "Stainless steel kidney dish, 152–305 mm.",
    description: "Stainless steel kidney dish in four sizes. Catalogue codes SC-GI/380 to SC-GI/383.",
    category: "hollow-ware", division: "is-sandhu-surgical", brand: "is-sandhu", isSamplePrice: true, variantLabel: "Size",
    images: [{ path: "/images/surgical/kidney-dish.webp", alt: "Stainless steel kidney dish, catalogue drawing" }],
    specs: [["Material", "Stainless steel"], ["Sizes", "152, 203, 254, 305 mm"]],
    variants: [
      mm("SC-GI/380", "152 mm", { size: "152 mm" }, 550, 40),
      mm("SC-GI/381", "203 mm", { size: "203 mm" }, 700, 40),
      mm("SC-GI/382", "254 mm", { size: "254 mm" }, 850, 30),
      mm("SC-GI/383", "305 mm", { size: "305 mm" }, 1000, 20),
    ],
  },
  {
    slug: "lotion-bowl-stainless-steel",
    name: "Lotion Bowl — Stainless Steel",
    shortDescription: "Stainless steel lotion bowl without lid, 102–305 mm.",
    description: "Stainless steel lotion bowl without lid, in five sizes. Catalogue codes SC-GI/384 to SC-GI/388.",
    category: "hollow-ware", division: "is-sandhu-surgical", brand: "is-sandhu", isSamplePrice: true, variantLabel: "Diameter",
    images: [{ path: "/images/surgical/lotion-bowl.webp", alt: "Stainless steel lotion bowl, catalogue drawing" }],
    specs: [["Material", "Stainless steel"], ["Lid", "Without lid"], ["Sizes", "102, 152, 203, 254, 305 mm"]],
    variants: [
      mm("SC-GI/384", "102 mm", { size: "102 mm" }, 400, 40),
      mm("SC-GI/385", "152 mm", { size: "152 mm" }, 550, 40),
      mm("SC-GI/386", "203 mm", { size: "203 mm" }, 700, 30),
      mm("SC-GI/387", "254 mm", { size: "254 mm" }, 900, 20),
      mm("SC-GI/388", "305 mm", { size: "305 mm" }, 1100, 10),
    ],
  },
  {
    slug: "instrument-tray-stainless-steel",
    name: "Instrument Tray — Stainless Steel",
    shortDescription: "Stainless steel instrument tray, three sizes; lids available.",
    description: "Stainless steel instrument tray in three sizes. Catalogue codes SC-GI/389, 391 and 393; matching lids (SC-GI/390, 392, 394) available on request.",
    category: "hollow-ware", division: "is-sandhu-surgical", brand: "is-sandhu", isSamplePrice: true, variantLabel: "Size",
    images: [{ path: "/images/surgical/instrument-tray.webp", alt: "Stainless steel instrument tray with lid, catalogue drawing" }],
    specs: [["Material", "Stainless steel"], ["Sizes", "254×203×50, 305×254×50, 356×305×50 mm"], ["Lids", "Available on request"]],
    variants: [
      mm("SC-GI/389", "254 × 203 × 50 mm", { size: "254×203×50 mm" }, 2200, 15),
      mm("SC-GI/391", "305 × 254 × 50 mm", { size: "305×254×50 mm" }, 2700, 10),
      mm("SC-GI/393", "356 × 305 × 50 mm", { size: "356×305×50 mm" }, 3200, 6),
    ],
  },
  {
    slug: "hairdressing-scissors-set-with-pouch",
    name: "Hairdressing Scissors Set with Pouch",
    shortDescription: "Rose-gold cutting and thinning scissors in a zip pouch.",
    description: "Professional hairdressing scissors with rose-gold finish, supplied in a black zip pouch. Available as a single cutting scissor or a cutting-and-thinning pair.",
    category: "ent-beauty-instruments", division: "is-sandhu-surgical", brand: "is-sandhu", featured: true, isSamplePrice: true, variantLabel: "Set",
    images: [
      { path: "/images/surgical/barber-scissors-pouch.webp", alt: "Pair of rose-gold hairdressing scissors in a black pouch" },
      { path: "/images/surgical/barber-scissors-set.webp", alt: "Single and paired hairdressing scissors in black pouches" },
    ],
    specs: [["Finish", "Rose gold"], ["Included", "Zip pouch"], ["Options", "Single scissor, cutting + thinning pair"]],
    variants: [
      { sku: "ISS-HAIR-SINGLE", label: "Single cutting scissor", options: { set: "Single" }, price: 3200, stock: 15 },
      { sku: "ISS-HAIR-PAIR", label: "Cutting + thinning pair", options: { set: "Pair" }, price: 5800, stock: 10 },
    ],
  },
  {
    slug: "ent-instrument-range",
    name: "Ear, Nose & Throat Instrument Range",
    shortDescription: "Specula, forceps and ENT instruments — quotation by item list.",
    description: "IS Sandhu supplies a range of ear, nose and throat instruments, as shown in the General Surgical Instruments Catalogue. Send your item list and quantities for a quotation.",
    category: "ent-beauty-instruments", division: "is-sandhu-surgical", brand: "is-sandhu",
    images: [{ path: "/images/surgical/ent-instruments.webp", alt: "Selection of ear, nose and throat instruments" }],
    specs: [["Range", "Ear, nose & throat instruments"], ["Pricing", "Quotation by item list"]],
    variants: [{ sku: "ISS-ENT-RANGE", label: "Quotation", price: null, stock: 0 }],
  },
  {
    slug: "beauty-instrument-range",
    name: "Beauty & Barber Instrument Range",
    shortDescription: "Razors, scissors, thinning shears and combs — quotation by item list.",
    description: "Black-finish barber and beauty instruments including straight razors, cutting and thinning scissors and combs. Send your item list for a quotation.",
    category: "ent-beauty-instruments", division: "is-sandhu-surgical", brand: "is-sandhu",
    images: [{ path: "/images/surgical/beauty-instruments.webp", alt: "Black barber razors, scissors and comb" }],
    specs: [["Range", "Barber & beauty instruments"], ["Pricing", "Quotation by item list"]],
    variants: [{ sku: "ISS-BEAUTY-RANGE", label: "Quotation", price: null, stock: 0 }],
  },
];

export const siteSettings: Record<string, unknown> = {
  announcement: {
    enabled: true,
    text: "Wholesale & export enquiries welcome across all PakBestCon divisions.",
    linkLabel: "Contact our team",
    linkHref: "/contact",
  },
  hero: {
    eyebrow: "PakBestCon Group · Lahore and Sialkot, Pakistan",
    title: "Instruments, chemicals, sports goods and leather from Pakistan.",
    subtitle:
      "PakBestCon is a group of seven companies. Order surgical instruments, plant growth regulators, padel rackets, leather footwear and denim online, or ask for a quotation on bulk and export quantities.",
  },

  contact: {
    email: "pakbestcon@yahoo.com",
    phones: ["0300-8822924", "0323-8808180"],
    offices: [
      { label: "PakBestCon Chemicals — Lahore", address: "H. No. 253, Mumddot Block, Mustafa Town, Wahdat Road, Lahore" },
      { label: "IS Sandhu Surgical — Sialkot", address: "Daska Road, Sialkot, Pakistan" },
    ],
    hours: "",
  },
  whatsapp: { number: "", defaultMessage: "" },
  commerce: {
    deliveryFeeMinor: 25000,
    freeDeliveryThresholdMinor: null,
    deliveryFeeIsSample: true,
    codEnabled: true,
    bankTransferEnabled: true,
    quoteEnabled: true,
    bankTransferInstructions: "",
  },
};
