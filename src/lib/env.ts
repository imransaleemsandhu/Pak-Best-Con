import "server-only";
import { z } from "zod";

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.string().url(),
    APP_URL: z.string().url().default("http://localhost:3100"),
    SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
    ADMIN_ALLOWED_EMAILS: z.string().default("pakbestcon@yahoo.com"),
    WHATSAPP_NUMBER: z.preprocess(emptyToUndefined, z.string().regex(/^\d{8,15}$/, "Digits only, international format").optional()),
    WHATSAPP_DEFAULT_MESSAGE: z.string().default("Hello PakBestCon, I would like to know more about your products."),
    STORAGE_DRIVER: z.enum(["local", "s3", "blob"]).default("local"),
    BLOB_READ_WRITE_TOKEN: z.preprocess(emptyToUndefined, z.string().optional()),
    UPLOAD_DIR: z.string().default("./storage/uploads"),
    S3_ENDPOINT: z.preprocess(emptyToUndefined, z.string().url().optional()),
    S3_REGION: z.string().default("auto"),
    S3_BUCKET: z.preprocess(emptyToUndefined, z.string().optional()),
    S3_ACCESS_KEY_ID: z.preprocess(emptyToUndefined, z.string().optional()),
    S3_SECRET_ACCESS_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
    S3_PUBLIC_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
    /**
     * console = print to the server log (development; nothing is delivered, sensitive bodies are redacted),
     * smtp = Nodemailer (Gmail by default), resend = Resend HTTP API, outbox = write JSON files for automated tests
     * (refused in production). Unset: resend when RESEND_API_KEY is set, else smtp when EMAIL_USER and EMAIL_PASS are
     * set, otherwise console.
     */
    EMAIL_PROVIDER: z.preprocess(emptyToUndefined, z.enum(["console", "resend", "smtp", "outbox"]).optional()),
    RESEND_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
    EMAIL_FROM: z.string().default("PakBestCon <no-reply@pakbestcon.com>"),
    /** SMTP account (the sender). For Gmail use an App Password, never the account password. */
    EMAIL_USER: z.preprocess(emptyToUndefined, z.string().email().optional()),
    EMAIL_PASS: z.preprocess(emptyToUndefined, z.string().optional()),
    EMAIL_FROM_NAME: z.string().default("PakBestCon"),
    SMTP_HOST: z.string().default("smtp.gmail.com"),
    SMTP_PORT: z.coerce.number().int().positive().default(465),
    EMAIL_OUTBOX_DIR: z.preprocess(emptyToUndefined, z.string().optional()),
  })
  .superRefine((v, ctx) => {
    if (v.STORAGE_DRIVER === "s3") {
      for (const key of ["S3_ENDPOINT", "S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "S3_PUBLIC_URL"] as const) {
        if (!v[key]) ctx.addIssue({ code: "custom", path: [key], message: `${key} is required when STORAGE_DRIVER=s3` });
      }
    }
    if (v.STORAGE_DRIVER === "blob" && !v.BLOB_READ_WRITE_TOKEN) {
      ctx.addIssue({ code: "custom", path: ["BLOB_READ_WRITE_TOKEN"], message: "BLOB_READ_WRITE_TOKEN is required when STORAGE_DRIVER=blob" });
    }
    if (v.EMAIL_PROVIDER === "resend" && !v.RESEND_API_KEY) {
      ctx.addIssue({ code: "custom", path: ["RESEND_API_KEY"], message: "RESEND_API_KEY is required when EMAIL_PROVIDER=resend" });
    }
    if (v.EMAIL_PROVIDER === "smtp" && (!v.EMAIL_USER || !v.EMAIL_PASS)) {
      ctx.addIssue({ code: "custom", path: ["EMAIL_PASS"], message: "EMAIL_USER and EMAIL_PASS are required when EMAIL_PROVIDER=smtp" });
    }
    if (v.EMAIL_PROVIDER === "outbox" && v.NODE_ENV === "production" && process.env.E2E_RELAX_RATE_LIMITS !== "1") {
      ctx.addIssue({ code: "custom", path: ["EMAIL_PROVIDER"], message: "EMAIL_PROVIDER=outbox is for automated tests only" });
    }
  });

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Validated server environment. Throws a readable error listing every invalid variable. */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  cached = parsed.data;
  return cached;
}

export type EmailProviderName = "console" | "resend" | "smtp" | "outbox";

/** The e-mail provider in effect (see EMAIL_PROVIDER). */
export function emailProviderName(): EmailProviderName {
  const e = env();
  return e.EMAIL_PROVIDER ?? (e.RESEND_API_KEY ? "resend" : e.EMAIL_USER && e.EMAIL_PASS ? "smtp" : "console");
}

export function adminAllowedEmails(): string[] {
  return env()
    .ADMIN_ALLOWED_EMAILS.split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}
