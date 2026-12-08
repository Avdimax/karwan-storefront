// Admin session auth. The raw ADMIN_TOKEN is only ever compared at login; the cookie holds
// "<expiresAtMs>.<hmac>" where hmac = HMAC-SHA256(ADMIN_TOKEN, "karwan-admin:" + expiresAtMs).
// Rotating ADMIN_TOKEN therefore invalidates every session. Node-runtime only (node:crypto).
import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "karwan_admin";
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export function adminToken(): string | undefined {
  const t = process.env.ADMIN_TOKEN?.trim();
  return t ? t : undefined;
}

export function adminEnabled(): boolean {
  return adminToken() !== undefined;
}

function safeEq(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Constant-time token check (hashes both sides so length does not leak). */
export function tokenMatches(candidate: string): boolean {
  const expected = adminToken();
  if (!expected) return false;
  const h = (v: string) => createHmac("sha256", "karwan-admin-cmp").update(v).digest("hex");
  return safeEq(h(candidate), h(expected));
}

function sign(expiresAt: number, secret: string): string {
  return createHmac("sha256", secret).update(`karwan-admin:${expiresAt}`).digest("hex");
}

export function createSessionValue(now = Date.now()): string | null {
  const secret = adminToken();
  if (!secret) return null;
  const exp = now + SESSION_TTL_MS;
  return `${exp}.${sign(exp, secret)}`;
}

export function verifySessionValue(value: string | undefined | null, now = Date.now()): boolean {
  const secret = adminToken();
  if (!secret || !value) return false;
  const dot = value.indexOf(".");
  if (dot < 1) return false;
  const expStr = value.slice(0, dot);
  if (!/^\d{10,16}$/.test(expStr)) return false;
  const exp = Number(expStr);
  if (exp <= now) return false;
  return safeEq(value.slice(dot + 1), sign(exp, secret));
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  };
}
