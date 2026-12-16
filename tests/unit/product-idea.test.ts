import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { checkIdeaAttachments, safeFileName, sniffAttachmentType } from "@/lib/storage/attachments";
import { productIdeaSchema } from "@/lib/validation/product-idea";

const valid = {
  kind: "drawing",
  title: "Folding step stool",
  description: "Aluminium folding stool, 2 steps, 150 kg load, anodised finish.",
  country: "DE",
  name: "Idea Sender",
  email: "idea@example.com",
};

const png = () => sharp({ create: { width: 8, height: 8, channels: 3, background: "#d9480f" } }).png().toBuffer();
const pdf = Buffer.from("%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n");

describe("productIdeaSchema", () => {
  it("accepts a complete submission with an international phone", () => {
    const r = productIdeaSchema.safeParse({ ...valid, email: "", phone: "+47 22 12 34 56", quantity: "1,000 pieces" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toMatchObject({ ndaRequested: false, physicalSample: false, email: undefined });
  });
  it("requires the kind, a description and a known country", () => {
    const r = productIdeaSchema.safeParse({ ...valid, kind: "x", description: "short", country: "ZZ" });
    expect(r.success).toBe(false);
    const paths = r.error!.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(["kind", "description", "country"]));
  });
  it("needs an e-mail address when an NDA is requested", () => {
    const r = productIdeaSchema.safeParse({ ...valid, email: "", phone: "+41 44 123 45 67", ndaRequested: true });
    expect(r.success).toBe(false);
    expect(r.error!.issues[0]!.message).toMatch(/NDA by e-mail/);
  });
  it("rejects a filled honeypot", () => {
    expect(productIdeaSchema.safeParse({ ...valid, website: "spam" }).success).toBe(false);
  });
});

describe("idea attachments", () => {
  it("detects the real type from the file signature", async () => {
    expect(sniffAttachmentType(await png())).toBe("image/png");
    expect(sniffAttachmentType(pdf)).toBe("application/pdf");
    expect(sniffAttachmentType(Buffer.from("<html><script>alert(1)</script></html>"))).toBeNull();
  });
  it("keeps a safe display name with the real extension", () => {
    expect(safeFileName("../../etc/pass wd.exe", "application/pdf")).toBe("etcpass wd.pdf");
    expect(safeFileName('a"b<c>.png', "image/png")).toBe("abc.png");
    expect(safeFileName("....", "image/jpeg")).toBe("attachment.jpg");
  });
  it("accepts images and PDFs and records size and checksum", async () => {
    const files = await checkIdeaAttachments([
      { name: "front.png", buf: await png() },
      { name: "drawing.pdf", buf: pdf },
    ]);
    expect(files.map((f) => f.mimeType)).toEqual(["image/png", "application/pdf"]);
    expect(files[1]!.sha256).toMatch(/^[a-f0-9]{64}$/);
  });
  it("rejects disguised, damaged, too many and too large files", async () => {
    await expect(checkIdeaAttachments([{ name: "x.png", buf: Buffer.from("MZ not an image at all") }])).rejects.toThrow(/Only JPEG/);
    const broken = Buffer.concat([(await png()).subarray(0, 40)]);
    await expect(checkIdeaAttachments([{ name: "x.png", buf: broken }])).rejects.toThrow(/could not be read/);
    await expect(checkIdeaAttachments([{ name: "x.pdf", buf: Buffer.from("%PDF-1.4 truncated") }])).rejects.toThrow(/damaged/);
    const four = await Promise.all([1, 2, 3, 4].map(async () => ({ name: "a.png", buf: await png() })));
    await expect(checkIdeaAttachments(four)).rejects.toThrow(/up to 3/);
    await expect(checkIdeaAttachments([{ name: "big.pdf", buf: Buffer.alloc(4 * 1024 * 1024 + 1) }])).rejects.toThrow(/4 MB/);
  });
});
