/**
 * Chart-based size conversion and the rules a chart must satisfy. Pure functions shared by server validation, the
 * admin editor and the storefront. A "conversion" is always a lookup in one approved chart row — never a formula.
 */
import { CATEGORY_RULES, SIZE_SYSTEM_LABEL, type MeasurementKey, type SizeAudience, type SizeCategory, type SizeSystem } from "./catalog";

export interface ChartRowData {
  id?: string;
  labels: Partial<Record<SizeSystem, string>>;
  measurements: Partial<Record<MeasurementKey, { minMm: number; maxMm: number }>>;
}

export interface ChartData {
  name: string;
  category: SizeCategory;
  audience: SizeAudience;
  systems: SizeSystem[];
  primarySystem: SizeSystem;
  measurementKeys: MeasurementKey[];
  source: string | null;
  rows: ChartRowData[];
}

export interface ChartIssue {
  path: string;
  message: string;
}

export const MAX_CHART_ROWS = 60;
export const MAX_LABEL_LENGTH = 24;

/**
 * Validate a chart against its category rules. Returns blocking errors and non-blocking warnings.
 * `forApproval` additionally requires a source.
 */
export function validateChart(chart: ChartData, opts: { forApproval?: boolean } = {}): { errors: ChartIssue[]; warnings: ChartIssue[] } {
  const errors: ChartIssue[] = [];
  const warnings: ChartIssue[] = [];
  const rules = CATEGORY_RULES[chart.category];
  const err = (path: string, message: string) => errors.push({ path, message });

  if (chart.systems.length === 0) err("systems", "Choose at least one size system.");
  if (new Set(chart.systems).size !== chart.systems.length) err("systems", "Each size system can be used once.");
  for (const s of chart.systems) if (!rules.systems.includes(s)) err("systems", `${SIZE_SYSTEM_LABEL[s]} sizes are not used for ${rules.label.toLowerCase()}.`);
  if (!chart.systems.includes(chart.primarySystem)) err("primarySystem", "The primary system must be one of the chart's systems.");
  if (!rules.audiences.includes(chart.audience)) err("audience", `${rules.label} charts cannot be for this audience — use an ${chart.category.startsWith("CHILDRENS") ? "children's" : "adult"} audience.`);
  // US men's and women's footwear use different scales: a "unisex" US footwear column would be wrong for one of them.
  if (chart.category === "FOOTWEAR" && chart.systems.includes("US") && chart.audience !== "MEN" && chart.audience !== "WOMEN") {
    err("audience", "US footwear sizes differ for men and women — make separate men's and women's charts.");
  }
  if (new Set(chart.measurementKeys).size !== chart.measurementKeys.length) err("measurementKeys", "Each measurement can be used once.");
  for (const k of chart.measurementKeys) if (!rules.measurements.includes(k)) err("measurementKeys", `“${k}” is not a ${rules.label.toLowerCase()} measurement.`);

  if (chart.rows.length === 0) err("rows", "Add at least one size.");
  if (chart.rows.length > MAX_CHART_ROWS) err("rows", `A chart can have up to ${MAX_CHART_ROWS} sizes.`);

  const seen = new Map<SizeSystem, Map<string, number>>();
  chart.rows.forEach((row, i) => {
    const at = `rows.${i}`;
    if (!row.labels[chart.primarySystem]?.trim()) err(`${at}.labels.${chart.primarySystem}`, `Size ${i + 1} needs a ${chart.primarySystem} label (the primary system).`);
    for (const [sys, raw] of Object.entries(row.labels) as [SizeSystem, string | undefined][]) {
      const label = raw?.trim();
      if (!label) continue;
      if (!chart.systems.includes(sys)) err(`${at}.labels.${sys}`, `${sys} is not a system of this chart.`);
      if (label.length > MAX_LABEL_LENGTH) err(`${at}.labels.${sys}`, `Labels are at most ${MAX_LABEL_LENGTH} characters.`);
      const bySys = seen.get(sys) ?? new Map<string, number>();
      const prev = bySys.get(label.toLowerCase());
      if (prev !== undefined) {
        if (sys === chart.primarySystem) err(`${at}.labels.${sys}`, `${sys} ${label} is used by sizes ${prev + 1} and ${i + 1} — primary labels must be unique.`);
        else warnings.push({ path: `${at}.labels.${sys}`, message: `${sys} ${label} appears for sizes ${prev + 1} and ${i + 1}; shoppers will see the ${chart.primarySystem} size beside it.` });
      } else bySys.set(label.toLowerCase(), i);
      seen.set(sys, bySys);
    }
    for (const [key, m] of Object.entries(row.measurements) as [MeasurementKey, { minMm: number; maxMm: number } | undefined][]) {
      if (!m) continue;
      if (!chart.measurementKeys.includes(key)) err(`${at}.measurements.${key}`, `${key} is not a measurement of this chart.`);
      if (!Number.isInteger(m.minMm) || !Number.isInteger(m.maxMm) || m.minMm <= 0 || m.maxMm < m.minMm || m.maxMm > 10_000) {
        err(`${at}.measurements.${key}`, `Size ${i + 1}: enter a positive measurement (or a range from low to high).`);
      }
    }
  });

  if (opts.forApproval && !chart.source?.trim()) err("source", "Record where this chart comes from before approving it.");
  return { errors, warnings };
}

