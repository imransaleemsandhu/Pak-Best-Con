import { z } from "zod";

export type ErrorCode =
  | "VALIDATION"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "OUT_OF_STOCK"
  /** A required external service (e.g. e-mail) is not configured or not reachable. */
  | "UNAVAILABLE"
  | "INTERNAL";

/** Expected, user-safe error. Its message may be shown to the user. */
export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; code: ErrorCode; fieldErrors?: Record<string, string[]> };

/**
 * Wrap a server action body. Known AppErrors become typed failures; anything else is logged
 * server-side and returned as a generic message (no internals leak to the browser).
 */
export async function runAction<T>(fn: () => Promise<T>, successMessage?: string): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    return { ok: true, data, message: successMessage };
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, error: error.message, code: error.code, fieldErrors: error.fieldErrors };
    }
    // Next.js uses thrown errors for redirect()/notFound(); let those propagate.
    if (isNextControlFlow(error)) throw error;
    console.error("[action] unexpected error", error);
    return { ok: false, error: "Something went wrong. Please try again.", code: "INTERNAL" };
  }
}

function isNextControlFlow(error: unknown): boolean {
  const digest = (error as { digest?: unknown } | null)?.digest;
  return typeof digest === "string" && (digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_HTTP_ERROR"));
}

/** Parse with a Zod schema and throw a VALIDATION AppError with field errors. */
export function parseOrThrow<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const flat = z.flattenError(result.error);
  const fieldErrors: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(flat.fieldErrors as Record<string, string[] | undefined>)) {
    if (v?.length) fieldErrors[k] = v;
  }
  const first = Object.values(fieldErrors)[0]?.[0] ?? flat.formErrors[0] ?? "Please check the form.";
  throw new AppError("VALIDATION", first, fieldErrors);
}
