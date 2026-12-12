/**
 * International size conversion. Variants keep their canonical stored size (footwear: EU, denim: waist in inches), so
 * stock, cart and order mapping never change; other systems are derived for display only.
 *
 * Footwear (adult, men's sizing) is derived from the definitions of each system rather than one brand's chart:
 *   - EU / Paris point: one size = 2/3 cm of last length → last length (cm) = EU × 2/3.
 *   - UK adult: one size = 1 barleycorn (1/3 inch), UK 0 = 25 barleycorns → UK = 3 × last length (in) − 25.
 *   - US men's: US = UK + 1.
 * Results are rounded to the nearest half size. Individual brands and lasts differ by up to half a size, which the UI
 * states. Clothing sizes follow different rules and are never converted with this table.
 */

export const SHOE_SYSTEMS = ["EU", "UK", "US"] as const;
export type ShoeSystem = (typeof SHOE_SYSTEMS)[number];

const CM_PER_INCH = 2.54;

const roundHalf = (n: number) => Math.round(n * 2) / 2;

/** Last length in centimetres for an EU (Paris point) size. */
export function euLastLengthCm(eu: number): number {
  return (eu * 2) / 3;
}

export function euToUk(eu: number): number {
  return roundHalf((3 * euLastLengthCm(eu)) / CM_PER_INCH - 25);
}

export function euToUsMen(eu: number): number {
  return euToUk(eu) + 1;
}

export function convertShoeSize(eu: number, system: ShoeSystem): number {
  if (system === "UK") return euToUk(eu);
  if (system === "US") return euToUsMen(eu);
  return eu;
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function formatShoeSize(eu: number, system: ShoeSystem): string {
  return `${system} ${fmt(convertShoeSize(eu, system))}`;
}

/** Products whose size option holds EU footwear sizes (set by the catalogue as variantLabel "Size (EU)"). */
export function isEuShoeSizing(variantLabel: string | null | undefined): boolean {
  return /^size\s*\(eu\)$/i.test((variantLabel ?? "").trim());
}

/** Parse a stored EU size value ("41", "41.5"); null when the value is not a plausible adult EU shoe size. */
export function parseEuSize(value: string): number | null {
  const n = Number(value.trim());
  return Number.isFinite(n) && n >= 30 && n <= 52 ? n : null;
}

/**
 * "EU 41" → "EU 41 · UK 7.5 · US 8.5" for carts, orders and e-mails. Any other label is returned unchanged.
 */
export function describeVariantLabel(label: string): string {
  const m = /^EU\s+(\d{2}(?:\.5)?)$/i.exec(label.trim());
  const eu = m?.[1] ? parseEuSize(m[1]) : null;
  if (eu === null) return label;
  return SHOE_SYSTEMS.map((s) => formatShoeSize(eu, s)).join(" · ");
}

/** Jeans waist sizes are the same number in the US and UK (inches); EU shoppers think in centimetres. */
export function waistInchesToCm(inches: number): number {
  return Math.round(inches * CM_PER_INCH);
}
