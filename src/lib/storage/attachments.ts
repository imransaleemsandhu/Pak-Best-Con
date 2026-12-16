import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { IDEA_FILES } from "@/config/product-idea";
import { AppError } from "@/lib/errors";
import { sniffImageType } from "./images";

export type AttachmentMime = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

export interface CheckedAttachment {
  fileName: string;
  mimeType: AttachmentMime;
  bytes: number;
  sha256: string;
  data: Buffer;
}

const EXT: Record<AttachmentMime, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };

/** The real type from the file signature (the browser's MIME type and the file name are not trusted). */
export function sniffAttachmentType(buf: Buffer): AttachmentMime | null {
  if (buf.length >= 5 && buf.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";
  const img = sniffImageType(buf);
  if (img === "jpeg") return "image/jpeg";
  if (img === "png") return "image/png";
  if (img === "webp") return "image/webp";
  return null;
}

/** A display-only file name: letters, digits, spaces, dot, dash, underscore; the extension matches the real type. */
export function safeFileName(original: string, mime: AttachmentMime): string {
  const base = original
    .replace(/\.[^.]*$/, "")
    .normalize("NFKD")
    .replace(/[^\w .-]+/g, "")
    .replace(/\s+/g, " ")
    .replace(/\.{2,}/g, ".")
    .replace(/^[.\s-]+/, "")
    .trim()
    .slice(0, 80);
  return `${base || "attachment"}.${EXT[mime]}`;
}

/**
 * Check the confidential files sent with a product idea: count and total size, file signature, and a full decode
 * for images (rejects corrupt or disguised files). Files are kept unchanged so drawings keep their detail.
 */
export async function checkIdeaAttachments(files: { name: string; buf: Buffer }[]): Promise<CheckedAttachment[]> {
  if (files.length > IDEA_FILES.maxFiles) throw new AppError("VALIDATION", `Attach up to ${IDEA_FILES.maxFiles} files.`);
  const total = files.reduce((n, f) => n + f.buf.length, 0);
  if (total > IDEA_FILES.maxTotalBytes) throw new AppError("VALIDATION", "Attachments must be 4 MB or smaller in total.");
  const out: CheckedAttachment[] = [];
  for (const f of files) {
    if (f.buf.length === 0) throw new AppError("VALIDATION", `"${f.name.slice(0, 80)}" is empty.`);
    const mime = sniffAttachmentType(f.buf);
    if (!mime) throw new AppError("VALIDATION", `Only ${IDEA_FILES.label} files can be attached.`);
    if (mime === "application/pdf") {
      if (!f.buf.subarray(-1024).toString("latin1").includes("%%EOF")) throw new AppError("VALIDATION", "A PDF file appears to be damaged.");
    } else {
      try {
        await sharp(f.buf, { limitInputPixels: 8000 * 8000, failOn: "error" }).stats();
      } catch {
        throw new AppError("VALIDATION", "An image could not be read. Please attach a valid JPEG, PNG or WebP file.");
      }
    }
    out.push({ fileName: safeFileName(f.name, mime), mimeType: mime, bytes: f.buf.length, sha256: createHash("sha256").update(f.buf).digest("hex"), data: f.buf });
  }
  return out;
}
