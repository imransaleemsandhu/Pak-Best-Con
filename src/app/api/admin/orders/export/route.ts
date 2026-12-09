import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { can } from "@/lib/permissions";
import { dateOf, enumOf, one, type SP } from "@/features/admin/params";
import { exportOrdersCsv } from "@/services/orders/orders";
import { audit } from "@/services/audit";
import { ORDER_STATUS_LABEL } from "@/services/orders/status";
import type { OrderStatus } from "@/generated/prisma/enums";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAdminSession();
  if (!user || !can(user.role, "orders:read")) return NextResponse.json({ error: "Not authorised" }, { status: 403 });
  const sp: SP = Object.fromEntries(req.nextUrl.searchParams.entries());
  const csv = await exportOrdersCsv({ q: one(sp, "q"), status: enumOf(sp, "status", Object.keys(ORDER_STATUS_LABEL) as OrderStatus[]), from: dateOf(sp, "from"), to: dateOf(sp, "to", true) });
  await audit(user.id, "order.export", "Order", null, { filters: sp });
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pakbestcon-orders-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
