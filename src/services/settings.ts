import "server-only";
import { cache } from "react";
import { z } from "zod";
import { db } from "@/lib/db";
import { normaliseWhatsAppNumber } from "@/lib/whatsapp";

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
    email: z.string().max(254).default("syedbasitabbas7@gmail.com"),
    phones: z.array(z.string().max(30)).max(4).default([]),
    offices: z.array(z.object({ label: z.string().max(80), address: z.string().max(240) })).max(6).default([]),
    hours: z.string().max(120).default(""),
  }),
  whatsapp: z.object({
    number: z.string().max(20).default(""),
    defaultMessage: z.string().max(300).default(""),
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
