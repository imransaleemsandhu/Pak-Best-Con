/**
 * Global business solutions & product sourcing — the owner's international service fee schedule (supplied 2026-12-16)
 * and the requirement types offered on the "Tell us what you need" form. Fees are the business's own launch prices in
 * US dollars, not government or regulated rates. Amounts are integer US cents (money is always stored in minor units).
 */

export type ServiceFee =
  | { kind: "usd"; min: number; max?: number }
  | { kind: "percent"; min: number; max?: number };

export interface ServiceOffer {
  id: string;
  title: string;
  fee: ServiceFee;
  description: string;
}

export const SERVICE_OFFERS = [
  {
    id: "initial-consultation",
    title: "Initial business consultation",
    fee: { kind: "usd", min: 7_500 },
    description: "A 45–60 minute online meeting, paid in advance.",
  },
  {
    id: "detailed-consultancy",
    title: "Detailed business consultancy",
    fee: { kind: "usd", min: 15_000, max: 25_000 },
    description: "A review of your requirement, initial recommendations and a short written report.",
  },
  {
    id: "product-sourcing",
    title: "Global product sourcing",
    fee: { kind: "usd", min: 25_000, max: 50_000 },
    description: "Supplier search, price comparison and an initial sourcing report.",
  },
  {
    id: "monthly-retainer",
    title: "Monthly consultancy retainer",
    fee: { kind: "usd", min: 50_000, max: 100_000 },
    description: "For agreed monthly work, availability and consultation.",
  },
  {
    id: "sourcing-commission",
    title: "Successful sourcing / supply commission",
    fee: { kind: "percent", min: 3, max: 7 },
    description: "Charged only when a sourcing or supply deal is completed; the rate is agreed in writing beforehand.",
  },
] as const satisfies readonly ServiceOffer[];

export type ServiceOfferId = (typeof SERVICE_OFFERS)[number]["id"];
export const SERVICE_OFFER_IDS = SERVICE_OFFERS.map((s) => s.id) as [ServiceOfferId, ...ServiceOfferId[]];

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** "$75", "$150–250", "$500–1,000" or "3–7%" (the shared symbol is not repeated in a range). */
export function formatServiceFee(fee: ServiceFee): string {
  if (fee.kind === "percent") return fee.max ? `${fee.min}–${fee.max}%` : `${fee.min}%`;
  const min = usd.format(fee.min / 100);
  return fee.max ? `${min}–${usd.format(fee.max / 100).replace("$", "")}` : min;
}

/** Spoken form for screen readers ("150 to 250 US dollars"), since an en dash is read inconsistently. */
export function describeServiceFee(fee: ServiceFee): string {
  const n = (v: number) => (fee.kind === "usd" ? (v / 100).toLocaleString("en-US") : String(v));
  const unit = fee.kind === "usd" ? "US dollars" : "percent";
  return fee.max ? `${n(fee.min)} to ${n(fee.max)} ${unit}` : `${n(fee.min)} ${unit}`;
}

/** "What do you need?" options on the requirement form. */
export const REQUIREMENT_TYPES = [
  { value: "industrial-product", label: "Industrial product" },
  { value: "consumer-product", label: "Consumer product" },
  { value: "raw-material", label: "Raw material or chemical" },
  { value: "supplier", label: "A supplier" },
  { value: "manufacturing-partner", label: "A manufacturing partner" },
  { value: "business-solution", label: "A business solution or consultancy" },
  { value: "other", label: "Something else" },
] as const;

export type RequirementType = (typeof REQUIREMENT_TYPES)[number]["value"];
export const REQUIREMENT_TYPE_VALUES = REQUIREMENT_TYPES.map((r) => r.value) as [RequirementType, ...RequirementType[]];

export function requirementLabel(value: string): string {
  return REQUIREMENT_TYPES.find((r) => r.value === value)?.label ?? value;
}

export function serviceTitle(id: string): string | undefined {
  return SERVICE_OFFERS.find((s) => s.id === id)?.title;
}
