import "server-only";

/**
 * Read-only client for the UK Trade Tariff public API (HM Revenue & Customs / Department for Business and Trade),
 * https://www.trade-tariff.service.gov.uk/api/v2. Used as an official source to check that a 6-digit HS subheading
 * exists (the UK tariff applies the HS at 6 digits) and to find candidate commodity codes for a description.
 * Nothing here decides a classification: results are shown to a reviewer as unverified suggestions.
 */

const BASE = "https://www.trade-tariff.service.gov.uk/api/v2";
export const UK_TARIFF_SOURCE = "UK Trade Tariff (trade-tariff.service.gov.uk)";
const TIMEOUT_MS = 8000;

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

export interface OfficialCandidate {
  hsCode: string;
  ukCode: string;
  description: string;
  path: string[];
}

export type LookupResult<T> = { ok: true; value: T } | { ok: false; reason: "unreachable" | "not_found" };

async function getJson(fetcher: Fetcher, path: string): Promise<{ status: number; body: unknown } | null> {
  try {
    const res = await fetcher(`${BASE}${path}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      // Nomenclature changes rarely; cache for a day where the runtime supports it.
      next: { revalidate: 86_400 },
    } as RequestInit);
    if (res.status === 404) return { status: 404, body: null };
    if (!res.ok) return null;
    return { status: res.status, body: await res.json() };
  } catch {
    return null;
  }
}

interface SearchSource {
  goods_nomenclature_item_id?: string;
  producline_suffix?: string;
  description?: string;
  ancestor_descriptions?: string[];
}

/** Parse a fuzzy search response into code lines (product-line suffix 80 = a real code, not a grouping line). */
export function parseSearch(body: unknown, limit = 8): OfficialCandidate[] {
  const attrs = (body as { data?: { attributes?: { goods_nomenclature_match?: { commodities?: { _source?: SearchSource }[] } } } })?.data?.attributes;
  const items = attrs?.goods_nomenclature_match?.commodities ?? [];
  const out: OfficialCandidate[] = [];
  const seen = new Set<string>();
  for (const it of items) {
    const s = it._source;
    const id = s?.goods_nomenclature_item_id;
    if (!s || !id || !/^\d{10}$/.test(id) || s.producline_suffix !== "80" || seen.has(id)) continue;
    seen.add(id);
    const path = (s.ancestor_descriptions ?? []).filter(Boolean);
    out.push({ hsCode: id.slice(0, 6), ukCode: id, description: s.description ?? "", path });
    if (out.length >= limit) break;
  }
  return out;
}

export async function searchUkTariff(query: string, fetcher: Fetcher = fetch): Promise<LookupResult<OfficialCandidate[]>> {
  const res = await getJson(fetcher, `/search?q=${encodeURIComponent(query)}`);
  if (!res) return { ok: false, reason: "unreachable" };
  return { ok: true, value: res.status === 404 ? [] : parseSearch(res.body) };
}

interface HeadingResponse {
  data?: { attributes?: { description?: string; declarable?: boolean } };
  included?: { type?: string; attributes?: { goods_nomenclature_item_id?: string; producline_suffix?: string; number_indents?: number; description?: string } }[];
}

/**
 * Parse a heading response: does the 6-digit subheading exist, and what is its official description?
 * A heading without subdivisions is itself declarable and its HS code ends in "00".
 */
export function parseHeading(body: unknown, hsCode: string): { exists: boolean; headingDescription: string; subheadingDescription: string | null } {
  const h = body as HeadingResponse;
  const headingDescription = h.data?.attributes?.description ?? "";
  const lines = (h.included ?? []).filter((x) => x.type === "commodity" && x.attributes?.goods_nomenclature_item_id?.startsWith(hsCode));
  if (lines.length === 0) {
    const undivided = Boolean(h.data?.attributes?.declarable) && hsCode.endsWith("00");
    return { exists: undivided, headingDescription, subheadingDescription: undivided ? headingDescription : null };
  }
  // The subheading's own line has the code hsCode + "0000". Without one, an "…00" code is the undivided heading
  // (nationally split, e.g. 0409 honey), and any other code has no single official text — say so rather than
  // borrowing the description of one national line.
  const own = lines.find((x) => x.attributes?.goods_nomenclature_item_id === `${hsCode}0000`);
  const subheadingDescription = own?.attributes?.description ?? (hsCode.endsWith("00") ? headingDescription : null);
  return { exists: true, headingDescription, subheadingDescription };
}

export async function checkHsSubheading(hsCode: string, fetcher: Fetcher = fetch): Promise<LookupResult<{ headingDescription: string; subheadingDescription: string | null }>> {
  const res = await getJson(fetcher, `/headings/${hsCode.slice(0, 4)}`);
  if (!res) return { ok: false, reason: "unreachable" };
  if (res.status === 404) return { ok: false, reason: "not_found" };
  const parsed = parseHeading(res.body, hsCode);
  return parsed.exists ? { ok: true, value: parsed } : { ok: false, reason: "not_found" };
}

/** A 10-digit UK import commodity code is valid when the API serves it as a declarable commodity. */
export async function checkUkCommodity(code: string, fetcher: Fetcher = fetch): Promise<LookupResult<{ description: string }>> {
  const res = await getJson(fetcher, `/commodities/${code}`);
  if (!res) return { ok: false, reason: "unreachable" };
  if (res.status === 404) return { ok: false, reason: "not_found" };
  const attrs = (res.body as { data?: { attributes?: { description?: string; declarable?: boolean } } })?.data?.attributes;
  if (attrs?.declarable === false) return { ok: false, reason: "not_found" };
  return { ok: true, value: { description: attrs?.description ?? "" } };
}
