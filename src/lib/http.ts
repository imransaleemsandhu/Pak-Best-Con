import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { AppError, type ErrorCode } from "@/lib/errors";

/**
 * CSRF defence for JSON route handlers that mutate state: the Origin header must match the host.
 * (Server Actions get the same check from Next.js automatically.)
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

export function jsonError(status: number, message: string) {
  return NextResponse.json({ error: message }, { status });
}

const STATUS: Record<ErrorCode, number> = {
  VALIDATION: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  OUT_OF_STOCK: 409,
  UNAVAILABLE: 503,
  INTERNAL: 500,
};

/**
 * JSON POST route handler: same-origin check (CSRF), JSON body validated with `schema`, consistent response shape
 * `{ success, message, ...data }` / `{ success: false, message, code, fieldErrors }`. Unexpected errors are logged on
 * the server and answered with a generic message (no stack traces or internals reach the browser).
 */
export function jsonPost<S extends z.ZodType, T extends Record<string, unknown>>(
  schema: S,
  handler: (input: z.output<S>, request: Request) => Promise<{ message: string; data?: T }>,
) {
  return async (request: Request): Promise<NextResponse> => {
    const noStore = { "Cache-Control": "no-store" };
    if (!isSameOrigin(request)) return NextResponse.json({ success: false, message: "Request refused.", code: "FORBIDDEN" }, { status: 403, headers: noStore });
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, message: "The request is not valid JSON.", code: "VALIDATION" }, { status: 400, headers: noStore });
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) (fieldErrors[String(issue.path[0] ?? "_")] ??= []).push(issue.message);
      const message = parsed.error.issues[0]?.message ?? "Please check the form.";
      return NextResponse.json({ success: false, message, code: "VALIDATION", fieldErrors }, { status: 400, headers: noStore });
    }
    try {
      const { message, data } = await handler(parsed.data, request);
      return NextResponse.json({ success: true, message, ...data }, { headers: noStore });
    } catch (error) {
      if (error instanceof AppError) {
        return NextResponse.json({ success: false, message: error.message, code: error.code, fieldErrors: error.fieldErrors }, { status: STATUS[error.code], headers: noStore });
      }
      console.error("[api] unexpected error", error instanceof Error ? error.name : "unknown");
      return NextResponse.json({ success: false, message: "Something went wrong. Please try again.", code: "INTERNAL" }, { status: 500, headers: noStore });
    }
  };
}
