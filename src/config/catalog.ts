/** Catalogue sort options — shared by server queries and client controls. */
export const SORTS = {
  featured: "Featured",
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  name: "Name A–Z",
} as const;
export type SortKey = keyof typeof SORTS;
