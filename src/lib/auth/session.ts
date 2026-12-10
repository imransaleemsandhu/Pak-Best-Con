import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { db } from "@/lib/db";
import type { Role, SessionKind } from "@/generated/prisma/enums";
import { generateToken, hashToken } from "./tokens";

export const SESSION_COOKIES: Record<SessionKind, string> = {
  CUSTOMER: "pbc_session",
  ADMIN: "pbc_admin",
};

const LIFETIME_MS: Record<SessionKind, number> = {
  CUSTOMER: 30 * 24 * 60 * 60 * 1000,
  ADMIN: 8 * 60 * 60 * 1000,
};

/** Refresh a customer session when less than this remains (sliding expiry). */
const REFRESH_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  sessionId: string;
}

function cookieOptions(expires: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  };
}

export async function clientMeta(): Promise<{ ip: string; userAgent: string }> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return { ip, userAgent: (h.get("user-agent") ?? "").slice(0, 300) };
}

export async function createSession(userId: string, kind: SessionKind): Promise<void> {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + LIFETIME_MS[kind]);
  const { ip, userAgent } = await clientMeta();
  await db.session.create({
    data: { tokenHash: hashToken(token), userId, kind, expiresAt, ipAddress: ip, userAgent },
  });
  (await cookies()).set(SESSION_COOKIES[kind], token, cookieOptions(expiresAt));
}

async function readSession(kind: SessionKind): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIES[kind])?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: { id: true, email: true, name: true, role: true, status: true, emailVerifiedAt: true } } },
  });
  // Unverified accounts never hold a usable session (also covers sessions created before verification existed).
  if (!session || session.kind !== kind || session.expiresAt < new Date() || session.user.status !== "ACTIVE" || !session.user.emailVerifiedAt) {
    return null;
  }
  if (kind === "CUSTOMER" && session.expiresAt.getTime() - Date.now() < REFRESH_WINDOW_MS) {
    const expiresAt = new Date(Date.now() + LIFETIME_MS.CUSTOMER);
    await db.session.update({ where: { id: session.id }, data: { expiresAt, lastSeenAt: new Date() } });
    try {
      jar.set(SESSION_COOKIES.CUSTOMER, token, cookieOptions(expiresAt));
    } catch {
      // Cookies are read-only during Server Component rendering; the DB expiry is still extended.
    }
  }
  const { user } = session;
  return { id: user.id, email: user.email, name: user.name, role: user.role, sessionId: session.id };
}

/** Customer session for the current request (memoised per request). */
export const getCustomerSession = cache(() => readSession("CUSTOMER"));
/** Admin/staff session for the current request (memoised per request). */
export const getAdminSession = cache(() => readSession("ADMIN"));

export async function destroySession(kind: SessionKind): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIES[kind])?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(SESSION_COOKIES[kind]);
}

export async function revokeAllSessions(userId: string): Promise<void> {
  await db.session.deleteMany({ where: { userId } });
}
