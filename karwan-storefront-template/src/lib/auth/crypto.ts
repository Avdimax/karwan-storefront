// Server-secret helpers for customer auth. Node runtime only.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getEnv } from "@/env";

const DEV_FALLBACK = "karwan-dev-only-auth-secret-do-not-use-in-production";
let warned = false;

/** Pure for testing: the secret to use, or a thrown error when production has none. */
export function resolveAuthSecret(value: string | undefined, nodeEnv: string | undefined): string {
  if (value && value.length >= 16) return value;
  if (nodeEnv === "production") {
    throw new Error("AUTH_SECRET is required in production and must be at least 16 characters (generate one with `openssl rand -hex 32`).");
  }
  if (value) console.warn("auth: AUTH_SECRET is shorter than 16 characters; using the insecure development fallback");
  else if (!warned) console.warn("auth: AUTH_SECRET is not set; using an insecure development fallback (never allowed in production)");
  warned = true;
  return DEV_FALLBACK;
}

export function authSecret(): string {
  return resolveAuthSecret(getEnv().AUTH_SECRET, process.env.NODE_ENV);
}

/** Domain-separated HMAC-SHA256 (hex). */
export function hmac(purpose: string, value: string, secret = authSecret()): string {
  return createHmac("sha256", secret).update(`${purpose}\0${value}`).digest("hex");
}

/** Constant-time string comparison (equal-length hex digests in practice). */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}
