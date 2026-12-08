import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "./session";
import type { OtpFailure } from "./otp";

export const NO_STORE = { "Cache-Control": "no-store" } as const;

export function failureResponse(f: OtpFailure): NextResponse {
  return NextResponse.json(
    { error: f.error, ...(f.retryAfter ? { retryAfter: f.retryAfter } : {}), reason: f.reason },
    { status: f.status, headers: { ...NO_STORE, ...(f.retryAfter ? { "Retry-After": String(f.retryAfter) } : {}) } }
  );
}

export const UNAUTHORIZED = () =>
  NextResponse.json({ error: "برای این کار وارد حساب خود شوید." }, { status: 401, headers: NO_STORE });

export async function currentSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}
