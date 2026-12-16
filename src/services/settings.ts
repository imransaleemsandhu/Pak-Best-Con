import "server-only";
import { cache } from "react";
import { z } from "zod";
import { db } from "@/lib/db";
import { normaliseWhatsAppNumber } from "@/lib/whatsapp";
import { SERVICE_OFFER_IDS, SERVICE_OFFERS, type ServiceOffer } from "@/config/services";

/** One editable service on the international fee schedule (ids are fixed; admins edit wording, fee and visibility). */
const serviceFeeSchema = z
  .discriminatedUnion("kind", [
    z.object({ kind: z.literal("usd"), min: z.number().int().min(0).max(100_000_000), max: z.number().int().min(0).max(100_000_000).optional() }),
    z.object({ kind: z.literal("percent"), min: z.number().min(0).max(100), max: z.number().min(0).max(100).optional() }),
  ])
  .refine((f) => f.max === undefined || f.max > f.min, { path: ["max"], message: "The upper fee must be higher than the lower fee" });
const serviceOfferSettingSchema = z.object({
  id: z.enum(SERVICE_OFFER_IDS),
  title: z.string().trim().min(2, "Enter a title").max(80),
  fee: serviceFeeSchema,
  description: z.string().trim().max(240).default(""),
  visible: z.boolean().default(true),
});

/** Typed, validated site settings with safe defaults. Stored as JSON rows in SiteSetting. */
export const settingsSchemas = {
  announcement: z.object({
    enabled: z.boolean().default(false),
    text: z.string().max(160).default(""),
    linkLabel: z.string().max(40).default(""),
    linkHref: z.string().max(200).default(""),
  }),
  hero: z.object({
    eyebrow: z.string().max(80).default(""),
    title: z.string().max(140).default("PakBestCon"),
    subtitle: z.string().max(400).default(""),
  }),
  contact: z.object({
    email: z.string().max(254).default("pakbestcon@yahoo.com"),
    phones: z.array(z.string().max(30)).max(4).default([]),
    offices: z.array(z.object({ label: z.string().max(80), address: z.string().max(240) })).max(6).default([]),
    hours: z.string().max(120).default(""),
  }),
  whatsapp: z.object({
    number: z.string().max(20).default(""),
    defaultMessage: z.string().max(300).default(""),
  }),
  services: z.object({
    offers: z
      .array(serviceOfferSettingSchema)
      .max(SERVICE_OFFERS.length)
      .refine((o) => new Set(o.map((x) => x.id)).size === o.length, "Each service may appear only once")
      .default(SERVICE_OFFERS.map((o) => ({ ...o, visible: true }))),
  }),
  commerce: z.object({
    deliveryFeeMinor: z.number().int().min(0).max(10_000_000).default(0),
    freeDeliveryThresholdMinor: z.number().int().min(0).nullable().default(null),
    deliveryFeeIsSample: z.boolean().default(false),
    codEnabled: z.boolean().default(true),
    bankTransferEnabled: z.boolean().default(true),
    quoteEnabled: z.boolean().default(true),
    bankTransferInstructions: z.string().max(1000).default(""),
  }),
} as const;

export type SettingsKey = keyof typeof settingsSchemas;
export type Settings = { [K in SettingsKey]: z.output<(typeof settingsSchemas)[K]> };

export const getSettings = cache(async (): Promise<Settings> => {
  const rows = await db.siteSetting.findMany();
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const out = {} as Record<SettingsKey, unknown>;
  for (const key of Object.keys(settingsSchemas) as SettingsKey[]) {
    const parsed = settingsSchemas[key].safeParse(map.get(key) ?? {});
    out[key] = parsed.success ? parsed.data : settingsSchemas[key].parse({});
  }
  return out as Settings;
});

export type ServiceOfferSetting = ServiceOffer & { visible: boolean };

/** Every service in the fixed order of the schedule: the saved admin version, or the owner's default when none is saved. */
export async function getServiceOffers(): Promise<ServiceOfferSetting[]> {
  const saved = new Map((await getSettings()).services.offers.map((o) => [o.id, o]));
  return SERVICE_OFFERS.map((d) => saved.get(d.id) ?? { ...d, visible: true });
}

/** Resolved WhatsApp config: admin setting overrides env. Null number = click-to-chat disabled. */
export async function getWhatsAppConfig(): Promise<{ number: string | null; defaultMessage: string }> {
  const s = await getSettings();
  const number = normaliseWhatsAppNumber(s.whatsapp.number) ?? normaliseWhatsAppNumber(process.env.WHATSAPP_NUMBER);
  const defaultMessage =
    s.whatsapp.defaultMessage || process.env.WHATSAPP_DEFAULT_MESSAGE || "Hello PakBestCon, I would like to know more about your products.";
  return { number, defaultMessage };
}

export async function saveSetting<K extends SettingsKey>(key: K, value: unknown): Promise<Settings[K]> {
  const parsed = settingsSchemas[key].parse(value) as Settings[K];
  await db.siteSetting.upsert({ where: { key }, create: { key, value: parsed as object }, update: { value: parsed as object } });
  return parsed;
}
