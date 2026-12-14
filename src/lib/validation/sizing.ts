import { z } from "zod";
import { MEASUREMENT_KEYS, SIZE_AUDIENCES, SIZE_CATEGORIES, SIZE_SYSTEMS, type MeasurementKey, type SizeSystem } from "@/lib/sizing/catalog";
import { validateChart, type ChartData, type ChartRowData } from "@/lib/sizing/chart";
import { MEASUREMENT_UNITS, parseRangeToMm } from "@/lib/sizing/units";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer`)
    .nullish()
    .transform((v) => (v ? v : null));

export const sizeSystemSchema = z.enum(SIZE_SYSTEMS);

/** Staff input: labels per system and measurements as text ("96" or "96-101") in the chosen unit. */
export const sizeChartInputSchema = z
  .object({
    name: z.string().trim().min(3, "Give the chart a name").max(120),
    category: z.enum(SIZE_CATEGORIES),
    audience: z.enum(SIZE_AUDIENCES),
    garmentType: optionalText(80),
    systems: z.array(sizeSystemSchema).min(1, "Choose at least one size system").max(SIZE_SYSTEMS.length),
    primarySystem: sizeSystemSchema,
    measurementKeys: z.array(z.enum(MEASUREMENT_KEYS)).max(MEASUREMENT_KEYS.length).default([]),
    source: optionalText(400),
    notes: optionalText(1000),
    isSampleData: z.boolean().default(false),
    unit: z.enum(MEASUREMENT_UNITS).default("cm"),
    rows: z
      .array(
        z.object({
          id: z.string().max(60).optional(),
          labels: z.partialRecord(sizeSystemSchema, z.string().trim().max(40)).default({}),
          measurements: z.partialRecord(z.enum(MEASUREMENT_KEYS), z.string().trim().max(30)).default({}),
        }),
      )
      .max(100),
  })
  .transform((input, ctx): ChartData & { garmentType: string | null; notes: string | null; isSampleData: boolean; rows: ChartRowData[] } => {
    const rows = input.rows.map((r, i) => {
      const labels: Partial<Record<SizeSystem, string>> = {};
      for (const [s, v] of Object.entries(r.labels) as [SizeSystem, string][]) if (v) labels[s] = v;
      const measurements: ChartRowData["measurements"] = {};
      for (const [k, v] of Object.entries(r.measurements) as [MeasurementKey, string][]) {
        if (!v) continue;
        const parsed = parseRangeToMm(v, input.unit);
        if (!parsed) ctx.addIssue({ code: "custom", path: ["rows", i, "measurements", k], message: `Size ${i + 1}: “${v}” is not a measurement — use a number or a range like 96-101.` });
        else measurements[k] = parsed;
      }
      return { id: r.id, labels, measurements };
    });
    const chart = { ...input, rows };
    for (const e of validateChart(chart).errors) ctx.addIssue({ code: "custom", path: e.path.split("."), message: e.message });
    return chart;
  });

export type SizeChartInput = z.input<typeof sizeChartInputSchema>;
export type SizeChartData = z.output<typeof sizeChartInputSchema>;
