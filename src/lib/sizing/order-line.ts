import { describeSize, isSizeSnapshot } from "./chart";
import { describeLegacyVariantLabel } from "./legacy";

/**
 * Text for an order line's variant and size, from the snapshot taken at checkout — never from the live chart.
 * e.g. "Black · Size UK L (equivalent US M · INT L)". Legacy lines without a snapshot keep their stored label.
 */
export function orderLineDetail(item: { variantLabel: string; sizeSnapshot?: unknown }): string | null {
  const s = item.sizeSnapshot;
  if (isSizeSnapshot(s)) {
    const d = describeSize(s);
    const size = d.equivalents ? `Size ${d.selected} (equivalent ${d.equivalents})` : `Size ${d.selected}`;
    const primary = s.labels[s.primarySystem];
    const label = item.variantLabel.trim();
    const redundant = label === "Standard" || label === primary || label.toLowerCase() === `${s.primarySystem} ${primary}`.toLowerCase();
    return redundant ? size : `${label} · ${size}`;
  }
  return item.variantLabel === "Standard" ? null : describeLegacyVariantLabel(item.variantLabel);
}
