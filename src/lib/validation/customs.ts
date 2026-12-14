import { z } from "zod";
import { isCountryCode } from "@/lib/customs/countries";
import { hsCodeError, normalizeCode, tariffCodeError } from "@/lib/customs/hs";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer`)
    .nullish()
    .transform((v) => (v ? v : null));

const optionalCountry = z
  .string()
  .trim()
  .toUpperCase()
  .nullish()
  .transform((v) => (v && v !== "NONE" ? v : null))
  .refine((v) => v === null || isCountryCode(v), "Choose a country from the list");

export const customsInputSchema = z
  .object({
    hsCode: z
      .string()
      .nullish()
      .transform((v) => (v ? normalizeCode(v) : null)),
    classificationTitle: optionalText(400),
    customsDescription: optionalText(300),
    productType: optionalText(120),
    originCountry: optionalCountry,
    manufactureCountry: optionalCountry,
    materialComposition: optionalText(300),
    notes: optionalText(2000),
    source: optionalText(300),
    tariffCodes: z
      .array(
        z.object({
          countryCode: z.string().trim().toUpperCase(),
          code: z.string().transform(normalizeCode),
          description: optionalText(300),
          source: optionalText(300),
        }),
      )
      .max(60)
      .default([]),
  })
  .superRefine((v, ctx) => {
    if (v.hsCode) {
      const e = hsCodeError(v.hsCode);
      if (e) ctx.addIssue({ code: "custom", path: ["hsCode"], message: e });
    }
    const seen = new Set<string>();
    v.tariffCodes.forEach((t, i) => {
      if (seen.has(t.countryCode)) ctx.addIssue({ code: "custom", path: ["tariffCodes", i, "countryCode"], message: `${t.countryCode} is listed twice — one tariff code per country.` });
      seen.add(t.countryCode);
      const e = tariffCodeError(t.countryCode, t.code, v.hsCode && !hsCodeError(v.hsCode) ? v.hsCode : null);
      if (e) ctx.addIssue({ code: "custom", path: ["tariffCodes", i, "code"], message: `${t.countryCode}: ${e}` });
    });
  })
  // "Country of manufacture, if different": store it only when it differs from the origin.
  .transform((v) => ({ ...v, manufactureCountry: v.manufactureCountry && v.manufactureCountry !== v.originCountry ? v.manufactureCountry : null }));

export type CustomsInput = z.input<typeof customsInputSchema>;
export type CustomsData = z.output<typeof customsInputSchema>;

export const classificationSearchSchema = z.object({
  query: z.string().trim().min(3, "Describe the product in a few words").max(200),
});

export const hsCheckSchema = z.object({
  hsCode: z.string().transform(normalizeCode).refine((v) => hsCodeError(v) === null, "Enter a valid 6-digit HS code"),
  gbCode: z
    .string()
    .nullish()
    .transform((v) => (v ? normalizeCode(v) : null))
    .refine((v) => v === null || /^\d{10}$/.test(v), "UK import commodity codes have 10 digits"),
});
