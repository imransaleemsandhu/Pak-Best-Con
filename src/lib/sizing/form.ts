import type { MeasurementKey } from "./catalog";
import type { ChartRowData } from "./chart";
import { formatRange, parseRangeToMm, type MeasurementUnit } from "./units";

/**
 * Stored rows (millimetres) → editable text in a unit, for the size chart editor. Every cell of the chart's systems
 * and measurements is present ("" when blank), so an untouched form is not "dirty".
 */
export function rowsToInput(rows: (ChartRowData & { id: string })[], unit: MeasurementUnit, systems: readonly string[], keys: readonly MeasurementKey[]) {
  return rows.map((r) => ({
    id: r.id,
    labels: Object.fromEntries(systems.map((sys) => [sys, r.labels[sys as keyof typeof r.labels] ?? ""])),
    measurements: Object.fromEntries(keys.map((k) => { const m = r.measurements[k]; return [k, m ? formatRange(m.minMm, m.maxMm, unit) : ""]; })),
  }));
}

/** An empty row with every cell present. */
export function blankRow(systems: readonly string[], keys: readonly string[]) {
  return { labels: Object.fromEntries(systems.map((s) => [s, ""])), measurements: Object.fromEntries(keys.map((k) => [k, ""])) };
}

/** Re-express a typed measurement in another unit; text that is not a measurement is returned unchanged. */
export function convertMeasurementText(text: string, from: MeasurementUnit, to: MeasurementUnit): string {
  if (from === to || !text) return text;
  const mm = parseRangeToMm(text, from);
  return mm ? formatRange(mm.minMm, mm.maxMm, to) : text;
}

type EditableRow = { id?: string; labels?: Partial<Record<string, string>>; measurements?: Partial<Record<string, string>> };

/** Every measurement of every row converted from one unit to another. */
export function convertRows<R extends EditableRow>(rows: R[], from: MeasurementUnit, to: MeasurementUnit): R[] {
  return rows.map((r) => ({
    ...r,
    measurements: Object.fromEntries(Object.entries(r.measurements ?? {}).map(([k, v]) => [k, v ? convertMeasurementText(v, from, to) : v])),
  }));
}

/**
 * Rows to submit in the stored unit (`base`). Values shown in another unit and left untouched are sent as the
 * original text, so merely viewing a chart in inches never rounds its millimetres (and never un-approves it).
 * Edited values are converted exactly (centimetres with one decimal are millimetres).
 */
export function rowsForSubmit<R extends EditableRow>(rows: R[], shown: MeasurementUnit, base: { unit: MeasurementUnit; rows: EditableRow[] }): R[] {
  if (shown === base.unit) return rows;
  const original = new Map(base.rows.filter((r) => r.id).map((r) => [r.id!, r]));
  return rows.map((r) => {
    const before = r.id ? original.get(r.id) : undefined;
    return {
      ...r,
      measurements: Object.fromEntries(
        Object.entries(r.measurements ?? {}).map(([k, v]) => {
          const old = before?.measurements?.[k];
          if (old && v === convertMeasurementText(old, base.unit, shown)) return [k, old];
          return [k, v ? convertMeasurementText(v, shown, base.unit) : v];
        }),
      ),
    };
  });
}
