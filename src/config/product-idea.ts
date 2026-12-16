/**
 * "Submit your product idea / sample" (owner reference 2026-12-16): a company in any country sends an idea, a drawing
 * or a physical sample, and PakBestCon develops and manufactures the product to that requirement. The buyer's design
 * and information are kept confidential; an NDA is signed on request.
 */
export const IDEA_KINDS = [
  { value: "idea", label: "A product idea or concept" },
  { value: "drawing", label: "A drawing or technical design" },
  { value: "sample", label: "A sample to reproduce" },
  { value: "improvement", label: "An existing product to improve" },
] as const;

export type IdeaKind = (typeof IDEA_KINDS)[number]["value"];
export const IDEA_KIND_VALUES = IDEA_KINDS.map((k) => k.value) as [IdeaKind, ...IdeaKind[]];

export function ideaKindLabel(value: string): string {
  return IDEA_KINDS.find((k) => k.value === value)?.label ?? value;
}

/** Attachment limits. The total stays under Vercel's 4.5 MB request body limit. */
export const IDEA_FILES = {
  maxFiles: 3,
  maxTotalBytes: 4 * 1024 * 1024,
  accept: "image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf",
  label: "JPEG, PNG, WebP or PDF",
} as const;
