import { NextResponse } from "next/server";
import { readLocalFile } from "@/lib/storage";

/** Serves locally stored uploads (development / single-server deployments). Keys are validated by the storage layer. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  let file: Buffer | null = null;
  try {
    file = await readLocalFile(key.join("/"));
  } catch {
    file = null; // unsafe key
  }
  if (!file || !key.at(-1)?.endsWith(".webp")) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(file), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
