// Fixed-window rate limiter keyed by client IP + route bucket.
// In-memory: correct for a single server instance. Swap the store for Redis/Upstash
// before running more than one instance (Stage 1.8 / 8.3).
import { NextResponse } from "next/server";

interface Window {
  count: number;
  resetAt: number;
}

const store = new Map<string, Window>();
let lastSweep = Date.now();

export interface RateLimitOptions {
  /** bucket name, e.g. "search" — limits are tracked per bucket */
  bucket: string;
  /** max requests per window */
  limit: number;
  /** window length in ms */
  windowMs: number;
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "local";
}

/** Returns null when allowed, or a 429 response to return immediately. */
export function rateLimit(req: Request, opts: RateLimitOptions): NextResponse | null {
  const now = Date.now();
  if (now - lastSweep > 60_000) {
    for (const [k, w] of store) if (w.resetAt <= now) store.delete(k);
    lastSweep = now;
  }
  const key = `${opts.bucket}:${clientIp(req)}`;
  const w = store.get(key);
  if (!w || w.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + opts.windowMs });
    return null;
  }
  w.count += 1;
  if (w.count <= opts.limit) return null;
  const retryAfter = Math.max(1, Math.ceil((w.resetAt - now) / 1000));
  return NextResponse.json(
    { error: "تعداد درخواست‌ها زیاد است؛ چند لحظه بعد دوباره امتحان کنید." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } }
  );
}

/**
 * Same fixed window, keyed by an arbitrary string (e.g. a phone number) instead of the client IP.
 * Returns null when allowed, or the seconds until the window resets. In-memory like the rest of this
 * module: DB-backed caps (see src/lib/auth/otp.ts) back it up across processes.
 */
export function rateLimitKey(bucket: string, key: string, limit: number, windowMs: number): number | null {
  const now = Date.now();
  const k = `${bucket}#${key}`;
  const w = store.get(k);
  if (!w || w.resetAt <= now) {
    store.set(k, { count: 1, resetAt: now + windowMs });
    return null;
  }
  w.count += 1;
  if (w.count <= limit) return null;
  return Math.max(1, Math.ceil((w.resetAt - now) / 1000));
}

/** test helper */
export function __resetRateLimits(): void {
  store.clear();
}
