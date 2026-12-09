import "server-only";
import { db, type Tx } from "@/lib/db";

/** Recompute Product.minPriceMinor / hasStock from active variants. Call after any variant or stock change. */
export async function refreshProductAggregates(productId: string, tx: Tx | typeof db = db): Promise<void> {
  const variants = await tx.productVariant.findMany({
    where: { productId, isActive: true },
    select: { priceMinor: true, stockQuantity: true, trackInventory: true },
  });
  const prices = variants.map((v) => v.priceMinor).filter((p): p is number => p !== null);
  const hasStock = variants.some((v) => v.priceMinor !== null && (!v.trackInventory || v.stockQuantity > 0));
  await tx.product.update({
    where: { id: productId },
    data: { minPriceMinor: prices.length ? Math.min(...prices) : null, hasStock },
  });
}
