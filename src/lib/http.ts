import "server-only";
import { NextResponse } from "next/server";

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
