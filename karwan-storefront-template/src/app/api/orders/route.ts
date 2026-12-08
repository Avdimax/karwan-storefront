// Orders API — POST creates an order priced entirely server-side;
// GET returns ONE order, only when both code and email match.
import { randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { csrfGuard } from "@/lib/auth/request-guard";
import { buildQuote, quoteLineSchema } from "@/lib/quote";
import { buildPublicTracking } from "@/lib/orders/public";
import { paymentsAvailable } from "@/lib/payments/zarinpal";
import { getCurrentCustomer } from "@/lib/auth/session";
import { NOT_FOUND_FA, findOrderByCodeAndEmail, findOrderForCustomer, publicItems, publicPayment } from "./_lookup";

export const dynamic = "force-dynamic";

const orderSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z.string().trim().max(20).optional(),
  receiver: z.string().trim().min(2).max(100),
  address: z.string().trim().min(6).max(500),
  city: z.string().trim().min(2).max(60),
  postalCode: z.string().trim().max(12).optional(),
  notes: z.string().trim().max(500).optional(),
  items: z.array(quoteLineSchema).min(1).max(30),
});

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function orderCode(): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `KRW-${s}`;
}

export async function POST(req: NextRequest) {
  const blocked = csrfGuard(req); // cross-site requests must not act with a signed-in visitor's session
  if (blocked) return blocked;
  const limited = rateLimit(req, { bucket: "orders-post", limit: 10, windowMs: 10 * 60_000 });
  if (limited) return limited;
  try {
    const parsed = orderSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "اطلاعات سفارش کامل یا معتبر نیست؛ ایمیل، نام گیرنده، شهر و نشانی را بررسی کنید." },
        { status: 400 }
      );
    }
    const d = parsed.data;

    // owner comes from the session cookie only; the request body has no customerId field
    const customer = await getCurrentCustomer().catch(() => null);

    const quote = await buildQuote(d.items);
    if (!quote.ok) {
      const bad = quote.lines.find((l) => !l.ok);
      return NextResponse.json(
        {
          error: bad?.messageFa ?? "برخی کالاهای سبد قابل سفارش نیستند.",
          code: bad?.issue,
          item: bad ? `${bad.store}:${bad.externalId}` : undefined,
        },
        { status: 422 }
      );
    }

    const snapshot = JSON.stringify(
      quote.lines.map((l) => ({
        store: l.store,
        externalId: l.externalId,
        title: l.title,
        titleFa: l.titleFa,
        image: l.image,
        qty: l.qty,
        unitUsd: l.unitUsd,
        unitLandedUsd: l.unitLandedUsd,
      }))
    );

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const order = await db.order.create({
          data: {
            code: orderCode(),
            email: d.email,
            phone: d.phone || null,
            receiver: d.receiver,
            address: d.address,
            city: d.city,
            postalCode: d.postalCode || null,
            notes: d.notes || null,
            itemsJson: snapshot,
            subtotalUsd: quote.subtotalUsd,
            landedUsd: quote.landedUsd,
            totalIrr: quote.totalIrr,
            fxAtOrder: quote.fx.usdIrr,
            status: "PENDING_PAYMENT",
            customerId: customer?.id ?? null,
          },
        });
        return NextResponse.json({
          ok: true,
          code: order.code,
          subtotalUsd: quote.subtotalUsd,
          landedUsd: quote.landedUsd,
          totalIrr: quote.totalIrr,
          totalToman: quote.totalToman,
          fxAtOrder: quote.fx.usdIrr,
          status: order.status,
          paymentsAvailable: paymentsAvailable(),
        });
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") continue;
        throw e;
      }
    }
    throw new Error("order code collision limit reached");
  } catch (err) {
    console.error("orders POST error:", err);
    return NextResponse.json({ error: "ثبت سفارش با خطا روبه‌رو شد؛ لطفاً دوباره تلاش کنید." }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const limited = rateLimit(req, { bucket: "orders-get", limit: 30, windowMs: 10 * 60_000 });
  if (limited) return limited;
  try {
    const code = req.nextUrl.searchParams.get("code") ?? "";
    const email = req.nextUrl.searchParams.get("email") ?? "";
    if (!code.trim()) {
      return NextResponse.json({ error: "کد سفارش و ایمیل هر دو لازم است." }, { status: 400 });
    }
    let order;
    if (email.trim()) {
      order = await findOrderByCodeAndEmail(code, email);
    } else {
      const me = await getCurrentCustomer().catch(() => null);
      if (!me) return NextResponse.json({ error: "کد سفارش و ایمیل هر دو لازم است." }, { status: 400 });
      order = await findOrderForCustomer(code, me.id);
    }
    if (!order) return NextResponse.json({ error: NOT_FOUND_FA }, { status: 404 });

    return NextResponse.json({
      code: order.code,
      ...buildPublicTracking(order),
      ...publicPayment(order),
      receiver: order.receiver,
      city: order.city,
      items: publicItems(order.itemsJson),
      subtotalUsd: order.subtotalUsd,
      landedUsd: order.landedUsd,
      totalIrr: order.totalIrr,
      fxAtOrder: order.fxAtOrder,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    });
  } catch (err) {
    console.error("orders GET error:", err);
    return NextResponse.json({ error: "دریافت سفارش با خطا روبه‌رو شد." }, { status: 500 });
  }
}
