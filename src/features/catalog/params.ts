import { SORTS, type SortKey } from "@/config/catalog";
import { firstParam } from "@/lib/utils";

export type SearchParams = Record<string, string | string[] | undefined>;

export interface CatalogParams {
  q: string;
  sort: SortKey;
  page: number;
  min: number | undefined;
  max: number | undefined;
  inStock: boolean;
  division: string | undefined;
  brand: string | undefined;
}

const toPositiveInt = (v: string | undefined) => {
  if (!v) return undefined;
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 && n <= 100_000_000 ? n : undefined;
};

/** Parses untrusted URL params into a safe, bounded catalogue query. Prices in the URL are whole rupees. */
export function parseCatalogParams(sp: SearchParams): CatalogParams {
  const sort = firstParam(sp.sort);
  const division = firstParam(sp.division);
  const brand = firstParam(sp.brand);
  return {
    q: (firstParam(sp.q) ?? "").trim().slice(0, 80),
    sort: sort && sort in SORTS ? (sort as SortKey) : "featured",
    page: Math.min(toPositiveInt(firstParam(sp.page)) ?? 1, 1000) || 1,
    min: toPositiveInt(firstParam(sp.min)),
    max: toPositiveInt(firstParam(sp.max)),
    inStock: firstParam(sp.stock) === "1",
    division: division && /^[a-z0-9-]{1,80}$/.test(division) ? division : undefined,
    brand: brand && /^[a-z0-9-]{1,80}$/.test(brand) ? brand : undefined,
  };
}

export function catalogHref(base: string, p: Partial<CatalogParams>): string {
  const qs = new URLSearchParams();
  if (p.q) qs.set("q", p.q);
  if (p.sort && p.sort !== "featured") qs.set("sort", p.sort);
  if (p.min !== undefined) qs.set("min", String(p.min));
  if (p.max !== undefined) qs.set("max", String(p.max));
  if (p.inStock) qs.set("stock", "1");
  if (p.division) qs.set("division", p.division);
  if (p.brand) qs.set("brand", p.brand);
  if (p.page && p.page > 1) qs.set("page", String(p.page));
  const s = qs.toString();
  return s ? `${base}?${s}` : base;
}
