/**
 * Money helpers. All amounts are integer minor units (paisa). 1 PKR = 100 paisa.
 * Never use floating point to add or multiply money.
 */

export const CURRENCY = "PKR";
export const MINOR_PER_MAJOR = 100;
/** Upper bound for a single order (Int column safety). Larger orders go through quotation. */
export const MAX_ORDER_TOTAL_MINOR = 20_000_000 * MINOR_PER_MAJOR;

export function toMinor(major: number | string): number {
  const text = typeof major === "number" ? major.toFixed(2) : major.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) throw new Error(`Invalid money amount: ${major}`);
  const [whole, frac = ""] = text.split(".");
  return Number(whole) * MINOR_PER_MAJOR + Number((frac + "00").slice(0, 2));
}

/** Minor units → decimal string for forms, e.g. 125050 → "1250.50", 97000 → "970". */
export function toMajorString(minor: number): string {
  const whole = Math.trunc(minor / MINOR_PER_MAJOR);
  const frac = Math.abs(minor % MINOR_PER_MAJOR);
  return frac === 0 ? String(whole) : `${whole}.${String(frac).padStart(2, "0")}`;
}

const formatter = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2, minimumFractionDigits: 0 });

/** Display string, e.g. "Rs 14,500". */
export function formatPrice(minor: number | null | undefined): string {
  if (minor === null || minor === undefined) return "Price on request";
  const major = minor / MINOR_PER_MAJOR; // display only
  return `Rs ${formatter.format(major)}`;
}

export function multiply(unitMinor: number, quantity: number): number {
  if (!Number.isSafeInteger(unitMinor) || !Number.isSafeInteger(quantity)) throw new Error("Money must be integers");
  return unitMinor * quantity;
}

export function sum(values: readonly number[]): number {
  return values.reduce((acc, v) => acc + v, 0);
}

export function discountPercent(priceMinor: number, compareAtMinor: number | null | undefined): number | null {
  if (!compareAtMinor || compareAtMinor <= priceMinor) return null;
  return Math.round(((compareAtMinor - priceMinor) / compareAtMinor) * 100);
}
