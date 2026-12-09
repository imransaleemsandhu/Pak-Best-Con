/**
 * Attach the approved studio images (prisma/studio-images.json) to products in the database DATABASE_URL points at.
 *
 *   npm run assets:attach-studio
 *
 * Idempotent and non-destructive: for each product its studio images come first (in manifest order) and every other
 * image keeps its relative order behind them. Re-running changes nothing; images added in the admin are kept.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { studioImages } from "../../prisma/studio-images";

async function main() {
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  try {
    // Media rows (one per studio file).
    const mediaIdByPath = new Map<string, string>();
    for (const img of studioImages) {
      const storageKey = `static${img.path}`;
      const media = await db.mediaAsset.upsert({
        where: { storageKey },
        create: { storageKey, driver: "STATIC", url: img.path, mimeType: "image/webp", bytes: 0, width: 1200, height: 1500, alt: img.alt },
        update: { alt: img.alt },
      });
      mediaIdByPath.set(img.path, media.id);
    }

    // Per product: studio images in manifest order.
    const byProduct = new Map<string, { mediaId: string; alt: string }[]>();
    for (const img of studioImages)
      for (const slug of img.products) byProduct.set(slug, [...(byProduct.get(slug) ?? []), { mediaId: mediaIdByPath.get(img.path)!, alt: img.alt }]);

    // Products no longer listed for a studio image lose it (manifest is the source of truth for studio images).
    for (const img of studioImages) {
      const removed = await db.productImage.deleteMany({ where: { mediaId: mediaIdByPath.get(img.path)!, product: { slug: { notIn: img.products } } } });
      if (removed.count) console.log(`- ${img.path}: detached from ${removed.count} product(s)`);
    }

    for (const [slug, studio] of byProduct) {
      const product = await db.product.findUnique({ where: { slug }, select: { id: true, images: { orderBy: { position: "asc" } } } });
      if (!product) {
        console.warn(`! ${slug}: product not found`);
        continue;
      }
      const studioIds = studio.map((s) => s.mediaId);
      if (studioIds.every((id, i) => product.images[i]?.mediaId === id)) {
        console.log(`= ${slug}: up to date`);
        continue;
      }
      const rest = product.images.filter((i) => !studioIds.includes(i.mediaId));
      await db.$transaction(async (tx) => {
        await tx.productImage.deleteMany({ where: { productId: product.id, mediaId: { in: studioIds } } });
        for (const [i, s] of studio.entries()) await tx.productImage.create({ data: { productId: product.id, mediaId: s.mediaId, alt: s.alt, position: i } });
        for (const [i, r] of rest.entries()) await tx.productImage.update({ where: { id: r.id }, data: { position: studio.length + i } });
      });
      console.log(`+ ${slug}: ${studio.length} studio image(s) first, ${rest.length} kept after`);
    }
  } finally {
    await db.$disconnect();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
