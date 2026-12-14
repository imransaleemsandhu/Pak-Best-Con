/**
 * Measurement units. Physical sizes are stored as integer millimetres; centimetres and inches are display/input units.
 */

export const MEASUREMENT_UNITS = ["cm", "in"] as const;
export type MeasurementUnit = (typeof MEASUREMENT_UNITS)[number];

export const MM_PER_INCH = 25.4;

export function mmToCm(mm: number): number {
  return Math.round(mm) / 10;
}

/** Inches to one decimal place (tape measures in inches are read to 1/8", so 0.1" is finer than needed). */
export function mmToIn(mm: number): number {
  return Math.round((mm / MM_PER_INCH) * 10) / 10;
}

export function toMm(value: number, unit: MeasurementUnit): number {
  return Math.round(unit === "cm" ? value * 10 : value * MM_PER_INCH);
}

export function fromMm(mm: number, unit: MeasurementUnit): number {
  return unit === "cm" ? mmToCm(mm) : mmToIn(mm);
}

const trim = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** "96–101" / "96" in the given unit (no unit suffix). */
export function formatRange(minMm: number, maxMm: number, unit: MeasurementUnit): string {
  const a = trim(fromMm(minMm, unit));
  const b = trim(fromMm(maxMm, unit));
  return a === b ? a : `${a}–${b}`;
}

/**
 * Parse a staff-entered measurement: "96", "96.5", "96-101", "96 – 101" (en dash). Returns millimetres or null.
 * Rejects negative, zero, reversed or absurd values (> 10 m).
 */
export function parseRangeToMm(input: string, unit: MeasurementUnit): { minMm: number; maxMm: number } | null {
  const m = /^\s*(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:[-–—]\s*(\d{1,5}(?:[.,]\d{1,2})?)\s*)?$/.exec(input);
  if (!m) return null;
  const a = Number(m[1]!.replace(",", "."));
  const b = m[2] ? Number(m[2].replace(",", ".")) : a;
  const minMm = toMm(a, unit);
  const maxMm = toMm(b, unit);
  if (!(minMm > 0) || maxMm < minMm || maxMm > 10_000) return null;
  return { minMm, maxMm };
}
