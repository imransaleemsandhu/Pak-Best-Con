/**
 * LEGACY — do not use for new conversions. Before chart-based sizing (docs/architecture/SIZING_AND_CUSTOMS.md), adult
 * men's footwear stocked in EU sizes was converted with these definitions:
 *   - EU / Paris point: one size = 2/3 cm of last length → last length (cm) = EU × 2/3.
 *   - UK adult: one size = 1 barleycorn (1/3 inch), UK 0 = 25 barleycorns → UK = 3 × last length (in) − 25.
 *   - US men's: US = UK + 1.
 * Migration 20261214100800_footwear_size_chart turned the same numbers into an approved chart. What remains here:
 * displaying order lines placed before that migration (they have no size snapshot), and the migration's tests.
 */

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

/** Parse a stored EU size value ("41", "41.5"); null when the value is not a plausible adult EU shoe size. */
export function parseEuSize(value: string): number | null {
  const n = Number(value.trim());
  return Number.isFinite(n) && n >= 30 && n <= 52 ? n : null;
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/**
 * Order lines placed before chart-based sizing stored only the label "EU 41". Shown as "EU 41 · UK 7.5 · US 8.5" —
 * the conversion those orders were sold with. Any other label is returned unchanged.
 */
export function describeLegacyVariantLabel(label: string): string {
  const m = /^EU\s+(\d{2}(?:\.5)?)$/i.exec(label.trim());
  const eu = m?.[1] ? parseEuSize(m[1]) : null;
  if (eu === null) return label;
  return `EU ${fmt(eu)} · UK ${fmt(euToUk(eu))} · US ${fmt(euToUsMen(eu))}`;
}
