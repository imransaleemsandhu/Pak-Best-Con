import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db, type Tx } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { MeasurementKey, SizeSystem } from "@/lib/sizing/catalog";
import { validateChart, type ChartRowData } from "@/lib/sizing/chart";
import type { SizeChartData } from "@/lib/validation/sizing";
import { audit } from "@/services/audit";

const rowInclude = {
  orderBy: { sortOrder: "asc" },
  include: { labels: true, measurements: true, _count: { select: { variants: true } } },
} satisfies Prisma.SizeChart$rowsArgs;

type RowRecord = Prisma.SizeChartRowGetPayload<{ include: typeof rowInclude.include }>;

export function rowToData(r: Pick<RowRecord, "id" | "labels" | "measurements">): ChartRowData & { id: string } {
  return {
    id: r.id,
    labels: Object.fromEntries(r.labels.map((l) => [l.system, l.label])) as Partial<Record<SizeSystem, string>>,
    measurements: Object.fromEntries(r.measurements.map((m) => [m.key, { minMm: m.minMm, maxMm: m.maxMm }])) as ChartRowData["measurements"],
  };
}

export async function listSizeCharts() {
  return db.sizeChart.findMany({
    orderBy: [{ status: "asc" }, { category: "asc" }, { name: "asc" }],
    include: { _count: { select: { rows: true, products: true } }, approvedBy: { select: { name: true } } },
  });
}

export async function getSizeChart(id: string) {
  const chart = await db.sizeChart.findUnique({
    where: { id },
    include: { rows: rowInclude, approvedBy: { select: { name: true } }, products: { select: { id: true, name: true, status: true }, orderBy: { name: "asc" }, take: 50 } },
  });
  if (!chart) return null;
  return { ...chart, rows: chart.rows.map((r) => ({ ...rowToData(r), variantCount: r._count.variants })) };
}

/** Charts offered in the product editor (not archived), with their rows for the variant size pickers. */
export async function getSizeChartOptions() {
  const charts = await db.sizeChart.findMany({
    where: { status: { not: "ARCHIVED" } },
    orderBy: [{ category: "asc" }, { name: "asc" }],
    include: { rows: { orderBy: { sortOrder: "asc" }, include: { labels: true } } },
  });
  return charts.map((c) => ({
    id: c.id,
    name: c.name,
    category: c.category,
    audience: c.audience,
    status: c.status,
    systems: c.systems,
    primarySystem: c.primarySystem,
    rows: c.rows.map((r) => ({ id: r.id, labels: Object.fromEntries(r.labels.map((l) => [l.system, l.label])) as Partial<Record<SizeSystem, string>> })),
  }));
}
export type SizeChartOption = Awaited<ReturnType<typeof getSizeChartOptions>>[number];

/** Stable representation of everything shoppers see, to detect real changes to an approved chart. */
function contentKey(c: { name: string; category: string; audience: string; garmentType: string | null; systems: string[]; primarySystem: string; measurementKeys: string[]; source: string | null; rows: ChartRowData[] }): string {
  const sortObj = (o: object) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== "").sort(([a], [b]) => a.localeCompare(b)));
  return JSON.stringify([c.name, c.category, c.audience, c.garmentType, c.systems, c.primarySystem, c.measurementKeys, c.source, c.rows.map((r) => [sortObj(r.labels), sortObj(r.measurements)])]);
}

async function writeRows(tx: Tx, chartId: string, rows: SizeChartData["rows"], existing: { id: string; variantCount: number; labels: Partial<Record<SizeSystem, string>> }[], primary: SizeSystem) {
  const keep = new Set(rows.map((r) => r.id).filter(Boolean));
  for (const r of existing) {
    if (keep.has(r.id)) continue;
    if (r.variantCount > 0) {
      throw new AppError("CONFLICT", `Size ${r.labels[primary] ?? ""} is used by ${r.variantCount} product variant(s). Change those variants to another size (or remove them) before deleting it.`);
    }
    await tx.sizeChartRow.delete({ where: { id: r.id } });
  }
  const own = new Set(existing.map((r) => r.id));
  for (const [i, r] of rows.entries()) {
    if (r.id && !own.has(r.id)) throw new AppError("VALIDATION", "A size does not belong to this chart. Reload the page and try again.");
    const row = r.id ? await tx.sizeChartRow.update({ where: { id: r.id }, data: { sortOrder: i } }) : await tx.sizeChartRow.create({ data: { chartId, sortOrder: i } });
    await tx.sizeChartLabel.deleteMany({ where: { rowId: row.id } });
    await tx.sizeChartMeasurement.deleteMany({ where: { rowId: row.id } });
    const labels = (Object.entries(r.labels) as [SizeSystem, string | undefined][]).filter(([, v]) => v?.trim());
    if (labels.length) await tx.sizeChartLabel.createMany({ data: labels.map(([system, label]) => ({ rowId: row.id, system, label: label!.trim() })) });
    const ms = (Object.entries(r.measurements) as [MeasurementKey, { minMm: number; maxMm: number } | undefined][]).filter(([, m]) => m);
    if (ms.length) await tx.sizeChartMeasurement.createMany({ data: ms.map(([key, m]) => ({ rowId: row.id, key, ...m! })) });
  }
}

