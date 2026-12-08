// POST { code, email } -> attaches an order to the signed-in customer, only when the order has no owner yet
// and code + email match (the same proof the guest tracking lookup needs). Other cases look identical to "not found".
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit, rateLimitKey } from "@/lib/rate-limit";
import { csrfGuard } from "@/lib/auth/request-guard";
import { getCurrentCustomer } from "@/lib/auth/session";
import { NO_STORE, UNAUTHORIZED } from "@/lib/auth/http";
import { NOT_FOUND_FA, findOrderByCodeAndEmail } from "@/app/api/orders/_lookup";

export const dynamic = "force-dynamic";

const body = z.object({ code: z.string().trim().min(1).max(32), email: z.string().trim().min(3).max(254) });

export async function POST(req: NextRequest) {
  const blocked = csrfGuard(req);
  if (blocked) return blocked;
  const limited = rateLimit(req, { bucket: "account-claim", limit: 15, windowMs: 10 * 60_000 });
  if (limited) return limited;
  try {
    const me = await getCurrentCustomer();
    if (!me) return UNAUTHORIZED();
    if (rateLimitKey("account-claim-customer", String(me.id), 15, 10 * 60_000)) {
      return NextResponse.json({ error: "تعداد درخواست‌ها زیاد است؛ چند لحظه بعد دوباره امتحان کنید." }, { status: 429, headers: NO_STORE });
    }
    const parsed = body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "کد سفارش و ایمیل هر دو لازم است." }, { status: 400, headers: NO_STORE });
    const order = await findOrderByCodeAndEmail(parsed.data.code, parsed.data.email);
    const notFound = () => NextResponse.json({ error: NOT_FOUND_FA }, { status: 404, headers: NO_STORE });
    if (!order) return notFound();
    if (order.customerId === me.id) return NextResponse.json({ ok: true, code: order.code, already: true }, { headers: NO_STORE });
    if (order.customerId !== null) return notFound(); // belongs to someone else: do not reveal that
    // conditional update: two customers racing for the same order cannot both win
    const r = await db.order.updateMany({ where: { id: order.id, customerId: null }, data: { customerId: me.id } });
    if (r.count !== 1) return notFound();
    return NextResponse.json({ ok: true, code: order.code }, { headers: NO_STORE });
  } catch (err) {
    console.error("account claim error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "ثبت سفارش در حساب با خطا روبه‌رو شد." }, { status: 500, headers: NO_STORE });
  }
}
