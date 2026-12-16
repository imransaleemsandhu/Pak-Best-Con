import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

/** "Submit your product idea / sample" against the test database (TEST_DATABASE_URL). */
const hasDb = Boolean(process.env.DATABASE_URL);
const tag = randomUUID().slice(0, 8);

describe.skipIf(!hasDb)("product idea submissions", async () => {
  const { db } = await import("@/lib/db");
  const { createProductIdea, getEnquiryAttachment, listEnquiries } = await import("@/services/enquiries");
  const { productIdeaSchema } = await import("@/lib/validation/product-idea");
  const ids: string[] = [];

  afterAll(async () => {
    await db.enquiry.deleteMany({ where: { id: { in: ids } } });
  });

  const input = productIdeaSchema.parse({
    kind: "sample",
    title: `Idea ${tag}`,
    description: "A reproduction of our leather card holder with a new stitch pattern.",
    country: "NO",
    ndaRequested: true,
    physicalSample: true,
    name: "Integration Sender",
    email: `idea-${tag}@example.com`,
  });
  const file = { fileName: "holder.pdf", mimeType: "application/pdf" as const, bytes: 9, sha256: "0".repeat(64), data: Buffer.from("%PDF-1.4\n") };

  it("stores the enquiry, its details and the confidential file together", async () => {
    const { id } = await createProductIdea(input, [file], null);
    ids.push(id);
    const row = await db.enquiry.findUniqueOrThrow({ where: { id }, include: { attachments: true } });
    expect(row.type).toBe("PRODUCT_IDEA");
    expect(row.subject).toMatch(/^\[NDA\] Idea .* from Norway$/);
    expect(row.details).toMatchObject({ idea: true, kind: "sample", country: "NO", ndaRequested: true, physicalSample: true });
    expect(row.attachments).toHaveLength(1);
    const stored = await getEnquiryAttachment(row.attachments[0]!.id);
    expect(Buffer.from(stored!.data).toString()).toBe("%PDF-1.4\n");

    // The admin list returns file metadata only, never the file bytes.
    const list = await listEnquiries({ type: "PRODUCT_IDEA", q: `idea-${tag}` });
    expect(list.items[0]!.attachments[0]).toEqual({ id: stored!.id, fileName: "holder.pdf", mimeType: "application/pdf", bytes: 9 });
  });

  it("deletes the files with their enquiry", async () => {
    const { id } = await createProductIdea(input, [file], null);
    await db.enquiry.delete({ where: { id } });
    expect(await db.enquiryAttachment.count({ where: { enquiryId: id } })).toBe(0);
  });

  it("keeps the attachment table locked down (RLS on, size checked)", async () => {
    const [t] = await db.$queryRaw<{ rls: boolean }[]>`SELECT relrowsecurity AS rls FROM pg_class WHERE relname = 'EnquiryAttachment'`;
    expect(t!.rls).toBe(true);
    const { id } = await createProductIdea(input, [], null);
    ids.push(id);
    await expect(db.enquiryAttachment.create({ data: { enquiryId: id, fileName: "x.pdf", mimeType: "application/pdf", bytes: 0, sha256: "x", data: new Uint8Array() } })).rejects.toThrow();
  });

  it("rejects the honeypot", async () => {
    await expect(createProductIdea({ ...input, website: "x" }, [], null)).rejects.toThrow(/Invalid submission/);
  });
});
