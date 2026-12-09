import data from "./studio-images.json";

/**
 * Approved generated studio photographs (see docs/GENERATED_IMAGE_CATALOG.md). Each becomes the first image of the
 * listed products; the images derived from the owner's own photos stay in the gallery after it.
 * Used by the seed (fresh databases) and scripts/assets/attach-studio-images.ts (existing databases).
 */
export interface StudioImage {
  /** Generation job id (scripts/assets/image-jobs.ts). */
  job: string;
  /** Approved raw candidate under storage/generated/ (developer machine only). */
  candidate: string;
  /** Public path of the optimised WebP. */
  path: string;
  alt: string;
  products: string[];
}

export const studioImages: StudioImage[] = data;

export function studioImagesFor(slug: string): { path: string; alt: string }[] {
  return studioImages.filter((s) => s.products.includes(slug)).map(({ path, alt }) => ({ path, alt }));
}
