/**
 * HS classification research for the 40 catalogue products (2026-12-14). Imported by scripts/ops/import-hs-research.ts.
 *
 * Every entry is a researched proposal, saved as PENDING_REVIEW: an administrator (or customs broker) approves it in the
 * admin. Nothing here is a binding ruling. Country of origin is deliberately left empty — the catalogue holds no
 * manufacturer documentation that establishes it. US (USITC HTS) and Pakistan (FBR PCT) codes are left pending: they
 * were not checked against the official schedules, so none are stored. UK codes were checked against the UK Trade
 * Tariff API on the research date.
 */

export const RESEARCH_DATE = "2026-12-14";

export type HsResearch = {
  slug: string;
  hsCode: string;
  classificationTitle: string;
  customsDescription: string;
  productType: string;
  materialComposition: string | null;
  needsInformation: boolean;
  reasoning: string;
  assumptions: string;
  missing: string;
  alternatives: string;
  sourceUrl: string;
  extraSources?: string;
  gb: { code: string; description: string } | null;
  gbNote?: string;
};

const UK = "https://www.trade-tariff.service.gov.uk";
const sub = (hs: string) => `${UK}/subheadings/${hs}0000-80`;
const com = (code: string) => `${UK}/commodities/${code}`;

// ── Shared texts ────────────────────────────────────────────────────────────────────────────────────────────────────
const T3808 =
  "3808 Insecticides, rodenticides, fungicides, herbicides, anti-sprouting products and plant-growth regulators, disinfectants and similar products, put up in forms or packings for retail sale or as preparations or articles — 3808.93 Herbicides, anti-sprouting products and plant-growth regulators";
const GB3808 = { code: "3808939090", description: "Plant-growth regulators — Other" };
const T9018 =
  "9018 Instruments and appliances used in medical, surgical, dental or veterinary sciences — 9018.90 Other instruments and appliances";
const GB9018 = { code: "9018908400", description: "Other instruments and appliances — Other" };
const T7323 =
  "7323 Table, kitchen or other household articles and parts thereof, of iron or steel — Other: 7323.93 Of stainless steel";
const GB7323 = { code: "7323930090", description: "Of stainless steel — Other" };
const T9506 =
  "9506 Articles and equipment for general physical exercise, gymnastics, athletics, other sports or outdoor games — Tennis, badminton or similar rackets, whether or not strung: 9506.59 Other";
const GB9506 = { code: "9506590000", description: "Tennis, badminton or similar rackets — Other" };
const T4203G =
  "4203 Articles of apparel and clothing accessories, of leather or of composition leather — Gloves, mittens and mitts: 4203.21 Specially designed for use in sports";
const GB4203G = { code: "4203210000", description: "Gloves, mittens and mitts — Specially designed for use in sports" };
const CBP_GLOVES = "CBP ruling NY N246251 (leather boxing gloves, 4203.21): https://rulings.cbp.gov/ruling/N246251";

const retailPgr = (compound: string, ch29: string, ch29Why: string): Pick<HsResearch, "reasoning" | "assumptions" | "missing" | "alternatives"> => ({
  reasoning: `${compound} is a plant-growth regulator. As a separate chemically defined compound it would normally fall in Chapter 29 (${ch29}, ${ch29Why}), but Chapter 38 Note 1(a) keeps plant-growth regulators "put up as described in heading 38.08" — in forms or packings for retail sale — in heading 3808. The catalogue sells it in 25 g and 100 g bottles, treated here as retail packings.`,
  assumptions: "The 25 g / 100 g bottles are retail packings (ready for sale to the user without repacking); the product is the compound named, at the stated grade.",
  missing: "Purity and CAS number from the supplier's technical data sheet; whether any shipment is bulk (non-retail) packing.",
  alternatives: `${ch29} if shipped in bulk, not put up for retail sale.`,
});

const formulationPgr = (what: string): Pick<HsResearch, "reasoning" | "assumptions" | "alternatives"> => ({
  reasoning: `${what} is a preparation (active ingredient diluted with other ingredients), not a separate chemically defined compound, so Chapter 29 does not apply. Heading 3808 covers plant-growth regulators "as preparations" whatever the packing; 3808.93 is the plant-growth regulator subheading.`,
  assumptions: "The product is used as a plant-growth regulator, as the catalogue describes it.",
  alternatives: "None likely while it is a plant-growth-regulator preparation.",
});

const surgical = (what: string): Pick<HsResearch, "hsCode" | "classificationTitle" | "reasoning" | "alternatives" | "sourceUrl" | "gb"> => ({
  hsCode: "901890",
  classificationTitle: T9018,
  reasoning: `${what} is a hand-held surgical instrument used in operating procedures. Heading 9018 covers instruments used in the surgical sciences; it is not one of the specific subheadings 9018.11–9018.50 (electro-diagnostic, UV/IR, syringes and needles, dental, ophthalmic), so 9018.90 "Other instruments and appliances" applies. The base metal does not change the heading.`,
  alternatives: "None likely.",
  sourceUrl: sub("901890"),
  gb: GB9018,
});

