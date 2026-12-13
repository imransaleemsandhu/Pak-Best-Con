import { NextResponse } from "next/server";
import { clientIp } from "@/lib/http";
import { LIMITS, rateLimitLocal } from "@/lib/rate-limit";
import { quickSearch } from "@/services/catalog/queries";

export async function GET(request: Request) {
  const limit = rateLimitLocal(`search:${clientIp(request)}`, LIMITS.search.limit, LIMITS.search.windowMs);
  if (!limit.allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } });
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ items: [], total: 0 });
  const result = await quickSearch(q);
  return NextResponse.json(result, { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=60" } });
}
