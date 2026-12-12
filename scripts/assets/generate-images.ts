/**
 * Generate product/banner photographs with the Gemini image API from reference images.
 *
 *   npx tsx scripts/assets/generate-images.ts <jobId|all|pending> [--n=2] [--provider=pollinations|gemini] [--model=<pollinations model>]
 *
 * - Jobs live in scripts/assets/image-jobs.ts (one tailored prompt per product, reference files listed).
 * - Raw results go to storage/generated/<jobId>/<n>.png (git-ignored; originals in "Related Material/" are untouched).
 * - Every call is appended to storage/generated/ledger.json with the token usage reported by the API and the cost
 *   computed from it. The script refuses to start a call that could take the total over BUDGET_USD.
 * - Providers (keys in .env.local only; developer machine, never shipped to the browser):
 *   pollinations (default, free tier): POLLINATIONS_API_KEY, model FLUX.1 Kontext Pro. References are passed by URL,
 *     so they must be files under public/ that are already deployed (REF_BASE_URL, default the live site).
 *   gemini (paid; free tier has no image quota): GEMINI_API_KEY.
 *   hf (free, no key): FLUX.1-schnell (Apache-2.0, commercial use allowed) through its public Hugging Face Space.
 *     Text-to-image only — used for editorial scenes, never for the photo of a specific product.
 */
import { config } from "dotenv";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { JOBS, type ImageJob } from "./image-jobs";

config({ path: ".env.local" });

const BUDGET_USD = 4.9;
const REF_BASE_URL = process.env.REF_BASE_URL ?? "https://pak-chemicals.vercel.app";
let POLLINATIONS_MODEL = "black-forest-labs/flux.1-kontext-pro";
const OUT = join("storage", "generated");
const LEDGER = join(OUT, "ledger.json");

/** Published per-token rates (USD per 1M tokens). Output images are billed as tokens. */
const RATES: Record<string, { input: number; output: number; worstCase: number }> = {
  "gemini-3.1-flash-image": { input: 0.5, output: 60, worstCase: 0.16 },
  "gemini-3-pro-image": { input: 2, output: 120, worstCase: 0.25 },
};

interface LedgerEntry {
  at: string;
  provider?: string;
  job: string;
  model: string;
  size: string;
  ok: boolean;
  file?: string;
  promptTokens: number;
  outputTokens: number;
  costUsd: number;
  note?: string;
}

function readLedger(): LedgerEntry[] {
  return existsSync(LEDGER) ? (JSON.parse(readFileSync(LEDGER, "utf8")) as LedgerEntry[]) : [];
}

const spent = (l: LedgerEntry[]) => l.reduce((s, e) => s + e.costUsd, 0);

function mime(file: string): string {
  const ext = extname(file).toLowerCase();
  return ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
}

