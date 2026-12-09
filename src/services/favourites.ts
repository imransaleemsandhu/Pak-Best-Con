import "server-only";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";

export async function toggleFavourite(userId: string, productId: string): Promise<{ favourited: boolean }> {
  const key = { userId_productId: { userId, productId } };
  if (await db.favourite.findUnique({ where: key })) {
    await db.favourite.delete({ where: key });
    return { favourited: false };
  }
  if (!(await db.product.count({ where: { id: productId, status: "ACTIVE" } }))) throw new AppError("NOT_FOUND", "Product not found.");
  await db.favourite.create({ data: { userId, productId } });
  return { favourited: true };
}
