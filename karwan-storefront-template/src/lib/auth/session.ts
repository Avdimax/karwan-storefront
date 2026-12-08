// Customer sessions: the cookie carries a random 32-byte token, the database only HMAC(token).
// SameSite=Lax (not Strict) so the session survives the top-level redirect back from ZarinPal.
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hmac, randomToken } from "./crypto";

export const SESSION_COOKIE = "karwan_session";
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const TOUCH_AFTER_MS = 5 * 60_000;

export const hashToken = (token: string): string => hmac("session", token);

export function sessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  };
}

/** Always a NEW token (login never reuses or accepts a pre-existing one: no session fixation). */
export async function createSession(customerId: number) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.customerSession.create({ data: { tokenHash: hashToken(token), customerId, expiresAt } });
  return { token, expiresAt };
}

export function attachSessionCookie(res: NextResponse, token: string, expiresAt: Date): NextResponse {
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
  return res;
}

export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(new Date(0)), maxAge: 0 });
  return res;
}

export async function destroySession(token: string | undefined): Promise<void> {
  if (!token) return;
  await db.customerSession.deleteMany({ where: { tokenHash: hashToken(token) } });
}

export interface CurrentCustomer {
  id: number;
  phone: string;
  name: string | null;
  email: string | null;
  sessionExpiresAt: Date;
  /** true when this call slid the session forward (route handlers may then refresh the cookie) */
  touched: boolean;
}

/** The signed-in customer for this request, or null. Safe in server components and route handlers. */
export async function getCurrentCustomer(): Promise<CurrentCustomer | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length < 20 || token.length > 128) return null;
  const now = Date.now();
  const s = await db.customerSession.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, expiresAt: true, lastSeenAt: true, customer: { select: { id: true, phone: true, name: true, email: true } } },
  });
  if (!s) return null;
  if (s.expiresAt.getTime() <= now) {
    await db.customerSession.deleteMany({ where: { id: s.id } }).catch(() => {});
    return null;
  }
  let expiresAt = s.expiresAt;
  let touched = false;
  if (now - s.lastSeenAt.getTime() > TOUCH_AFTER_MS) {
    expiresAt = new Date(now + SESSION_TTL_MS);
    touched = true;
    await db.customerSession.update({ where: { id: s.id }, data: { lastSeenAt: new Date(now), expiresAt } }).catch(() => {});
  }
  return { ...s.customer, sessionExpiresAt: expiresAt, touched };
}