async function generate(job: ImageJob, attempt: number, ledger: LedgerEntry[]): Promise<void> {
  const rate = RATES[job.model];
  if (!rate) throw new Error(`No rate for ${job.model}`);
  if (spent(ledger) + rate.worstCase > BUDGET_USD) throw new Error(`Budget stop: $${spent(ledger).toFixed(3)} spent of $${BUDGET_USD}.`);

  const parts: unknown[] = [{ text: job.prompt }];
  for (const ref of job.refs) parts.push({ inline_data: { mime_type: mime(ref), data: readFileSync(ref).toString("base64") } });

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${job.model}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": process.env.GEMINI_API_KEY ?? "", "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: job.aspect, imageSize: job.size } },
    }),
  });
  const body = (await res.json()) as {
    candidates?: { content?: { parts?: { inlineData?: { data: string; mimeType: string } }[] }; finishReason?: string }[];
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    error?: { message: string; status: string };
  };
  const promptTokens = body.usageMetadata?.promptTokenCount ?? 0;
  const outputTokens = body.usageMetadata?.candidatesTokenCount ?? 0;
  const costUsd = (promptTokens * rate.input + outputTokens * rate.output) / 1_000_000;
  const entry: LedgerEntry = { at: new Date().toISOString(), job: job.id, model: job.model, size: job.size, ok: false, promptTokens, outputTokens, costUsd };

  const img = body.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
  if (!res.ok || !img) {
    entry.note = body.error ? `${body.error.status}: ${body.error.message.slice(0, 300)}` : `no image (${body.candidates?.[0]?.finishReason ?? "unknown"})`;
    ledger.push(entry);
    writeFileSync(LEDGER, JSON.stringify(ledger, null, 2));
    console.error(`✗ ${job.id}#${attempt}: ${entry.note}`);
    if (res.status === 429 || res.status === 403 || res.status === 400) throw new Error(entry.note);
    return;
  }
  const dir = join(OUT, job.id);
  mkdirSync(dir, { recursive: true });
  let n = attempt;
  while (existsSync(join(dir, `${n}.png`))) n++;
  const file = join(dir, `${n}.png`);
  writeFileSync(file, Buffer.from(img.data, "base64"));
  entry.ok = true;
  entry.file = file.replace(/\\/g, "/");
  ledger.push(entry);
  writeFileSync(LEDGER, JSON.stringify(ledger, null, 2));
  console.log(`✓ ${job.id} → ${entry.file}  ($${costUsd.toFixed(4)}; total $${spent(ledger).toFixed(3)})`);
}

const DIMENSIONS: Record<ImageJob["aspect"], [number, number]> = {
  "4:5": [1024, 1280],
  "1:1": [1024, 1024],
  "16:9": [1536, 864],
  "3:2": [1536, 1024],
  "21:9": [1792, 768],
};

/** Free tier: one reference image passed by public URL; Kontext keeps the product and re-photographs it. */
async function generatePollinations(job: ImageJob, attempt: number, ledger: LedgerEntry[]): Promise<void> {
  const ref = job.refs.find((r) => r.startsWith("public/"));
  const [width, height] = DIMENSIONS[job.aspect];
  const params = new URLSearchParams({ model: POLLINATIONS_MODEL, width: String(width), height: String(height), seed: String(attempt * 101), nologo: "true", enhance: "false" });
  if (ref) params.set("image", `${REF_BASE_URL}/${ref.slice("public/".length)}`);
  const entry: LedgerEntry = { at: new Date().toISOString(), provider: "pollinations", job: job.id, model: POLLINATIONS_MODEL, size: `${width}x${height}`, ok: false, promptTokens: 0, outputTokens: 0, costUsd: 0 };
  const res = await fetch(`https://gen.pollinations.ai/image/${encodeURIComponent(job.prompt)}?${params}`, {
    headers: { Authorization: `Bearer ${process.env.POLLINATIONS_API_KEY ?? ""}` },
    signal: AbortSignal.timeout(300_000),
  });
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !type.startsWith("image/")) {
    entry.note = `${res.status}: ${(await res.text()).slice(0, 300)}`;
    ledger.push(entry);
    writeFileSync(LEDGER, JSON.stringify(ledger, null, 2));
    console.error(`✗ ${job.id}#${attempt}: ${entry.note}`);
    if ([401, 402, 403, 429].includes(res.status)) throw new Error(entry.note);
    return;
  }
  const dir = join(OUT, job.id);
  mkdirSync(dir, { recursive: true });
  let n = attempt;
  while (existsSync(join(dir, `${n}.${type.includes("png") ? "png" : "jpg"}`))) n++;
  const file = join(dir, `${n}.${type.includes("png") ? "png" : "jpg"}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  entry.ok = true;
  entry.file = file.replace(/\\/g, "/");
  ledger.push(entry);
  writeFileSync(LEDGER, JSON.stringify(ledger, null, 2));
  console.log(`✓ ${job.id} → ${entry.file} (ref: ${ref ?? "none"})`);
}

const HF_SPACE = "https://black-forest-labs-flux-1-schnell.hf.space/gradio_api";

/** Free FLUX.1-schnell Space (Gradio queue API): submit, then read the completion event. */
async function generateHf(job: ImageJob, attempt: number, ledger: LedgerEntry[]): Promise<void> {
  const [width, height] = DIMENSIONS[job.aspect];
  const entry: LedgerEntry = { at: new Date().toISOString(), provider: "hf", job: job.id, model: "FLUX.1-schnell", size: `${width}x${height}`, ok: false, promptTokens: 0, outputTokens: 0, costUsd: 0 };
  const fail = (note: string) => {
    entry.note = note;
    ledger.push(entry);
    writeFileSync(LEDGER, JSON.stringify(ledger, null, 2));
    console.error(`✗ ${job.id}#${attempt}: ${note}`);
  };
  const submit = await fetch(`${HF_SPACE}/call/infer`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: [job.prompt, attempt * 101, false, width, height, 4] }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!submit.ok) return fail(`submit ${submit.status}`);
  const { event_id } = (await submit.json()) as { event_id: string };
  const stream = await (await fetch(`${HF_SPACE}/call/infer/${event_id}`, { signal: AbortSignal.timeout(300_000) })).text();
  const done = stream.split("event: complete")[1];
  if (!done) return fail(`no result: ${stream.slice(-200)}`);
  const url = /"url":\s*"([^"]+)"/.exec(done)?.[1];
  if (!url) return fail("no image url");
  const img = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!img.ok) return fail(`download ${img.status}`);
  const dir = join(OUT, job.id);
  mkdirSync(dir, { recursive: true });
  let n = attempt;
  while (existsSync(join(dir, `${n}.webp`))) n++;
  const file = join(dir, `${n}.webp`);
  writeFileSync(file, Buffer.from(await img.arrayBuffer()));
  entry.ok = true;
  entry.file = file.replace(/\\/g, "/");
  ledger.push(entry);
  writeFileSync(LEDGER, JSON.stringify(ledger, null, 2));
  console.log(`✓ ${job.id} → ${entry.file} (FLUX.1-schnell, free)`);
}

