import "server-only";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { CustomsData } from "@/lib/validation/customs";
import { audit } from "@/services/audit";
import { checkHsSubheading, checkUkCommodity, searchUkTariff, UK_TARIFF_SOURCE, type Fetcher } from "@/services/customs/uk-trade-tariff";

/**
 * Customs classification lifecycle (docs/architecture/SIZING_AND_CUSTOMS.md §6):
 * UNCLASSIFIED → (save with data) PENDING_REVIEW → (approve, ADMIN) VERIFIED; any change to a VERIFIED record returns it
 * to PENDING_REVIEW. NOT_APPLICABLE is an explicit, audited reviewer decision.
 */

const CONTENT_FIELDS = ["hsCode", "classificationTitle", "customsDescription", "productType", "originCountry", "manufactureCountry", "materialComposition", "source"] as const;

function hasContent(d: Pick<CustomsData, (typeof CONTENT_FIELDS)[number]>): boolean {
  return CONTENT_FIELDS.some((k) => d[k] !== null);
}

export async function saveCustoms(productId: string, data: CustomsData, actorId: string): Promise<{ status: string }> {
  return db.$transaction(async (tx) => {
    if (!(await tx.product.count({ where: { id: productId } }))) throw new AppError("NOT_FOUND", "Product not found.");
    const current = await tx.productCustomsClassification.findUnique({ where: { productId }, include: { tariffCodes: true } });
    const classificationChanged = !current || CONTENT_FIELDS.some((k) => current[k] !== data[k]);

    let status = current?.status ?? "UNCLASSIFIED";
    if (classificationChanged) status = hasContent(data) ? "PENDING_REVIEW" : "UNCLASSIFIED";
    // An unchanged reviewer decision (verified / not applicable) keeps who made it and when.
    const keepVerification = !classificationChanged && (status === "VERIFIED" || status === "NOT_APPLICABLE");

    const fields = {
      hsCode: data.hsCode,
      classificationTitle: data.classificationTitle,
      customsDescription: data.customsDescription,
      productType: data.productType,
      originCountry: data.originCountry,
      manufactureCountry: data.manufactureCountry,
      materialComposition: data.materialComposition,
      notes: data.notes,
      source: data.source,
      status,
      updatedById: actorId,
      ...(keepVerification ? {} : { verifiedAt: null, verifiedById: null }),
    };
    // Not upsert: Postgres checks CHECK constraints on the proposed INSERT row before ON CONFLICT, so a kept
    // verification (verifiedAt only on the existing row) would be rejected.
    if (current) await tx.productCustomsClassification.update({ where: { productId }, data: fields });
    else await tx.productCustomsClassification.create({ data: { productId, ...fields } });

    // Tariff codes: one per country; an unchanged verified line stays verified, anything new or edited needs review.
    const before = new Map((current?.tariffCodes ?? []).map((t) => [t.countryCode, t]));
    const wanted = new Set(data.tariffCodes.map((t) => t.countryCode));
    await tx.countryTariffCode.deleteMany({ where: { productId, countryCode: { notIn: [...wanted] } } });
    for (const t of data.tariffCodes) {
      const old = before.get(t.countryCode);
      const same = old && old.code === t.code && old.description === t.description && old.source === t.source;
      if (same) continue;
      const row = { code: t.code, description: t.description, source: t.source, status: "PENDING_REVIEW" as const, verifiedAt: null, verifiedById: null };
      await tx.countryTariffCode.upsert({ where: { productId_countryCode: { productId, countryCode: t.countryCode } }, create: { productId, countryCode: t.countryCode, ...row }, update: row });
    }
    const tariffChanged = data.tariffCodes.some((t) => {
      const o = before.get(t.countryCode);
      return !o || o.code !== t.code || o.description !== t.description || o.source !== t.source;
    }) || [...before.keys()].some((c) => !wanted.has(c));
    // A changed national line means the record as a whole needs another review.
    if (tariffChanged && status === "VERIFIED") {
      status = "PENDING_REVIEW";
      await tx.productCustomsClassification.update({ where: { productId }, data: { status, verifiedAt: null, verifiedById: null } });
    }

    if (classificationChanged || tariffChanged || current?.notes !== data.notes) {
      await audit(actorId, "customs.update", "Product", productId, { hsCode: data.hsCode, status, tariffCountries: [...wanted] }, tx);
    }
    return { status };
  });
}

