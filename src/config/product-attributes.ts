/**
 * Product-type attribute templates. Attributes are stored as ProductSpecification label/value rows (no extra columns);
 * a template only suggests labels in the admin — values are always entered by the owner, never filled in for them.
 */
export interface AttributeTemplate {
  title: string;
  /** Applies when the product's category or brand has one of these slugs. */
  categorySlugs: string[];
  brandSlugs: string[];
  labels: string[];
}

/** Momin Esa agricultural seeds, listed under the "Cosmetics" category (owner request 2026-12-16). */
export const SEED_ATTRIBUTES: AttributeTemplate = {
  title: "Seed details",
  categorySlugs: ["cosmetics"],
  brandSlugs: ["momin-esa"],
  labels: [
    "Seed variety",
    "Crop type",
    "Pack weight",
    "Packaging size",
    "Germination",
    "Growing season",
    "Planting instructions",
    "Storage instructions",
    "Suitable growing conditions",
  ],
};

export const ATTRIBUTE_TEMPLATES: AttributeTemplate[] = [SEED_ATTRIBUTES];

export function attributeTemplateFor(categorySlug: string | undefined, brandSlug: string | undefined): AttributeTemplate | null {
  return ATTRIBUTE_TEMPLATES.find((t) => (categorySlug && t.categorySlugs.includes(categorySlug)) || (brandSlug && t.brandSlugs.includes(brandSlug))) ?? null;
}