async function main() {
  const [target = "", ...flags] = process.argv.slice(2);
  const provider = flags.find((f) => f.startsWith("--provider="))?.slice(11) ?? "pollinations";
  POLLINATIONS_MODEL = flags.find((f) => f.startsWith("--model="))?.slice(8) ?? POLLINATIONS_MODEL;
  const keyName = provider === "gemini" ? "GEMINI_API_KEY" : "POLLINATIONS_API_KEY";
  if (provider !== "hf" && !process.env[keyName]) throw new Error(`${keyName} is not set in .env.local`);
  const n = Number(flags.find((f) => f.startsWith("--n="))?.slice(4) ?? 1);
  mkdirSync(OUT, { recursive: true });
  const ledger = readLedger();
  const jobs =
    target === "all" ? JOBS : target === "pending" ? JOBS.filter((j) => !existsSync(join(OUT, j.id))) : JOBS.filter((j) => target.split(",").includes(j.id));
  if (provider === "pollinations") for (const j of jobs) if (!j.refs.some((r) => r.startsWith("public/"))) console.warn(`! ${j.id}: no public reference — text-only generation`);
  if (!jobs.length) throw new Error(`No job matches "${target}". Known: ${JOBS.map((j) => j.id).join(", ")}`);
  for (const job of jobs) {
    for (const ref of job.refs) if (!existsSync(ref)) throw new Error(`${job.id}: missing reference ${ref}`);
    for (let i = 1; i <= n; i++) await (provider === "gemini" ? generate(job, i, ledger) : provider === "hf" ? generateHf(job, i, ledger) : generatePollinations(job, i, ledger));
  }
  console.log(`Total spent: $${spent(ledger).toFixed(3)} of $${BUDGET_USD} (${ledger.filter((e) => e.ok).length} images).`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