/** Reviewer approval. Requires the data a customs declaration needs and a recorded source. */
export async function approveCustoms(productId: string, actorId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const c = await tx.productCustomsClassification.findUnique({ where: { productId } });
    if (!c) throw new AppError("NOT_FOUND", "Save the classification first.");
    const missing = [!c.hsCode && "HS code", !c.customsDescription && "customs description", !c.originCountry && "country of origin", !c.source && "classification source"].filter(Boolean);
    if (missing.length) throw new AppError("VALIDATION", `Before approval add: ${missing.join(", ")}.`);
    const now = new Date();
    await tx.productCustomsClassification.update({ where: { productId }, data: { status: "VERIFIED", verifiedAt: now, verifiedById: actorId } });
    await tx.countryTariffCode.updateMany({ where: { productId }, data: { status: "VERIFIED", verifiedAt: now, verifiedById: actorId } });
    await audit(actorId, "customs.approve", "Product", productId, { hsCode: c.hsCode }, tx);
  });
}

/** E.g. services or goods never shipped abroad. Recorded as a reviewer decision. */
export async function markCustomsNotApplicable(productId: string, actorId: string): Promise<void> {
  if (!(await db.product.count({ where: { id: productId } }))) throw new AppError("NOT_FOUND", "Product not found.");
  const data = { status: "NOT_APPLICABLE" as const, verifiedAt: new Date(), verifiedById: actorId, updatedById: actorId };
  await db.productCustomsClassification.upsert({ where: { productId }, create: { productId, ...data }, update: data });
  await audit(actorId, "customs.not_applicable", "Product", productId);
}

// ───────────── Classification assistance (suggestions only) ─────────────

export interface ClassificationSuggestion {
  hsCode: string;
  title: string;
  /** Where the suggestion comes from; always shown to the reviewer. */
  origin: "catalogue" | "uk_tariff";
  detail: string;
  ukCode?: string;
}

/**
 * Candidates for a product description: (1) classifications already VERIFIED in this catalogue for similar products,
 * (2) the official UK Trade Tariff search. Never assigned automatically; the reviewer decides.
 */
export async function findClassificationCandidates(query: string, excludeProductId: string | null, fetcher?: Fetcher): Promise<{ suggestions: ClassificationSuggestion[]; officialReachable: boolean }> {
  const words = [...new Set(query.toLowerCase().match(/[a-z]{3,}/g) ?? [])].slice(0, 6);
  const contains = (w: string) => ({ contains: w, mode: "insensitive" as const });
  const internal = words.length
    ? await db.productCustomsClassification.findMany({
        where: {
          status: "VERIFIED",
          hsCode: { not: null },
          productId: excludeProductId ? { not: excludeProductId } : undefined,
          OR: words.flatMap((w) => [{ customsDescription: contains(w) }, { materialComposition: contains(w) }, { productType: contains(w) }, { product: { name: contains(w) } }]),
        },
        select: { hsCode: true, classificationTitle: true, customsDescription: true, product: { select: { name: true } } },
        take: 5,
      })
    : [];
  const official = await searchUkTariff(query, fetcher);
  const suggestions: ClassificationSuggestion[] = [
    ...internal.map((c) => ({ hsCode: c.hsCode!, title: c.classificationTitle ?? c.customsDescription ?? "", origin: "catalogue" as const, detail: `Verified for “${c.product.name}” in this catalogue` })),
    ...(official.ok
      ? official.value.map((o) => ({ hsCode: o.hsCode, ukCode: o.ukCode, title: [...o.path.slice(-2), o.description].filter(Boolean).join(" › "), origin: "uk_tariff" as const, detail: `${UK_TARIFF_SOURCE}, UK commodity ${o.ukCode}` }))
      : []),
  ];
  return { suggestions, officialReachable: official.ok };
}

export interface OfficialCheck {
  hs: { status: "valid" | "not_found" | "unreachable"; headingDescription?: string; subheadingDescription?: string | null };
  gb?: { status: "valid" | "not_found" | "unreachable"; description?: string };
  source: string;
  checkedAt: string;
}

export async function checkAgainstOfficialTariff(hsCode: string, gbCode: string | null, fetcher?: Fetcher): Promise<OfficialCheck> {
  const [hs, gb] = await Promise.all([checkHsSubheading(hsCode, fetcher), gbCode ? checkUkCommodity(gbCode, fetcher) : Promise.resolve(null)]);
  return {
    hs: hs.ok ? { status: "valid", ...hs.value } : { status: hs.reason },
    ...(gb ? { gb: gb.ok ? { status: "valid" as const, description: gb.value.description } : { status: gb.reason } } : {}),
    source: UK_TARIFF_SOURCE,
    checkedAt: new Date().toISOString(),
  };
}
