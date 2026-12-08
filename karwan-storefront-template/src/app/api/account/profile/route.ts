// POST { name, email } -> updates the signed-in customer's profile (empty string clears a field).
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { csrfGuard } from "@/lib/auth/request-guard";
import { getCurrentCustomer } from "@/lib/auth/session";
import { NO_STORE, UNAUTHORIZED } from "@/lib/auth/http";

export const dynamic = "force-dynamic";

const body = z.object({
  name: z.string().trim().max(100),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email().max(254)]),
});

export async function POST(req: NextRequest) {
  const blocked = csrfGuard(req);
  if (blocked) return blocked;
  try {
    const me = await getCurrentCustomer();
    if (!me) return UNAUTHORIZED();
    const parsed = body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "نام یا ایمیل واردشده معتبر نیست." }, { status: 400, headers: NO_STORE });
    const c = await db.customer.update({
      where: { id: me.id },
      data: { name: parsed.data.name || null, email: parsed.data.email || null },
      select: { name: true, email: true },
    });
    return NextResponse.json({ ok: true, name: c.name, email: c.email }, { headers: NO_STORE });
  } catch (err) {
    console.error("account profile error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "ذخیره اطلاعات با خطا روبه‌رو شد." }, { status: 500, headers: NO_STORE });
  }
}
