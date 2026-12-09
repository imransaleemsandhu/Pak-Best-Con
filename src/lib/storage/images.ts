import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { AppError } from "@/lib/errors";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_DIMENSION = 2400;
const MAX_INPUT_PIXELS = 4000 * 4000;

export type ImageKind = "jpeg" | "png" | "webp" | "avif";

/** Detect the real file type from its leading bytes (file signature), ignoring the declared MIME type. */
export function sniffImageType(buf: Buffer): ImageKind | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (buf.toString("ascii", 4, 8) === "ftyp" && /^(avif|avis)$/.test(buf.toString("ascii", 8, 12))) return "avif";
  return null;
}

export interface ProcessedImage {
  key: string;
  body: Buffer;
  contentType: "image/webp";
  width: number;
  height: number;
  bytes: number;
}

/**
 * Validate and normalise an uploaded image:
 * size limit → signature check → full decode (rejects corrupt/polyglot files) → resize → re-encode as WebP
 * (strips EXIF/GPS metadata). The storage key is random; the client's filename is never used as a path.
 */
export async function processUpload(buf: Buffer, folder: "products" | "categories" | "content"): Promise<ProcessedImage> {
  if (buf.length === 0) throw new AppError("VALIDATION", "The file is empty.");
  if (buf.length > MAX_UPLOAD_BYTES) throw new AppError("VALIDATION", "Images must be 5 MB or smaller.");
  if (!sniffImageType(buf)) throw new AppError("VALIDATION", "Only JPEG, PNG, WebP or AVIF images are allowed.");
  try {
    const pipeline = sharp(buf, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" }).rotate();
    const out = await pipeline
      .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer({ resolveWithObject: true });
    const now = new Date();
    const key = `${folder}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.webp`;
    return { key, body: out.data, contentType: "image/webp", width: out.info.width, height: out.info.height, bytes: out.data.length };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("VALIDATION", "The image could not be read. Please upload a valid image file.");
  }
}
