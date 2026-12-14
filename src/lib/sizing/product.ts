/**
 * Rules for a product's variants: sizes must come from the product's own chart, the row (not a label) identifies the
 * size, and every purchasable combination is unique. Pure — used by the product service inside its transaction.
 */
import type { SizeSystem } from "./catalog";

export interface VariantSizingInput {
  sku: string;
  sizeChartRowId: string | null;
  options: Record<string, string>;
  isActive: boolean;
}

export interface ProductSizingInput {
  chart: { id: string; systems: readonly SizeSystem[]; rowIds: ReadonlySet<string>; status: string } | null;
  sizeSystems: readonly SizeSystem[];
  variants: VariantSizingInput[];
}

/** Option key reserved for the size: on sized products the chart row is the size. */
export const RESERVED_SIZE_KEY = "size";

export function validateProductSizing(p: ProductSizingInput): string[] {
  const errors: string[] = [];
  const { chart } = p;
  if (!chart) {
    if (p.sizeSystems.length) errors.push("Choose a size chart before choosing size systems.");
    const sized = p.variants.find((v) => v.sizeChartRowId);
    if (sized) errors.push(`Variant ${sized.sku} has a size, but the product has no size chart.`);
  } else {
    if (chart.status === "ARCHIVED") errors.push("The selected size chart is archived — choose an active chart.");
    for (const s of p.sizeSystems) if (!chart.systems.includes(s)) errors.push(`The size chart has no ${s} sizes.`);
    for (const v of p.variants) {
      if (!v.sizeChartRowId) errors.push(`Choose a size for variant ${v.sku}.`);
      else if (!chart.rowIds.has(v.sizeChartRowId)) errors.push(`The size of variant ${v.sku} is not in the selected size chart.`);
      if (Object.keys(v.options).some((k) => k.trim().toLowerCase() === RESERVED_SIZE_KEY)) {
        errors.push(`Variant ${v.sku}: remove the “size” attribute — the size comes from the size chart.`);
      }
    }
  }

  // Same attribute names on every variant, so shoppers can always pick a complete combination.
  if (p.variants.length > 1) {
    const keyset = (v: VariantSizingInput) => Object.keys(v.options).map((k) => k.trim().toLowerCase()).sort().join("|");
    const first = keyset(p.variants[0]!);
    const odd = p.variants.find((v) => keyset(v) !== first);
    if (odd) errors.push(`Variant ${odd.sku} has different attributes from variant ${p.variants[0]!.sku} — every variant needs the same attribute names (e.g. colour).`);

    const combos = new Map<string, string>();
    for (const v of p.variants.filter((x) => x.isActive)) {
      const key = JSON.stringify([v.sizeChartRowId ?? "", Object.entries(v.options).map(([k, val]) => [k.trim().toLowerCase(), val.trim().toLowerCase()]).sort()]);
      const other = combos.get(key);
      if (other) errors.push(`Variants ${other} and ${v.sku} are the same size and attributes — make each combination unique.`);
      else combos.set(key, v.sku);
    }
  }
  return [...new Set(errors)];
}

/** Systems offered on a product, in the chart's order (empty selection = all of the chart's systems). */
export function offeredSystems(chartSystems: readonly SizeSystem[], productSystems: readonly SizeSystem[]): SizeSystem[] {
  return productSystems.length ? chartSystems.filter((s) => productSystems.includes(s)) : [...chartSystems];
}
