// POST { phone, code } -> signs the customer in (new session token every time).
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clientIp } from "@/lib/rate-limit";
import { csrfGuard } from "@/lib/auth/request-guard";
import { normalizeIranMobile, toAsciiDigits } from "@/lib/auth/phone";
import { verifyOtp } from "@/lib/auth/otp";
import { attachSessionCookie, createSession, destroySession } from "@/lib/auth/session";
import { NO_STORE, currentSessionToken, failureResponse } from "@/lib/auth/http";

export const dynamic = "force-dynamic";

const body = z.object({ phone: z.string().max(40), code: z.string().max(20) });
const BAD = () => NextResponse.json({ error: "کد واردشده نادرست یا منقضی شده است." }, { status: 400, headers: NO_STORE });

export async function POST(req: NextRequest) {
  const blocked = csrfGuard(req);
  if (blocked) return blocked;
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return BAD();
  const phone = normalizeIranMobile(parsed.data.phone);
  const code = toAsciiDigits(parsed.data.code).replace(/\s/g, "");
  if (!phone || !/^\d{6}$/.test(code)) return BAD();
  try {
    const r = await verifyOtp(phone, code, clientIp(req));
    if (!r.ok) return failureResponse(r);
    // never adopt a token the client already holds: drop it and mint a fresh one
    await destroySession(await currentSessionToken());
    const s = await createSession(r.customerId);
    return attachSessionCookie(NextResponse.json({ ok: true }, { headers: NO_STORE }), s.token, s.expiresAt);
  } catch (err) {
    console.error("auth otp verify error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "ورود با خطا روبه‌رو شد؛ لطفاً دوباره تلاش کنید." }, { status: 500, headers: NO_STORE });
  }
}
