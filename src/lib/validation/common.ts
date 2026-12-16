import { z } from "zod";

export const PROVINCES = [
  "Punjab",
  "Sindh",
  "Khyber Pakhtunkhwa",
  "Balochistan",
  "Islamabad Capital Territory",
  "Gilgit-Baltistan",
  "Azad Jammu and Kashmir",
] as const;

const trimmed = (max: number) => z.string().trim().max(max, `Must be ${max} characters or fewer`);

export const nameSchema = trimmed(80).min(2, "Please enter your name");
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email("Please enter a valid e-mail address"));

/**
 * Pakistani phone numbers: mobile 03XXXXXXXXX / +923XXXXXXXXX / 923XXXXXXXXX,
 * or landline with area code (e.g. 042-1234567). Spaces and dashes are allowed.
 */
export const PK_PHONE = /^(?:(?:\+?92|0)3\d{9}|(?:\+?92|0)[1-9]\d{1,3}\d{5,8})$/;

export function normalisePhone(input: string): string {
  return input.replace(/[\s\-()]/g, "");
}

export const phoneSchema = z
  .string()
  .trim()
  .transform(normalisePhone)
  .refine((v) => PK_PHONE.test(v), "Enter a Pakistani number, e.g. 0300 1234567 or +92 300 1234567");

export const optionalPhoneSchema = z
  .string()
  .trim()
  .transform(normalisePhone)
  .refine((v) => v === "" || PK_PHONE.test(v), "Enter a Pakistani number, e.g. 0300 1234567")
  .transform((v) => (v === "" ? undefined : v))
  .optional();

/** Any country: optional leading + and 7–15 digits (E.164 length) once spaces, dashes and brackets are removed. */
export const INTL_PHONE = /^\+?\d{7,15}$/;

export const optionalIntlPhoneSchema = z
  .string()
  .trim()
  .transform(normalisePhone)
  .refine((v) => v === "" || INTL_PHONE.test(v), "Enter a phone number with its country code, e.g. +41 44 123 45 67")
  .transform((v) => (v === "" ? undefined : v))
  .optional();

export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(128, "Use 128 characters or fewer")
  .refine((v) => /[a-zA-Z]/.test(v) && /\d/.test(v), "Include at least one letter and one number");

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer`)
    .transform((v) => (v === "" ? undefined : v))
    .optional();

export const addressSchema = z.object({
  fullName: nameSchema,
  phone: phoneSchema,
  line1: trimmed(160).min(5, "Please enter the street address"),
  line2: optionalText(160),
  city: trimmed(80).min(2, "Please enter the city"),
  province: z.enum(PROVINCES, "Please choose a province"),
  postalCode: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{5}$/.test(v), "Postal codes in Pakistan have 5 digits")
    .transform((v) => (v === "" ? undefined : v))
    .optional(),
});

export type AddressInput = z.input<typeof addressSchema>;

export const quantitySchema = z.coerce.number().int("Whole numbers only").min(1).max(999);
