/** Parse admin list search params safely (unknown values are ignored). */
export type SP = Record<string, string | string[] | undefined>;

export const one = (sp: SP, k: string): string | undefined => {
  const v = sp[k];
  const s = Array.isArray(v) ? v[0] : v;
  return s && s.length <= 200 ? s : undefined;
};

export const pageOf = (sp: SP): number => Math.max(1, Math.min(10_000, Number.parseInt(one(sp, "page") ?? "1", 10) || 1));

export function enumOf<T extends string>(sp: SP, k: string, values: readonly T[]): T | undefined {
  const v = one(sp, k);
  return v && (values as readonly string[]).includes(v) ? (v as T) : undefined;
}

export function dateOf(sp: SP, k: string, endOfDay = false): Date | undefined {
  const v = one(sp, k);
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const d = new Date(`${v}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}+05:00`); // Pakistan time
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export function hrefWith(base: string, sp: SP, patch: Record<string, string | number | null>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const s = Array.isArray(v) ? v[0] : v;
    if (s) p.set(k, s);
  }
  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === "" || (k === "page" && v === 1)) p.delete(k);
    else p.set(k, String(v));
  }
  const qs = p.toString();
  return qs ? `${base}?${qs}` : base;
}
