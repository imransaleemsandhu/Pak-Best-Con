/**
 * Size systems, categories, audiences and measurement keys — the vocabulary every chart is validated against.
 * Category rules live here so that clothing, footwear, children's and ring sizing can never borrow each other's
 * systems or measurements. Values must stay in sync with the Postgres enums in prisma/schema.prisma.
 */

export const SIZE_SYSTEMS = ["INT", "UK", "US", "EU", "AU", "JP", "CN", "AGE"] as const;
export type SizeSystem = (typeof SIZE_SYSTEMS)[number];

export const SIZE_SYSTEM_LABEL: Record<SizeSystem, string> = {
  INT: "International",
  UK: "United Kingdom",
  US: "United States",
  EU: "Europe",
  AU: "Australia",
  JP: "Japan",
  CN: "China",
  AGE: "Age",
};

export const SIZE_AUDIENCES = ["MEN", "WOMEN", "UNISEX", "BOYS", "GIRLS", "CHILDREN", "BABY"] as const;
export type SizeAudience = (typeof SIZE_AUDIENCES)[number];

export const SIZE_AUDIENCE_LABEL: Record<SizeAudience, string> = {
  MEN: "Men's",
  WOMEN: "Women's",
  UNISEX: "Unisex",
  BOYS: "Boys'",
  GIRLS: "Girls'",
  CHILDREN: "Children's",
  BABY: "Baby",
};

const ADULT: readonly SizeAudience[] = ["MEN", "WOMEN", "UNISEX"];
const CHILD: readonly SizeAudience[] = ["BOYS", "GIRLS", "CHILDREN", "BABY"];

export const MEASUREMENT_KEYS = [
  "chest",
  "bust",
  "waist",
  "hip",
  "shoulder",
  "sleeve",
  "length",
  "inseam",
  "neck",
  "height",
  "footLength",
  "footWidth",
  "lastLength",
  "ringCircumference",
  "ringDiameter",
  "headCircumference",
  "handCircumference",
  "wristCircumference",
  "beltLength",
  "width",
  "depth",
] as const;
export type MeasurementKey = (typeof MEASUREMENT_KEYS)[number];

export const MEASUREMENT_INFO: Record<MeasurementKey, { label: string; guide: string }> = {
  chest: { label: "Chest", guide: "Around the fullest part of the chest, just under the armpits, keeping the tape horizontal." },
  bust: { label: "Bust", guide: "Around the fullest part of the bust, keeping the tape horizontal and not too tight." },
  waist: { label: "Waist", guide: "Around the natural waistline — the narrowest part of the torso, above the belly button." },
  hip: { label: "Hip", guide: "Around the fullest part of the hips and seat, feet together." },
  shoulder: { label: "Shoulder", guide: "Across the back from one shoulder point to the other." },
  sleeve: { label: "Sleeve", guide: "From the shoulder point down the outside of a slightly bent arm to the wrist bone." },
  length: { label: "Length", guide: "Garment length from the highest point of the shoulder to the hem (or the item's overall length)." },
  inseam: { label: "Inseam", guide: "Inside leg, from the crotch to the ankle bone." },
  neck: { label: "Neck", guide: "Around the base of the neck where a shirt collar sits, with one finger under the tape." },
  height: { label: "Height", guide: "Standing straight against a wall without shoes, from the floor to the top of the head." },
  footLength: { label: "Foot length", guide: "Stand on paper with your heel against a wall, mark the tip of the longest toe and measure heel to mark. Measure both feet in the evening and use the longer one." },
  footWidth: { label: "Foot width", guide: "Across the widest part of the foot, usually at the joints behind the toes, while standing." },
  lastLength: { label: "Last length", guide: "Length of the shoe form the shoe is made on, given by the maker — not a body measurement. It is longer than the foot to leave room for the toes." },
  ringCircumference: { label: "Inner circumference", guide: "Wrap a strip of paper around the base of the finger, mark where it overlaps and measure the length to the mark." },
  ringDiameter: { label: "Inner diameter", guide: "Measure across the inside of a ring that already fits the same finger, edge to edge." },
  headCircumference: { label: "Head", guide: "Around the head about 1 cm above the eyebrows and ears." },
  handCircumference: { label: "Hand", guide: "Around the palm at the knuckles, excluding the thumb, of your dominant hand." },
  wristCircumference: { label: "Wrist", guide: "Around the wrist just above the wrist bone." },
  beltLength: { label: "Belt length", guide: "From the end of the buckle to the hole you use most often." },
  width: { label: "Width", guide: "Overall width of the item." },
  depth: { label: "Depth", guide: "Overall depth of the item." },
};

