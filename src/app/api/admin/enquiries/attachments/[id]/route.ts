import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { can } from "@/lib/permissions";
import { getEnquiryAttachment } from "@/services/enquiries";
import { audit } from "@/services/audit";

export const dynamic = "force-dynamic";

/** Download a confidential product-idea file. Staff with enquiries:read only; every download is audited. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAdminSession();
  if (!user || !can(user.role, "enquiries:read")) return NextResponse.json({ error: "Not authorised" }, { status: 403 });
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const file = await getEnquiryAttachment(id);
  if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await audit(user.id, "enquiry.attachment.download", "Enquiry", file.enquiryId, { attachmentId: file.id });
  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Length": String(file.bytes),
      "Content-Disposition": `attachment; filename="${file.fileName.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
