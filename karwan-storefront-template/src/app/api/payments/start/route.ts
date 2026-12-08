// POST { code, email } -> { url } : starts a ZarinPal attempt for a PENDING_PAYMENT order.
// The amount is read from the order in the database; nothing monetary is accepted from the client.
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/rate-limit";
import { csrfGuard } from "@/lib/auth/request-guard";
import { getCurrentCustomer } from "@/lib/auth/session";
import { NOT_FOUND_FA, findOrderByCodeAndEmail, findOrderForCustomer } from "@/app/api/orders/_lookup";
import { getZarinpalConfig } from "@/lib/payments/zarinpal";
import { startPayment, callbackUrlFor } from "@/lib/payments/service";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ code: z.string().trim().min(1).max(32), email: z.string().trim().max(254).optional() });

export async function POST(req: NextRequest) {
  const blocked = csrfGuard(req); // cross-site requests must not act with a signed-in visitor's session
  if (blocked) return blocked;
  const limited = rateLimit(req, { bucket: "payments-start", limit: 10, windowMs: 10 * 60_000 });
  if (limited) return limited;
  try {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "کد سفارش و ایمیل هر دو لازم است." }, { status: 400 });
    const email = parsed.data.email?.trim() ?? "";
    const me = email ? null : await getCurrentCustomer().catch(() => null);
    if (!email && !me) return NextResponse.json({ error: "کد سفارش و ایمیل هر دو لازم است." }, { status: 400 });
    const config = getZarinpalConfig();
    if (!config) {
      return NextResponse.json(
        { error: "پرداخت آنلاین هنوز فعال نشده است؛ سفارش شما ثبت شده و با شما هماهنگ می‌کنیم." },
        { status: 503 }
      );
    }
    const order = me ? await findOrderForCustomer(parsed.data.code, me.id) : await findOrderByCodeAndEmail(parsed.data.code, email);
    if (!order) return NextResponse.json({ error: NOT_FOUND_FA }, { status: 404 });

    const r = await startPayment(order, callbackUrlFor(req), config);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json({ ok: true, url: r.url });
  } catch (err) {
    console.error("payments start error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "شروع پرداخت با خطا روبه‌رو شد." }, { status: 500 });
  }
}
