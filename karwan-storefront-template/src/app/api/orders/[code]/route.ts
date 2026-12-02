// Legacy per-code endpoint: now requires ?email= and reveals nothing otherwise.
import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { NOT_FOUND_FA, findOrderByCodeAndEmail, publicItems } from "../_lookup";

export const dynamic = "force-dynamic";

const FLOW = ["PENDING_PAYMENT", "PAID", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const limited = rateLimit(req, { bucket: "orders-get", limit: 30, windowMs: 10 * 60_000 });
  if (limited) return limited;
  try {
    const { code } = await ctx.params;
    const email = req.nextUrl.searchParams.get("email") ?? "";
    const order = email ? await findOrderByCodeAndEmail(code, email) : null;
    if (!order) return NextResponse.json({ error: NOT_FOUND_FA }, { status: 404 });
    return NextResponse.json({
      code: order.code,
      status: order.status,
      stage: FLOW.indexOf(order.status as (typeof FLOW)[number]),
      stages: FLOW,
      cancelled: order.status === "CANCELLED",
      receiver: order.receiver,
      city: order.city,
      items: publicItems(order.itemsJson),
      landedUsd: order.landedUsd,
      totalIrr: order.totalIrr,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    });
  } catch (err) {
    console.error("orders [code] error:", err);
    return NextResponse.json({ error: "دریافت سفارش با خطا روبه‌رو شد." }, { status: 500 });
  }
}