/** A row's label in one system; null when the chart has no value for it (never guessed). */
export function labelFor(row: Pick<ChartRowData, "labels">, system: SizeSystem): string | null {
  return row.labels[system]?.trim() || null;
}

/** Equivalent labels of a row in every other system, in the given order, skipping blanks. */
export function equivalents(row: Pick<ChartRowData, "labels">, systems: readonly SizeSystem[], except: SizeSystem): { system: SizeSystem; label: string }[] {
  return systems.filter((s) => s !== except).flatMap((s) => {
    const label = labelFor(row, s);
    return label ? [{ system: s, label }] : [];
  });
}

// ───────────── Default size system ─────────────

const EU_EEA_CH = new Set(["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "CH"]);

/** The size system shoppers in a country most commonly expect, if any. A hint only — never a requirement. */
export function countrySizeSystem(country: string | null | undefined): SizeSystem | null {
  const c = country?.trim().toUpperCase();
  if (!c) return null;
  if (c === "GB" || c === "IE") return "UK"; // Ireland is in the EU but shops largely in UK sizes; EU is offered too.
  if (c === "US") return "US";
  if (c === "AU" || c === "NZ") return "AU";
  if (c === "JP") return "JP";
  if (c === "CN") return "CN";
  if (EU_EEA_CH.has(c)) return "EU";
  return null;
}

/**
 * Which system to show first. (1) the shopper's explicit choice, (2) a country hint (delivery country, else IP
 * country), (3) International, (4) the chart's primary system — each only if the product offers it.
 */
export function resolveSizeSystem(input: { stored?: string | null; country?: string | null; offered: readonly SizeSystem[]; primary: SizeSystem }): SizeSystem {
  const { offered } = input;
  const ok = (s: string | null | undefined): s is SizeSystem => !!s && (offered as readonly string[]).includes(s);
  if (ok(input.stored)) return input.stored;
  const hinted = countrySizeSystem(input.country);
  if (ok(hinted)) return hinted;
  if (ok("INT")) return "INT";
  return ok(input.primary) ? input.primary : (offered[0] ?? input.primary);
}

// ───────────── Order snapshot ─────────────

/** Immutable copy of the purchased size stored on the order line (OrderItem.sizeSnapshot). */
export interface SizeSnapshot {
  v: 1;
  chartId: string;
  chartName: string;
  category: SizeCategory;
  audience: SizeAudience;
  chartStatus: "DRAFT" | "APPROVED" | "ARCHIVED";
  primarySystem: SizeSystem;
  systems: SizeSystem[];
  rowId: string;
  labels: Partial<Record<SizeSystem, string>>;
  measurementsMm: Partial<Record<MeasurementKey, [number, number]>>;
  selectedSystem: SizeSystem;
  selectedLabel: string;
}

export function isSizeSnapshot(v: unknown): v is SizeSnapshot {
  const s = v as SizeSnapshot | null;
  return !!s && typeof s === "object" && s.v === 1 && typeof s.selectedLabel === "string" && typeof s.labels === "object";
}

/** "UK 10" and its equivalents "US 6 · INT M" for carts, orders and e-mails. */
export function describeSize(s: Pick<SizeSnapshot, "labels" | "systems" | "selectedSystem" | "selectedLabel" | "primarySystem" | "chartStatus">): { selected: string; equivalents: string } {
  // Equivalents come only from an approved chart; a draft chart's conversions were never shown to the shopper.
  const systems = s.chartStatus === "APPROVED" ? s.systems : [s.primarySystem];
  return {
    selected: `${s.selectedSystem} ${s.selectedLabel}`,
    equivalents: equivalents(s, systems, s.selectedSystem)
      .map((e) => `${e.system} ${e.label}`)
      .join(" · "),
  };
}