const chartFields = (d: SizeChartData) => ({
  name: d.name,
  category: d.category,
  audience: d.audience,
  garmentType: d.garmentType,
  systems: d.systems,
  primarySystem: d.primarySystem,
  measurementKeys: d.measurementKeys,
  source: d.source,
  notes: d.notes,
  isSampleData: d.isSampleData,
});

export async function createSizeChart(data: SizeChartData, actorId: string): Promise<string> {
  return db.$transaction(async (tx) => {
    const chart = await tx.sizeChart.create({ data: { ...chartFields(data), status: "DRAFT" } });
    await writeRows(tx, chart.id, data.rows, [], data.primarySystem);
    await audit(actorId, "sizechart.create", "SizeChart", chart.id, { name: data.name }, tx);
    return chart.id;
  });
}

/**
 * Save a chart. A change to anything shoppers see returns an APPROVED chart to DRAFT (re-approval needed); its
 * products then show primary-system sizes only. Products using the chart must keep a compatible category/systems.
 */
export async function updateSizeChart(id: string, data: SizeChartData, actorId: string): Promise<{ status: string }> {
  return db.$transaction(async (tx) => {
    const current = await tx.sizeChart.findUnique({ where: { id }, include: { rows: rowInclude, products: { select: { name: true, sizeSystems: true } } } });
    if (!current) throw new AppError("NOT_FOUND", "Size chart not found.");
    if (current.status === "ARCHIVED") throw new AppError("CONFLICT", "Restore the chart before editing it.");
    const existing = current.rows.map((r) => ({ ...rowToData(r), variantCount: r._count.variants }));
    if (current.products.length && (data.category !== current.category || data.audience !== current.audience)) {
      throw new AppError("CONFLICT", `This chart is used by ${current.products.length} product(s); its category and audience cannot change. Create a new chart instead.`);
    }
    for (const p of current.products) {
      const missing = p.sizeSystems.find((s) => !data.systems.includes(s));
      if (missing) throw new AppError("CONFLICT", `“${p.name}” offers ${missing} sizes from this chart — remove ${missing} from that product first.`);
    }
    const changed = contentKey({ ...current, rows: existing }) !== contentKey({ ...data, rows: data.rows });
    const status = current.status === "APPROVED" && changed ? "DRAFT" : current.status;
    await tx.sizeChart.update({ where: { id }, data: { ...chartFields(data), status, ...(status === "DRAFT" ? { approvedAt: null, approvedById: null } : {}) } });
    await writeRows(tx, id, data.rows, existing, data.primarySystem);
    await audit(actorId, "sizechart.update", "SizeChart", id, { name: data.name, changed, status }, tx);
    return { status };
  });
}

export async function approveSizeChart(id: string, actorId: string): Promise<void> {
  const chart = await getSizeChart(id);
  if (!chart) throw new AppError("NOT_FOUND", "Size chart not found.");
  if (chart.status === "ARCHIVED") throw new AppError("CONFLICT", "Restore the chart before approving it.");
  const { errors } = validateChart({ ...chart, measurementKeys: chart.measurementKeys as MeasurementKey[] }, { forApproval: true });
  if (errors.length) throw new AppError("VALIDATION", errors[0]!.message);
  await db.sizeChart.update({ where: { id }, data: { status: "APPROVED", approvedAt: new Date(), approvedById: actorId } });
  await audit(actorId, "sizechart.approve", "SizeChart", id, { name: chart.name });
}

export async function setSizeChartArchived(id: string, archived: boolean, actorId: string): Promise<void> {
  const chart = await db.sizeChart.findUnique({ where: { id }, select: { _count: { select: { products: true } } } });
  if (!chart) throw new AppError("NOT_FOUND", "Size chart not found.");
  if (archived && chart._count.products > 0) throw new AppError("CONFLICT", "This chart is used by products. Move them to another chart first.");
  await db.sizeChart.update({ where: { id }, data: archived ? { status: "ARCHIVED", approvedAt: null, approvedById: null } : { status: "DRAFT" } });
  await audit(actorId, archived ? "sizechart.archive" : "sizechart.restore", "SizeChart", id);
}

/** Delete only a chart no product or variant uses (order history keeps its own snapshot). */
export async function deleteSizeChart(id: string, actorId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const chart = await tx.sizeChart.findUnique({ where: { id }, select: { name: true, _count: { select: { products: true } } } });
    if (!chart) throw new AppError("NOT_FOUND", "Size chart not found.");
    const usedRows = await tx.productVariant.count({ where: { sizeChartRow: { chartId: id } } });
    if (chart._count.products > 0 || usedRows > 0) throw new AppError("CONFLICT", "This chart is in use. Archive it instead, or move its products to another chart.");
    await tx.sizeChart.delete({ where: { id } });
    await audit(actorId, "sizechart.delete", "SizeChart", id, { name: chart.name }, tx);
  });
}
