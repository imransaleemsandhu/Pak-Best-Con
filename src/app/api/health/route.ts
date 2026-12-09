import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Liveness/config check. Reports only variable names and error codes — never values. */
export async function GET() {
  let config: "ok" | string[] = "ok";
  try {
    env();
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    config = [...msg.matchAll(/- ([A-Z_]+):/g)].map((m) => m[1]!);
    if (config.length === 0) config = ["unknown"];
  }
  let database = "ok";
  if (!process.env.DATABASE_URL) database = "DATABASE_URL not set";
  else {
    try {
      await db.$queryRaw`SELECT 1`;
    } catch (e) {
      const err = e as { code?: string; name?: string };
      database = `error ${err.code ?? err.name ?? "unknown"}`;
    }
  }
  const healthy = config === "ok" && database === "ok";
  return NextResponse.json({ config, database }, { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
