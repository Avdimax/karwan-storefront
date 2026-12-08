// GET -> the signed-in customer's orders, newest first. The ONLY filter source is the session's customerId.
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentCustomer } from "@/lib/auth/session";
import { NO_STORE, UNAUTHORIZED } from "@/lib/auth/http";
import { publicItems } from "@/app/api/orders/_lookup";
import { statusLabelFa } from "@/lib/orders/lifecycle";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const me = await getCurrentCustomer();
    if (!me) return UNAUTHORIZED();
    const orders = await db.order.findMany({
      where: { customerId: me.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 100,
      select: { code: true, status: true, itemsJson: true, totalIrr: true, createdAt: true },
    });
    return NextResponse.json(
      {
        orders: orders.map((o) => ({
          code: o.code,
          status: o.status,
          statusLabel: statusLabelFa(o.status),
          items: publicItems(o.itemsJson),
          totalIrr: o.totalIrr,
          createdAt: o.createdAt,
        })),
      },
      { headers: NO_STORE }
    );
  } catch (err) {
    console.error("account orders error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "دریافت سفارش‌ها با خطا روبه‌رو شد." }, { status: 500, headers: NO_STORE });
  }
}
