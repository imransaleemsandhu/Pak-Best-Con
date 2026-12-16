import "server-only";
import type { z } from "zod";
import type { EnquiryStatus, EnquiryType, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { enquirySchema } from "@/lib/validation/commerce";
import type { SourcingDetails, SourcingRequestData } from "@/lib/validation/sourcing";
import type { ProductIdeaData, ProductIdeaDetails } from "@/lib/validation/product-idea";
import type { CheckedAttachment } from "@/lib/storage/attachments";
import { ideaKindLabel } from "@/config/product-idea";
import { countryName } from "@/lib/customs/countries";
import { requirementLabel } from "@/config/services";
import { audit } from "@/services/audit";

export async function createEnquiry(input: z.output<typeof enquirySchema>, userId: string | null) {
  if (input.website) throw new AppError("VALIDATION", "Invalid submission."); // honeypot
  if (input.productId && !(await db.product.count({ where: { id: input.productId } }))) delete input.productId;
  if (input.divisionId && !(await db.businessDivision.count({ where: { id: input.divisionId } }))) delete input.divisionId;
  return db.enquiry.create({
    data: {
      type: input.type,
      channel: "WEB_FORM",
      name: input.name,
      email: input.email ?? null,
      phone: input.phone ?? null,
      company: input.company ?? null,
      subject: input.subject ?? null,
      message: input.message,
      quantity: input.quantity ?? null,
      productId: input.productId ?? null,
      divisionId: input.divisionId ?? null,
      userId,
    },
    select: { id: true },
  });
}

/** "Tell us what you need": stored as a SOURCING enquiry with its structured fields in `details`. */
export async function createSourcingRequest(input: SourcingRequestData, userId: string | null) {
  if (input.website) throw new AppError("VALIDATION", "Invalid submission."); // honeypot
  const details: SourcingDetails = {
    need: input.need,
    destinationCountry: input.destinationCountry,
    ...(input.quantity && { quantity: input.quantity }),
    ...(input.budget && { budget: input.budget }),
    ...(input.service && { service: input.service }),
  };
  return db.enquiry.create({
    data: {
      type: "SOURCING",
      channel: "WEB_FORM",
      name: input.name,
      email: input.email ?? null,
      phone: input.phone ?? null,
      company: input.company ?? null,
      subject: `${requirementLabel(input.need)} for ${countryName(input.destinationCountry)}`.slice(0, 160),
      message: input.description,
      details,
      userId,
    },
    select: { id: true },
  });
}

/**
 * "Submit your product idea / sample": a PRODUCT_IDEA enquiry plus its confidential files, written together so a
 * submission never exists without the files the sender attached.
 */
export async function createProductIdea(input: ProductIdeaData, files: CheckedAttachment[], userId: string | null) {
  if (input.website) throw new AppError("VALIDATION", "Invalid submission."); // honeypot
  const details: ProductIdeaDetails = {
    idea: true,
    kind: input.kind,
    country: input.country,
    ...(input.quantity && { quantity: input.quantity }),
    ...(input.targetPrice && { targetPrice: input.targetPrice }),
    ndaRequested: input.ndaRequested,
    physicalSample: input.physicalSample,
  };
  return db.enquiry.create({
    data: {
      type: "PRODUCT_IDEA",
      channel: "WEB_FORM",
      name: input.name,
      email: input.email ?? null,
      phone: input.phone ?? null,
      company: input.company ?? null,
      subject: `${input.ndaRequested ? "[NDA] " : ""}${input.title} — ${ideaKindLabel(input.kind).toLowerCase()} from ${countryName(input.country)}`.slice(0, 160),
      message: input.description,
      details,
      userId,
      attachments: { create: files.map((f) => ({ fileName: f.fileName, mimeType: f.mimeType, bytes: f.bytes, sha256: f.sha256, data: new Uint8Array(f.data) })) },
    },
    select: { id: true },
  });
}

/** One confidential attachment for the guarded admin download route. */
export async function getEnquiryAttachment(id: string) {
  return db.enquiryAttachment.findUnique({ where: { id }, select: { id: true, enquiryId: true, fileName: true, mimeType: true, bytes: true, data: true } });
}

/** Record a WhatsApp click-to-chat intent so the team can follow up. No message is sent by us. */
export async function recordWhatsAppEnquiry(params: {
  type: EnquiryType;
  message: string;
  productId?: string;
  orderNumber?: string;
  userId: string | null;
}) {
  const productId = params.productId && (await db.product.count({ where: { id: params.productId } })) ? params.productId : null;
  await db.enquiry.create({
    data: {
      type: params.type,
      channel: "WHATSAPP",
      message: params.message.slice(0, 3000),
      productId,
      orderNumber: params.orderNumber?.slice(0, 40) ?? null,
      userId: params.userId,
      subject: "WhatsApp chat opened from website",
    },
  });
}

export const ENQUIRY_STATUSES: EnquiryStatus[] = ["NEW", "CONTACTED", "QUOTED", "CONVERTED", "CLOSED"];

export async function listEnquiries(f: { status?: EnquiryStatus; type?: EnquiryType; q?: string; page?: number }) {
  const where: Prisma.EnquiryWhereInput = {};
  if (f.status) where.status = f.status;
  if (f.type) where.type = f.type;
  if (f.q?.trim()) {
    const c = { contains: f.q.trim(), mode: "insensitive" as const };
    where.OR = [{ name: c }, { email: c }, { phone: c }, { message: c }, { company: c }, { orderNumber: c }];
  }
  const pageSize = 20;
  const total = await db.enquiry.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(f.page ?? 1, 1), pageCount);
  const items = await db.enquiry.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: {
      product: { select: { name: true, slug: true } },
      division: { select: { shortName: true } },
      attachments: { select: { id: true, fileName: true, mimeType: true, bytes: true }, orderBy: { createdAt: "asc" } },
    },
  });
  return { items, total, page, pageCount };
}

export async function updateEnquiry(id: string, actorId: string, data: { status?: EnquiryStatus; internalNotes?: string | null }) {
  const existing = await db.enquiry.findUnique({ where: { id }, select: { status: true } });
  if (!existing) throw new AppError("NOT_FOUND", "Enquiry not found.");
  await db.enquiry.update({ where: { id }, data });
  await audit(actorId, "enquiry.update", "Enquiry", id, { from: existing.status, ...data });
}
