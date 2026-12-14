/**
 * Save researched HS classifications (scripts/ops/data/hs-research-*.ts) into the database DATABASE_URL points at.
 *
 *   npm run ops:import-hs            # dry run: validates every entry and shows what would be saved
 *   npm run ops:import-hs -- --apply # saves them
 *
 * - Goes through the same validation (customsInputSchema) and service (saveCustoms) as the admin form, so every record
 *   lands as PENDING_REVIEW with an audit entry; nothing is marked verified.
 * - Products that already have a customs record are skipped, so admin edits are never overwritten. Idempotent.
 * - The audit actor is the administrator account (the first ADMIN in ADMIN_ALLOWED_EMAILS, else the oldest ADMIN).
 */
import "dotenv/config";
import { customsInputSchema } from "@/lib/validation/customs";
import { db } from "@/lib/db";
import { saveCustoms } from "@/services/admin/customs";
import { HS_RESEARCH, RESEARCH_DATE, type HsResearch } from "./data/hs-research-2026-12-14";

const PENDING = "US (USITC HTS): pending, not checked against the official schedule. PK (FBR Pakistan Customs Tariff): pending, not checked.";
const ORIGIN = "Country of origin / manufacture: not recorded, no manufacturer documentation in the catalogue; confirm before shipping.";
const DISCLAIMER = "Research proposal, not legal customs advice: confirm with a licensed customs broker or a binding ruling before declaring.";

export function notesFor(r: HsResearch): string {
  const status = r.needsInformation
    ? `Research completed ${RESEARCH_DATE}. REQUIRES ADDITIONAL PRODUCT INFORMATION before approval.`
    : `Research completed ${RESEARCH_DATE}. Pending review.`;
  return [
    status,
    `Reasoning: ${r.reasoning}`,
    `Assumptions: ${r.assumptions}`,
    `Missing information: ${r.missing}`,
    `Alternatives: ${r.alternatives}`,
    `National codes: GB ${r.gb ? `${r.gb.code} (UK Trade Tariff, checked ${RESEARCH_DATE})` : "pending"}${r.gbNote ? `. ${r.gbNote}` : ""}. ${PENDING}`,
    ORIGIN,
    DISCLAIMER,
  ].join("\n");
}

export function sourceFor(r: HsResearch): string {
  return [`UK Trade Tariff (HS 2022 text), checked ${RESEARCH_DATE}: ${r.sourceUrl}`, r.extraSources].filter(Boolean).join("; ");
}

async function main() {
  const apply = process.argv.includes("--apply");
  const slugs = new Set(HS_RESEARCH.map((r) => r.slug));
  if (slugs.size !== HS_RESEARCH.length) throw new Error("Duplicate slug in the research data.");

  const allowed = (process.env.ADMIN_ALLOWED_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  const admin =
    (allowed.length ? await db.user.findFirst({ where: { role: "ADMIN", email: { in: allowed } }, select: { id: true } }) : null) ??
    (await db.user.findFirst({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" }, select: { id: true } }));
  if (!admin) throw new Error("No ADMIN account found for the audit trail.");

  const products = await db.product.findMany({ where: { slug: { in: [...slugs] } }, select: { id: true, slug: true, customs: { select: { status: true } } } });
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const missing = [...slugs].filter((s) => !bySlug.has(s));
  if (missing.length) console.log(`not in this database (skipped): ${missing.join(", ")}`);

  let saved = 0, skipped = 0;
  for (const r of HS_RESEARCH) {
    const product = bySlug.get(r.slug);
    if (!product) continue;
    const data = customsInputSchema.parse({
      hsCode: r.hsCode,
      classificationTitle: r.classificationTitle,
      customsDescription: r.customsDescription,
      productType: r.productType,
      originCountry: null,
      manufactureCountry: null,
      materialComposition: r.materialComposition,
      notes: notesFor(r),
      source: sourceFor(r),
      tariffCodes: r.gb ? [{ countryCode: "GB", code: r.gb.code, description: r.gb.description, source: `UK Trade Tariff, checked ${RESEARCH_DATE}: https://www.trade-tariff.service.gov.uk/commodities/${r.gb.code}` }] : [],
    });
    if (product.customs) {
      skipped++;
      console.log(`skip  ${r.slug} (already ${product.customs.status})`);
      continue;
    }
    if (apply) {
      const { status } = await saveCustoms(product.id, data, admin.id);
      console.log(`saved ${r.slug} ${data.hsCode} ${status}${data.tariffCodes[0] ? ` GB ${data.tariffCodes[0].code}` : ""}`);
    } else {
      console.log(`would save ${r.slug} ${data.hsCode}${data.tariffCodes[0] ? ` GB ${data.tariffCodes[0].code}` : ""} (notes ${data.notes?.length} chars)`);
    }
    saved++;
  }
  console.log(`${apply ? "saved" : "dry run"}: ${saved}, skipped (existing record): ${skipped}, not found: ${missing.length}`);
}

main()
  .catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
