// Track a single order by its KRW- code.
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

const FLOW = ["PENDING_PAYMENT", "PAID", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ code: string }> }
) {
  const { code } = await ctx.params;
  const order = await db.order.findUnique({
    where: { code: code.toUpperCase().trim() },
  });
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  const stage = FLOW.indexOf(order.status as (typeof FLOW)[number]);
  return NextResponse.json({
    code: order.code,
    status: order.status,
    stage,
    stages: FLOW,
    cancelled: order.status === "CANCELLED",
    receiver: order.receiver,
    city: order.city,
    items: JSON.parse(order.itemsJson),
    landedUsd: order.landedUsd,
    totalIrr: order.totalIrr,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  });
}
