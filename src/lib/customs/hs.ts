/**
 * Harmonized System (HS) and national tariff code validation — structure only. A code that passes these checks is
 * well-formed, not necessarily the right classification: that is decided by a reviewer against an official source.
 *
 * - The HS is harmonised internationally at 6 digits (chapter 2 + heading 2 + subheading 2). Chapters 01–97 exist;
 *   chapter 77 is reserved and unused; chapters 98/99 are for national use only and are not HS subheadings.
 * - National tariff codes extend the 6-digit HS code and always start with it. Their length differs per country;
 *   only lengths we are sure of are enforced, other countries accept 6–14 digits.
 */
import { EU_MEMBER_STATES, isCountryCode } from "./countries";

export const CURRENT_HS_EDITION = "HS2022";

/** Strip separators staff commonly type ("6403.99", "6403 99 05 90"). */
export function normalizeCode(input: string): string {
  return input.replace(/[\s.\-]/g, "");
}

export function hsChapter(hs: string): number {
  return Number(hs.slice(0, 2));
}

/** Null when valid, otherwise a reason. */
export function hsCodeError(input: string): string | null {
  const hs = normalizeCode(input);
  if (!/^\d+$/.test(hs)) return "Use digits only, e.g. 640399 or 6403.99.";
  if (hs.length !== 6) return "The international HS code has exactly 6 digits. Put longer national codes under tariff codes.";
  const ch = hsChapter(hs);
  if (ch < 1 || ch > 97) return `Chapter ${hs.slice(0, 2)} is not an HS chapter (01–97).`;
  if (ch === 77) return "Chapter 77 is reserved in the HS and has no codes.";
  if (hs.slice(2, 4) === "00") return "Headings start at 01 — check the 3rd and 4th digits.";
  return null;
}

/** Known national tariff code lengths (digits). */
const EU_LENGTHS = [8, 10] as const; // CN 8 digits, TARIC 10 digits
const KNOWN_LENGTHS: Record<string, readonly number[]> = {
  PK: [8], // Pakistan Customs Tariff (PCT)
  US: [8, 10], // HTSUS rate line 8, statistical suffix 10
  GB: [8, 10], // UK commodity code: 8 for exports, 10 for imports
  CA: [8, 10],
  AU: [8],
  IN: [8], // ITC-HS
  CN: [8, 10],
  JP: [9], // statistical code
  ...Object.fromEntries(EU_MEMBER_STATES.map((c) => [c, EU_LENGTHS])),
};

export function knownTariffLengths(country: string): readonly number[] | null {
  return KNOWN_LENGTHS[country] ?? null;
}

/** Null when valid for that destination, otherwise a reason. */
export function tariffCodeError(country: string, input: string, hsCode: string | null): string | null {
  if (!isCountryCode(country)) return "Choose a valid country.";
  const code = normalizeCode(input);
  if (!/^\d+$/.test(code)) return "Use digits only.";
  if (!hsCode) return "Enter the 6-digit HS code first — national codes extend it.";
  if (!code.startsWith(hsCode)) return `A tariff code must start with the product's HS code ${hsCode}.`;
  const lengths = knownTariffLengths(country);
  if (lengths && !lengths.includes(code.length)) return `${country} tariff codes have ${lengths.join(" or ")} digits.`;
  if (!lengths && (code.length < 6 || code.length > 14)) return "Tariff codes have 6 to 14 digits.";
  return null;
}

/** "640399" → "6403.99"; "6403990590" → "6403.99.05.90". */
export function formatCode(code: string): string {
  return code.length <= 4 ? code : `${code.slice(0, 4)}.${code.slice(4).replace(/(\d{2})(?=\d)/g, "$1.")}`;
}
