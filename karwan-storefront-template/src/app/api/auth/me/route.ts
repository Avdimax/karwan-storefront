// GET -> { customer: null } for guests (200, so the header can poll quietly) or the masked profile.
import { NextResponse } from "next/server";
import { maskPhone } from "@/lib/auth/phone";
import { attachSessionCookie, getCurrentCustomer } from "@/lib/auth/session";
import { NO_STORE, currentSessionToken } from "@/lib/auth/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const c = await getCurrentCustomer();
    if (!c) return NextResponse.json({ customer: null }, { headers: NO_STORE });
    const res = NextResponse.json({ customer: { phoneMasked: maskPhone(c.phone), name: c.name, email: c.email } }, { headers: NO_STORE });
    // sliding session: when the session was just extended, extend the cookie too
    if (c.touched) {
      const token = await currentSessionToken();
      if (token) attachSessionCookie(res, token, c.sessionExpiresAt);
    }
    return res;
  } catch (err) {
    console.error("auth me error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ customer: null }, { headers: NO_STORE });
  }
}