export const SIZE_CATEGORIES = ["CLOTHING", "FOOTWEAR", "CHILDRENS_CLOTHING", "CHILDRENS_FOOTWEAR", "ACCESSORIES", "RINGS", "OTHER"] as const;
export type SizeCategory = (typeof SIZE_CATEGORIES)[number];

export interface CategoryRules {
  label: string;
  systems: readonly SizeSystem[];
  audiences: readonly SizeAudience[];
  measurements: readonly MeasurementKey[];
  isFootwear: boolean;
}

export const CATEGORY_RULES: Record<SizeCategory, CategoryRules> = {
  CLOTHING: {
    label: "Clothing",
    systems: ["INT", "UK", "US", "EU", "AU", "JP", "CN"],
    audiences: ADULT,
    measurements: ["chest", "bust", "waist", "hip", "shoulder", "sleeve", "length", "inseam", "neck", "height"],
    isFootwear: false,
  },
  FOOTWEAR: {
    label: "Footwear",
    systems: ["EU", "UK", "US", "AU", "JP", "CN", "INT"],
    audiences: ADULT,
    measurements: ["footLength", "footWidth", "lastLength"],
    isFootwear: true,
  },
  CHILDRENS_CLOTHING: {
    label: "Children's clothing",
    systems: ["AGE", "EU", "UK", "US", "INT", "JP", "CN"],
    audiences: CHILD,
    measurements: ["height", "chest", "waist", "hip", "inseam", "length"],
    isFootwear: false,
  },
  CHILDRENS_FOOTWEAR: {
    label: "Children's footwear",
    systems: ["EU", "UK", "US", "JP", "CN", "AGE"],
    audiences: CHILD,
    measurements: ["footLength", "footWidth", "lastLength"],
    isFootwear: true,
  },
  ACCESSORIES: {
    label: "Accessories (hats, gloves, belts)",
    systems: ["INT", "UK", "US", "EU"],
    audiences: [...ADULT, ...CHILD],
    measurements: ["headCircumference", "handCircumference", "wristCircumference", "beltLength", "length", "width"],
    isFootwear: false,
  },
  RINGS: {
    label: "Rings & jewellery",
    systems: ["US", "UK", "EU", "JP", "CN"],
    audiences: [...ADULT, ...CHILD],
    measurements: ["ringCircumference", "ringDiameter", "wristCircumference", "length"],
    isFootwear: false,
  },
  OTHER: {
    label: "Other (dimensions)",
    systems: ["INT", "EU", "UK", "US"],
    audiences: [...ADULT, ...CHILD],
    measurements: ["length", "width", "height", "depth"],
    isFootwear: false,
  },
};

/** Shopper-facing title, e.g. "Men's footwear" or "Girls' clothing". */
export function chartAudienceTitle(category: SizeCategory, audience: SizeAudience): string {
  const what = CATEGORY_RULES[category].label.replace(/^Children's /, "").replace(/ \(.*\)$/, "").toLowerCase();
  return `${SIZE_AUDIENCE_LABEL[audience]} ${what}`;
}

export function isSizeSystem(v: unknown): v is SizeSystem {
  return typeof v === "string" && (SIZE_SYSTEMS as readonly string[]).includes(v);
}

export function isMeasurementKey(v: unknown): v is MeasurementKey {
  return typeof v === "string" && (MEASUREMENT_KEYS as readonly string[]).includes(v);
}