const racket = (slug: string, look: string): HsResearch => ({
  slug,
  hsCode: "950659",
  classificationTitle: T9506,
  customsDescription: `Padel racket (${look}), with protective cover`,
  productType: "Sports equipment — padel racket",
  materialComposition: null,
  needsInformation: false,
  reasoning:
    "Padel rackets are rackets similar to tennis rackets, used for a sport; 9506.51 is limited to lawn-tennis rackets, so 9506.59 (other rackets) applies. The protective cover is a case presented with the racket and classified with it (GIR 5(a)).",
  assumptions: "The cover is shipped with the racket and is of a kind normally sold with it.",
  missing: "Frame and core materials (not needed for the 6-digit code; may matter for some national statistical lines).",
  alternatives: "None likely.",
  sourceUrl: com("9506590000"),
  gb: GB9506,
});

export const HS_RESEARCH: HsResearch[] = [
  // ── Plant-growth regulators, chemically defined, retail packs ──────────────────────────────────────────────────────
  {
    slug: "6-benzylaminopurine",
    hsCode: "380893",
    classificationTitle: T3808,
    customsDescription: "Plant-growth regulator 6-benzylaminopurine (6-BAP, cytokinin) in 25 g / 100 g bottles",
    productType: "Plant-growth regulator — chemically defined compound, retail packs",
    materialComposition: "6-Benzylaminopurine (grade per supplier data sheet)",
    needsInformation: false,
    ...retailPgr("6-Benzylaminopurine", "2933.59", "compounds containing a pyrimidine ring; the UK tariff lists 6-benzyladenine under 2933 59 95 52"),
    sourceUrl: sub("380893"),
    gb: GB3808,
  },
  {
    slug: "abscisic-acid",
    hsCode: "380893",
    classificationTitle: T3808,
    customsDescription: "Plant-growth regulator abscisic acid (ABA) in 25 g / 100 g bottles",
    productType: "Plant-growth regulator — chemically defined compound, retail packs",
    materialComposition: "Abscisic acid (grade per supplier data sheet)",
    needsInformation: false,
    ...retailPgr("Abscisic acid", "2918.99", "carboxylic acids with more than one additional oxygen function"),
    sourceUrl: sub("380893"),
    gb: GB3808,
  },
  {
    slug: "da-6-98",
    hsCode: "380893",
    classificationTitle: T3808,
    customsDescription: "Plant-growth regulator DA-6 (diethyl aminoethyl hexanoate) 98% in 25 g / 100 g bottles",
    productType: "Plant-growth regulator — chemically defined compound, retail packs",
    materialComposition: "Diethyl aminoethyl hexanoate, 98% (as labelled)",
    needsInformation: false,
    ...retailPgr("DA-6 (2-diethylaminoethyl hexanoate)", "2922.19", "esters of amino-alcohols"),
    sourceUrl: sub("380893"),
    gb: GB3808,
  },
  {
    slug: "indole-3-acetic-acid",
    hsCode: "380893",
    classificationTitle: T3808,
    customsDescription: "Plant-growth regulator indole-3-acetic acid (IAA, auxin) in 25 g / 100 g bottles",
    productType: "Plant-growth regulator — chemically defined compound, retail packs",
    materialComposition: "Indole-3-acetic acid (grade per supplier data sheet)",
    needsInformation: false,
    ...retailPgr("Indole-3-acetic acid", "2933.99", "heterocyclic compounds with nitrogen hetero-atom(s) only, other"),
    sourceUrl: sub("380893"),
    gb: GB3808,
  },
  {
    slug: "natca",
    hsCode: "380893",
    classificationTitle: T3808,
    customsDescription: "Plant-growth regulator N-acetyl thiazolidine-4-carboxylic acid (NATCA) in 25 g / 100 g bottles",
    productType: "Plant-growth regulator — chemically defined compound, retail packs",
    materialComposition: "N-Acetyl thiazolidine-4-carboxylic acid (grade per supplier data sheet)",
    needsInformation: false,
    ...retailPgr("N-Acetyl thiazolidine-4-carboxylic acid (folcisteine)", "2934.10", "compounds containing an unfused thiazole ring, whether or not hydrogenated"),
    sourceUrl: sub("380893"),
    gb: GB3808,
  },
  {
    slug: "naphthalene-acetic-acid-98",
    hsCode: "380893",
    classificationTitle: T3808,
    customsDescription: "Plant-growth regulator naphthalene acetic acid (NAA) 98% in 25 g / 100 g bottles",
    productType: "Plant-growth regulator — chemically defined compound, retail packs",
    materialComposition: "1-Naphthaleneacetic acid, 98% (as labelled)",
    needsInformation: false,
    ...retailPgr("Naphthalene acetic acid", "2916.39", "cyclic monocarboxylic acids, other"),
    sourceUrl: sub("380893"),
    gb: GB3808,
  },
  {
    slug: "beta-naphthoxyacetic-acid",
    hsCode: "380893",
    classificationTitle: T3808,
    customsDescription: "Plant-growth regulator beta-naphthoxyacetic acid (BNOA) in 25 g / 100 g bottles",
    productType: "Plant-growth regulator — chemically defined compound, retail packs",
    materialComposition: "beta-Naphthoxyacetic acid (grade per supplier data sheet)",
    needsInformation: false,
    ...retailPgr("beta-Naphthoxyacetic acid", "2918.99", "carboxylic acids with an additional oxygen (ether) function, other"),
    sourceUrl: sub("380893"),
    gb: GB3808,
  },
  {
    slug: "sodium-nitrophenolate-98",
    hsCode: "380893",
    classificationTitle: T3808,
    customsDescription: "Plant-growth regulator sodium nitrophenolate 98% in 25 g / 100 g bottles",
    productType: "Plant-growth regulator — retail packs",
    materialComposition: "Sodium nitrophenolate, 98% (as labelled; exact components not documented)",
    needsInformation: false,
    reasoning:
      'Sodium nitrophenolate sold as a plant-growth regulator is usually "compound sodium nitrophenolate", a mixture of sodium 5-nitroguaiacolate and sodium o- and p-nitrophenolate. A mixture is not a chemically defined compound, so Chapter 29 is excluded and heading 3808 applies; even a single compound would stay in 3808 because it is put up in 25 g / 100 g retail packings (Chapter 38 Note 1(a)).',
    assumptions: "Plant-growth-regulator use as described; 25 g / 100 g bottles are retail packings.",
    missing: "Whether it is the three-component mixture or a single nitrophenolate (supplier data sheet).",
    alternatives: "2908.99 (nitrated phenol derivatives) only for a single compound shipped in bulk.",
    sourceUrl: sub("380893"),
    gb: GB3808,
  },
  {
    slug: "paclobutrazol",
    hsCode: "380893",
    classificationTitle: T3808,
    customsDescription: "Plant-growth regulator paclobutrazol",
    productType: "Plant-growth regulator",
    materialComposition: null,
    needsInformation: true,
    reasoning:
      "Paclobutrazol is a triazole plant-growth regulator. Formulated or put up for retail sale it falls in 3808.93; heading 3808 is the best-supported candidate for a product sold to growers.",
    assumptions: "Sold as a plant-growth regulator to growers, formulated or in retail packs.",
    missing: "Pack sizes and form are not in the catalogue (price on request): whether it is technical-grade material in bulk or a formulation (e.g. 15% WP / 25% SC), and its concentration.",
    alternatives: "2933.99 (heterocyclic compounds with nitrogen hetero-atoms, triazole ring) for technical-grade paclobutrazol in bulk.",
    sourceUrl: sub("380893"),
    gb: GB3808,
  },
  // ── Plant-growth regulators, preparations ─────────────────────────────────────────────────────────────────────────
  {
    slug: "gibberellic-acid-10",
    hsCode: "380893",
    classificationTitle: T3808,
    customsDescription: "Plant-growth regulator preparation, gibberellic acid (GA3) 10%, in 25 g / 100 g bottles",
    productType: "Plant-growth regulator — preparation",
    materialComposition: "Gibberellic acid (GA3) 10%; other ingredients not documented",
    needsInformation: false,
    ...formulationPgr("Gibberellic acid 10%"),
    missing: "The other 90% (carrier/formulants) from the supplier data sheet.",
    sourceUrl: sub("380893"),
    gb: GB3808,
    gbNote: "Not 3808 93 90 10 (granules with 38.8–41.2% gibberellin) or 3808 93 90 70 (powder ≥90% GA4+GA7).",
  },
  {
    slug: "gibberellic-acid-tablet-10",
    hsCode: "380893",
    classificationTitle: T3808,
    customsDescription: "Plant-growth regulator tablet, gibberellic acid 10% with boron and amino acids, 10 g",
    productType: "Plant-growth regulator — preparation (tablet)",
    materialComposition: "Gibberellic acid 10% with boron and amino acids; proportions not documented",
    needsInformation: true,
    ...formulationPgr("This tablet (gibberellic acid 10% with boron and amino acids)"),
    missing: "Proportions of boron and amino acids. If the nutrient components gave the product its essential character it could instead be a fertiliser (Chapter 31) — the supplier composition is needed to rule that out.",
    alternatives: "3105.90 (other fertilisers) if the boron/amino-acid content predominates.",
    sourceUrl: sub("380893"),
    gb: GB3808,
  },
  {
    slug: "triacontanol-5",
    hsCode: "380893",
    classificationTitle: T3808,
    customsDescription: "Plant-growth regulator preparation, triacontanol 5%, in 25 g / 100 g bottles",
    productType: "Plant-growth regulator — preparation",
    materialComposition: "Triacontanol 5%; other ingredients not documented",
    needsInformation: false,
    ...formulationPgr("Triacontanol 5%"),
    missing: "The other 95% (carrier/formulants) from the supplier data sheet.",
    sourceUrl: sub("380893"),
    gb: GB3808,
  },
  // ── Other chemicals ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    slug: "glycine-betaine",
    hsCode: "292390",
    classificationTitle: "2923 Quaternary ammonium salts and hydroxides; lecithins and other phosphoaminolipids, whether or not chemically defined — 2923.90 Other",
    customsDescription: "Glycine betaine (trimethylglycine), for crop stress programmes, in 25 g / 100 g bottles",
    productType: "Organic chemical — chemically defined compound (biostimulant use)",
    materialComposition: "Glycine betaine (grade per supplier data sheet)",
    needsInformation: true,
    reasoning:
      "Glycine betaine (trimethylglycine) is a separate chemically defined compound classified with the quaternary ammonium compounds of heading 2923 (the UK tariff lists betaine hydrochloride under 2923 90 00 50). It is an osmoprotectant/biostimulant rather than a recognised plant-growth regulator, so the Chapter 38 Note 1(a) exception for retail-packed plant-growth regulators is doubtful.",
    assumptions: "Pure betaine (anhydrous or monohydrate), not formulated with other ingredients.",
    missing: "Grade and form (anhydrous, monohydrate, hydrochloride) and whether it is formulated; customs acceptance of its plant-growth-regulator claim.",
    alternatives: "3808.93 if customs accept it as a plant-growth regulator put up for retail sale; 3824.99 if it is a mixture.",
    sourceUrl: sub("292390"),
    gb: { code: "2923900090", description: "Quaternary ammonium salts and hydroxides — Other" },
  },
  {
    slug: "gibberellic-acid-90-technical",
    hsCode: "293220",
    classificationTitle: "2932 Heterocyclic compounds with oxygen hetero-atom(s) only — 2932.20 Lactones",
    customsDescription: "Gibberellic acid (GA3, CAS 77-06-5) technical grade 90%, for formulators",
    productType: "Organic chemical — technical-grade active ingredient",
    materialComposition: "Gibberellic acid 90% (technical grade)",
    needsInformation: false,
    reasoning:
      'Technical-grade gibberellic acid is a separate chemically defined compound (a lactone) sold to formulators, not put up for retail sale, so it stays in Chapter 29: 2932.20 Lactones. The UK tariff names "gibberellic acid (CAS 77-06-5) with a purity by weight of 88% or more, for use in the manufacture of plant protection products" under 2932 20 90 80, and CBP ruling NY D84636 placed gibberellic acid in heading 2932.',
    assumptions: "Shipped to formulators or in bulk, not as a retail pack for growers.",
    missing: "Whether a given shipment of 25 g / 100 g bottles goes to growers as retail packs.",
    alternatives: "3808.93 if put up in retail packings for growers (Chapter 38 Note 1(a)).",
    sourceUrl: sub("293220"),
    extraSources: "CBP NY D84636 (1998)",
    gb: null,
    gbNote: "GB pending: 2932 20 90 80 applies only under end-use authorisation for plant-protection manufacture; otherwise 2932 20 90 90. Choose once the buyer and use are known.",
  },
  {
    slug: "indole-3-butyric-acid-technical",
    hsCode: "293399",
    classificationTitle: "2933 Heterocyclic compounds with nitrogen hetero-atom(s) only — Other: 2933.99 Other",
    customsDescription: "Indole-3-butyric acid (IBA) technical grade, for formulators and nurseries",
    productType: "Organic chemical — technical-grade active ingredient",
    materialComposition: "Indole-3-butyric acid (technical grade; purity per supplier data sheet)",
    needsInformation: false,
    reasoning:
      "Technical-grade indole-3-butyric acid is a separate chemically defined compound with a nitrogen heterocycle (indole ring) and no more specific subheading, so 2933.99. As technical material it is not put up for retail sale, so the heading 3808 exception does not apply.",
    assumptions: "Technical material for formulators or bulk buyers, not retail packs for growers.",
    missing: "Purity/CAS (133-32-4) confirmation from the data sheet.",
    alternatives: "3808.93 if put up in retail packings for growers.",
    sourceUrl: sub("293399"),
    gb: { code: "2933998090", description: "Heterocyclic compounds with nitrogen hetero-atom(s) only — Other — Other" },
  },
  // ── Surgical instruments ──────────────────────────────────────────────────────────────────────────────────────────
  {
    slug: "moynihan-artery-forceps",
    ...surgical("A Moynihan artery forceps (haemostat)"),
    customsDescription: "Surgical artery forceps (Moynihan), box joint, straight/curved, 145–180 mm",
    productType: "Surgical instrument — artery forceps",
    materialComposition: null,
    needsInformation: false,
    assumptions: "Reusable hand-held surgical instrument, as catalogued.",
    missing: "Material (not stated in the catalogue; not needed for the 6-digit code).",
  },
  {
    slug: "rochester-pean-artery-forceps",
    ...surgical("A Rochester-Pean artery forceps (haemostat)"),
    customsDescription: "Surgical artery forceps (Rochester-Pean), box joint, straight/curved, 165–240 mm",
    productType: "Surgical instrument — artery forceps",
    materialComposition: null,
    needsInformation: false,
    assumptions: "Reusable hand-held surgical instrument, as catalogued.",
    missing: "Material (not stated in the catalogue; not needed for the 6-digit code).",
  },
  {
    slug: "spencer-wells-artery-forceps",
    ...surgical("A Spencer Wells artery forceps (haemostat)"),
    customsDescription: "Surgical artery forceps (Spencer Wells), box joint, straight/curved, 127–203 mm",
    productType: "Surgical instrument — artery forceps",
    materialComposition: null,
    needsInformation: false,
    assumptions: "Reusable hand-held surgical instrument, as catalogued.",
    missing: "Material (not stated in the catalogue; not needed for the 6-digit code).",
  },
  {
    slug: "debakey-needle-holder-tc",
    ...surgical("A DeBakey needle holder"),
    customsDescription: "Surgical needle holder (DeBakey), tungsten carbide inserts, 250 mm",
    productType: "Surgical instrument — needle holder",
    materialComposition: "Tungsten carbide jaw inserts; body material not stated",
    needsInformation: false,
    assumptions: "Reusable hand-held surgical instrument, as catalogued.",
    missing: "Body material (not needed for the 6-digit code).",
  },
  {
    slug: "mayo-hegar-needle-holder-tc",
    ...surgical("A Mayo-Hegar needle holder"),
    customsDescription: "Surgical needle holder (Mayo-Hegar), tungsten carbide inserts, box joint, 130–209 mm",
    productType: "Surgical instrument — needle holder",
    materialComposition: "Tungsten carbide jaw inserts; body material not stated",
    needsInformation: false,
    assumptions: "Reusable hand-held surgical instrument, as catalogued.",
    missing: "Body material (not needed for the 6-digit code).",
  },
  {
    slug: "mayo-scissors",
    ...surgical("Mayo operating scissors are surgical scissors; the Explanatory Notes to heading 82.13 exclude surgical scissors (heading 90.18), so heading 8213 does not apply. The item"),
    customsDescription: "Surgical operating scissors (Mayo), stainless steel, straight/curved, 140–230 mm",
    productType: "Surgical instrument — operating scissors",
    materialComposition: "Stainless steel",
    needsInformation: false,
    assumptions: "Sold for surgical use, as catalogued.",
    missing: "None for the 6-digit code.",
    alternatives: "8213.00 only if sold as general-purpose scissors (not the case here).",
  },
  {
    slug: "metzenbaum-scissors",
    ...surgical("Metzenbaum dissecting scissors are surgical scissors; the Explanatory Notes to heading 82.13 exclude surgical scissors (heading 90.18), so heading 8213 does not apply. The item"),
    customsDescription: "Surgical dissecting scissors (Metzenbaum), stainless steel, straight/curved, 147–280 mm",
    productType: "Surgical instrument — dissecting scissors",
    materialComposition: "Stainless steel",
    needsInformation: false,
    assumptions: "Sold for surgical use, as catalogued.",
    missing: "None for the 6-digit code.",
    alternatives: "8213.00 only if sold as general-purpose scissors (not the case here).",
  },
  {
    slug: "ent-instrument-range",
    ...surgical("The range consists of ear, nose and throat instruments (specula, forceps and similar). Each"),
    customsDescription: "Ear, nose and throat surgical instruments (specula, forceps), assorted",
    productType: "Medical instruments — ENT range (quotation by item list)",
    materialComposition: null,
    needsInformation: true,
    assumptions: "The items quoted are non-electrical hand instruments used in medical practice.",
    missing: "The actual item list: each instrument is declared on its own line. Illuminated or electrical items, head lamps or mirrors may fall elsewhere (e.g. 9018.90 still for otoscopes; 9405 for stand-alone lamps).",
    alternatives: "Per item; 9018.90 covers most non-electrical ENT hand instruments.",
  },
  // ── Hairdressing and barber ───────────────────────────────────────────────────────────────────────────────────────
  {
    slug: "hairdressing-scissors-set-with-pouch",
    hsCode: "821300",
    classificationTitle: "8213 Scissors, tailors' shears and similar shears, and blades therefor",
    customsDescription: "Hairdressing scissors (cutting / cutting and thinning pair), rose-gold finish, with zip pouch",
    productType: "Hairdressing scissors",
    materialComposition: null,
    needsInformation: false,
    reasoning:
      "Hairdressing (cutting and thinning) scissors are scissors of heading 8213, which by its Explanatory Notes includes hairdressers' scissors and thinning shears; they are not surgical instruments. The zip pouch is a case presented with the scissors and classified with them (GIR 5(a)). 8213.00 has no further subdivision at 6 digits.",
    assumptions: "The pouch is of a kind normally sold with the scissors.",
    missing: "Blade material (not stated; not needed for the code).",
    alternatives: "None likely.",
    sourceUrl: com("8213000000"),
    gb: { code: "8213000000", description: "Scissors, tailors' shears and similar shears, and blades therefor" },
  },
  {
    slug: "beauty-instrument-range",
    hsCode: "821300",
    classificationTitle: "8213 Scissors, tailors' shears and similar shears, and blades therefor",
    customsDescription: "Barber and beauty instruments: cutting and thinning scissors, straight razors, combs (assorted)",
    productType: "Barber & beauty instruments — range (quotation by item list)",
    materialComposition: null,
    needsInformation: true,
    reasoning:
      "The range mixes items of different headings, and each is declared on its own line: cutting and thinning scissors 8213.00, straight razors 8212.10 (razors), combs 9615.11 (hard rubber or plastics) or 9615.19 (other materials). 8213.00 is recorded as the base code because scissors are the main line of the range.",
    assumptions: "Scissors are the predominant item quoted.",
    missing: "The quoted item list and the comb material.",
    alternatives: "8212.10 for straight razors; 9615.11 / 9615.19 for combs.",
    sourceUrl: com("8213000000"),
    gb: null,
    gbNote: "GB pending: declared per item (8213 00 00 00 scissors; 8212 10 90 00 straight razors; 9615 11 00 00 / 9615 19 00 00 combs).",
  },
  // ── Hollow ware ───────────────────────────────────────────────────────────────────────────────────────────────────
  {
    slug: "instrument-tray-stainless-steel",
    hsCode: "732393",
    classificationTitle: T7323,
    customsDescription: "Stainless steel instrument tray for hospital use, 254–356 mm",
    productType: "Hospital hollow ware — tray",
    materialComposition: "Stainless steel",
    needsInformation: false,
    reasoning:
      "A plain stainless-steel tray is a receptacle, not an instrument or appliance of heading 9018. The Explanatory Notes to heading 73.23 extend it to the same articles used in hospitals, canteens and similar (CBP relies on this in hospital-article rulings), and the tray is of stainless steel: 7323.93.",
    assumptions: "Plain tray without lid or fittings (lids are sold separately).",
    missing: "None for the article as described; the heading choice is a judgement (see alternatives).",
    alternatives: "7326.90 (other articles of iron or steel) if customs treat it as not of a household kind; 8419.20 only for sterilising apparatus (not the case).",
    sourceUrl: sub("732393"),
    gb: GB7323,
  },
  {
    slug: "kidney-dish-stainless-steel",
    hsCode: "732490",
    classificationTitle: "7324 Sanitary ware and parts thereof, of iron or steel — 7324.90 Other, including parts",
    customsDescription: "Stainless steel kidney dish (emesis basin), 152–305 mm",
    productType: "Hospital hollow ware — kidney dish",
    materialComposition: "Stainless steel",
    needsInformation: false,
    reasoning:
      "A kidney dish receives vomit, dressings and body fluids in patient care. That function matches the sanitary articles listed in the Explanatory Notes to heading 73.24 (bedpans, urinals, spittoons), so 7324.90 rather than the household articles of 73.23. It is not a sink or wash basin (7324.10).",
    assumptions: "Plain pressed stainless-steel dish.",
    missing: "None for the article as described; the heading choice is a judgement (see alternatives).",
    alternatives: "7323.93 (household articles of stainless steel, including those used in hospitals) — CBP has read 73.24 narrowly as articles for cleaning or caring for the body.",
    sourceUrl: sub("732490"),
    gb: { code: "7324900090", description: "Sanitary ware of iron or steel — Other, including parts — Other" },
  },
  {
    slug: "lotion-bowl-stainless-steel",
    hsCode: "732393",
    classificationTitle: T7323,
    customsDescription: "Stainless steel lotion bowl without lid, 102–305 mm",
    productType: "Hospital hollow ware — bowl",
    materialComposition: "Stainless steel",
    needsInformation: false,
    reasoning:
      "A lotion bowl holds antiseptic solutions or lotions during procedures; it is a bowl of a kind covered by heading 73.23, whose Explanatory Notes include articles used in hospitals. It is not an instrument of 9018 and not body-care sanitary ware. Stainless steel: 7323.93.",
    assumptions: "Plain stainless-steel bowl without fittings.",
    missing: "None for the article as described; the heading choice is a judgement (see alternatives).",
    alternatives: "7324.90 (sanitary ware) if customs regard it as used for washing patients.",
    sourceUrl: sub("732393"),
    gb: GB7323,
  },
  // ── Footwear ──────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    slug: "leather-boxing-boots-red",
    hsCode: "640319",
    classificationTitle: "6403 Footwear with outer soles of rubber, plastics, leather or composition leather and uppers of leather — Sports footwear: 6403.19 Other",
    customsDescription: "Boxing boots, high-top lace-up, leather uppers, EU 38–45",
    productType: "Sports footwear — boxing boots",
    materialComposition: "Upper: leather (per catalogue); outer sole material not stated",
    needsInformation: false,
    reasoning:
      'Subheading Note 1(b) to Chapter 64 names boxing boots as "sports footwear". With leather uppers, heading 6403 applies (outer soles of rubber, plastics, leather or composition leather); not ski footwear, so 6403.19.',
    assumptions: "Uppers are genuine leather; outer soles are rubber, plastics, leather or composition leather (usual for boxing boots).",
    missing: "Outer-sole material and whether the upper is wholly leather (tan panels).",
    alternatives: "6402.19 if uppers are rubber/plastics; 6404.11 if uppers are textile.",
    sourceUrl: com("6403190000"),
    gb: { code: "6403190000", description: "Sports footwear — Other" },
  },
  {
    slug: "leather-tassel-loafers-black",
    hsCode: "640359",
    classificationTitle: "6403 Footwear with outer soles of rubber, plastics, leather or composition leather and uppers of leather — Other footwear, with outer soles of leather: 6403.59 Other",
    customsDescription: "Men's tassel loafers, black calf-leather uppers, moccasin stitch, EU 39–45",
    productType: "Footwear — leather loafers (not covering the ankle)",
    materialComposition: "Upper: calf leather (per catalogue); outer sole: not confirmed",
    needsInformation: true,
    reasoning:
      "Leather uppers place the loafers in heading 6403. A loafer does not cover the ankle. The catalogue mentions a \"leather sole profile\"; if the outer sole is leather the subheading is 6403.59 (other footwear with outer soles of leather, not covering the ankle).",
    assumptions: "Outer sole is leather.",
    missing: "Outer-sole material (a leather-look rubber sole would change the code), and whether the line is men's or unisex (for national codes).",
    alternatives: "6403.99 if the outer sole is rubber, plastics or composition leather.",
    sourceUrl: sub("640359"),
    gb: null,
    gbNote: "GB pending: depends on sole material and men's/women's (e.g. 6403 59 95 00 men's, leather sole; 6403 99 96 90 men's, other sole).",
  },
  // ── Garments ──────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    slug: "straight-fit-denim-jeans",
    hsCode: "620342",
    classificationTitle: "6203 Men's or boys' suits, ensembles, jackets, blazers, trousers, bib and brace overalls, breeches and shorts (other than swimwear) — Trousers, bib and brace overalls, breeches and shorts: 6203.42 Of cotton",
    customsDescription: "Men's five-pocket straight-fit denim jeans, woven, washed (stone/tint/fade/acid/mud)",
    productType: "Woven garment — trousers (jeans)",
    materialComposition: null,
    needsInformation: true,
    reasoning:
      "Jeans are woven trousers (Chapter 62). Waist sizes W30–36 and the straight fit indicate men's trousers (heading 6203); denim is normally cotton, giving 6203.42.",
    assumptions: "Men's; cotton predominates by weight (denim).",
    missing: "Fibre composition from the fabric specification (e.g. 100% cotton or cotton/elastane), and confirmation the line is men's.",
    alternatives: "6204.62 (women's, cotton); 6203.43 / 6203.49 if synthetic or other fibres predominate.",
    sourceUrl: sub("620342"),
    gb: { code: "6203423100", description: "Men's trousers and breeches, of cotton — Other — Of denim" },
  },
  {
    slug: "custom-wash-denim-bulk",
    hsCode: "620342",
    classificationTitle: "6203 Men's or boys' suits, ensembles, jackets, blazers, trousers, bib and brace overalls, breeches and shorts (other than swimwear) — Trousers, bib and brace overalls, breeches and shorts: 6203.42 Of cotton",
    customsDescription: "Denim garments, custom wash, bulk / private label (garment type per order)",
    productType: "Woven garments — denim, made to order",
    materialComposition: null,
    needsInformation: true,
    reasoning:
      "The listing is a made-to-order service for any denim garment. Men's cotton denim trousers (6203.42) are recorded as the most likely candidate because the brand's catalogued product is jeans; every order must be classified by the actual garment.",
    assumptions: "Order is for men's cotton denim trousers.",
    missing: "Garment type, men's/women's and fibre composition for each order.",
    alternatives: "6203.32 / 6204.32 (cotton jackets), 6205.20 / 6206.30 (cotton shirts), 6204.52 (cotton skirts), 6204.62 (women's cotton trousers).",
    sourceUrl: sub("620342"),
    gb: null,
    gbNote: "GB pending: depends on the garment ordered.",
  },
  {
    slug: "leather-jacket-made-to-order",
    hsCode: "420310",
    classificationTitle: "4203 Articles of apparel and clothing accessories, of leather or of composition leather — 4203.10 Articles of apparel",
    customsDescription: "Leather jacket, made to order",
    productType: "Leather apparel — jacket",
    materialComposition: "Leather (per catalogue); type not stated",
    needsInformation: false,
    reasoning:
      "Garments of leather or composition leather are articles of apparel of heading 4203 (4203.10), whatever the style. The product is a sample listing.",
    assumptions: "Outer shell is leather or composition leather; not fur-lined (furskin would move it to 4303).",
    missing: "Leather type and any furskin trim or lining.",
    alternatives: "4303.10 if lined or trimmed with furskin beyond mere trimming.",
    sourceUrl: com("4203100000"),
    gb: { code: "4203100000", description: "Articles of apparel, of leather or of composition leather" },
  },
  // ── Sports equipment ──────────────────────────────────────────────────────────────────────────────────────────────
  racket("carbon-padel-racket-lime", "perforated carbon face, black/lime"),
  racket("carbon-racket-blue-splash", "black/blue"),
  racket("carbon-racket-orange-splash", "black/orange"),
  racket("carbon-racket-pink-edge-pro", "carbon weave, pink edge guard"),
  racket("carbon-racket-pink-splash", "black/pink"),
  {
    slug: "leather-boxing-kit-gold-white",
    hsCode: "420321",
    classificationTitle: T4203G,
    customsDescription: "Boxing set: leather lace-up gloves, head guard and groin guard (gold/white)",
    productType: "Sports equipment — boxing set",
    materialComposition: "Leather (per catalogue)",
    needsInformation: false,
    reasoning:
      "Gloves, head guard and groin guard put up together for boxing form a set (GIR 3(b)) whose essential character comes from the gloves. Leather sports gloves are classified in 4203.21 (CBP NY N246251 for leather boxing gloves; the Explanatory Notes to 95.06 exclude sports gloves).",
    assumptions: "Gloves are genuine leather; the three items are sold and shipped together as one kit.",
    missing: "Leather type of each piece; whether customs accept the kit as a set.",
    alternatives: "If not accepted as a set: gloves 4203.21, head guard and groin guard 9506.99 (protective sports equipment). Synthetic-leather gloves would not be heading 4203.",
    sourceUrl: com("4203210000"),
    extraSources: CBP_GLOVES,
    gb: GB4203G,
  },
  {
    slug: "leather-boxing-kit-pink-blue",
    hsCode: "420321",
    classificationTitle: T4203G,
    customsDescription: "Boxing set: leather gloves, head guard and groin guard (pink/blue)",
    productType: "Sports equipment — boxing set",
    materialComposition: "Leather (per catalogue)",
    needsInformation: false,
    reasoning:
      "Gloves, head guard and groin guard put up together for boxing form a set (GIR 3(b)) whose essential character comes from the gloves. Leather sports gloves are classified in 4203.21 (CBP NY N246251 for leather boxing gloves; the Explanatory Notes to 95.06 exclude sports gloves).",
    assumptions: "Gloves are genuine leather; the three items are sold and shipped together as one kit.",
    missing: "Leather type of each piece; whether customs accept the kit as a set.",
    alternatives: "If not accepted as a set: gloves 4203.21, head guard and groin guard 9506.99 (protective sports equipment). Synthetic-leather gloves would not be heading 4203.",
    sourceUrl: com("4203210000"),
    extraSources: CBP_GLOVES,
    gb: GB4203G,
  },
];
