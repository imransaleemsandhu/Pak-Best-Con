import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db, type Tx } from "@/lib/db";
import { clientMeta } from "@/lib/auth/session";

export async function audit(
  actorId: string | null,
  action: string,
  entity: string,
  entityId: string | null,
  details?: Prisma.InputJsonValue,
  tx: Tx | typeof db = db,
): Promise<void> {
  let ipAddress: string | undefined;
  try {
    ipAddress = (await clientMeta()).ip;
  } catch {
    ipAddress = undefined; // outside a request (scripts/tests)
  }
  await tx.auditLog.create({ data: { actorId, action, entity, entityId, details, ipAddress } });
}
