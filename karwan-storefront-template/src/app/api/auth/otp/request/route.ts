// POST { phone } -> sends a 6-digit code by SMS. The response is identical for known and unknown phones.
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clientIp } from "@/lib/rate-limit";
import { csrfGuard } from "@/lib/auth/request-guard";
import { normalizeIranMobile } from "@/lib/auth/phone";
import { requestOtp } from "@/lib/auth/otp";
import { NO_STORE, failureResponse } from "@/lib/auth/http";

export const dynamic = "force-dynamic";

const body = z.object({ phone: z.string().max(40) });

export async function POST(req: NextRequest) {
  const blocked = csrfGuard(req);
  if (blocked) return blocked;
  const parsed = body.safeParse(await req.json().catch(() => null));
  const phone = parsed.success ? normalizeIranMobile(parsed.data.phone) : null;
  if (!phone) return NextResponse.json({ error: "شماره موبایل معتبر نیست؛ مثلاً ۰۹۱۲۳۴۵۶۷۸۹." }, { status: 400, headers: NO_STORE });
  try {
    const r = await requestOtp(phone, clientIp(req));
    if (!r.ok) return failureResponse(r);
    return NextResponse.json({ ok: true, resendIn: r.resendIn, expiresIn: r.expiresIn }, { headers: NO_STORE });
  } catch (err) {
    console.error("auth otp request error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "ارسال کد با خطا روبه‌رو شد؛ لطفاً دوباره تلاش کنید." }, { status: 500, headers: NO_STORE });
  }
}
