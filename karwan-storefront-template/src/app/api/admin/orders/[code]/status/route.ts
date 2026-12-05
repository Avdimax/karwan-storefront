// POST { status, note?, noteFa?, sourceOrderRef?, trackingNumber?, carrier? }
// Validates the transition with canTransition and writes the OrderEvent in the same transaction.
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/admin/guard";
import { canTransition } from "@/lib/orders/lifecycle";
import { statusChangeSchema } from "@/lib/orders/admin-schemas";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const denied = requireAdminApi(req);
  if (denied) return denied;

  const { code } = await ctx.params;
  const parsed = statusChangeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "اطلاعات ارسال‌شده معتبر نیست." }, { status: 400 });
  }
  const d = parsed.data;

  try {
    const result = await db.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { code: code.toUpperCase() } });
      if (!order) return { kind: "notfound" as const };
      if (!canTransition(order.status, d.status)) {
        return { kind: "conflict" as const, from: order.status };
      }
      // Optimistic guard: only update if nobody changed the status since we read it.
      const upd = await tx.order.updateMany({
        where: { id: order.id, status: order.status },
        data: {
          status: d.status,
          ...(d.sourceOrderRef !== undefined && { sourceOrderRef: d.sourceOrderRef }),
          ...(d.trackingNumber !== undefined && { trackingNumber: d.trackingNumber }),
          ...(d.carrier !== undefined && { carrier: d.carrier }),
        },
      });
      if (upd.count !== 1) return { kind: "conflict" as const, from: order.status };
      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: d.status,
          note: d.note ?? null,
          noteFa: d.noteFa ?? null,
          actor: "admin",
        },
      });
      return { kind: "ok" as const, from: order.status };
    });

    if (result.kind === "notfound") return NextResponse.json({ error: "سفارش پیدا نشد." }, { status: 404 });
    if (result.kind === "conflict") {
      return NextResponse.json(
        { error: "این تغییر وضعیت مجاز نیست یا وضعیت سفارش تغییر کرده است.", from: result.from, to: d.status },
        { status: 409 }
      );
    }
    return NextResponse.json({ ok: true, from: result.from, to: d.status });
  } catch (err) {
    console.error("admin status error:", err);
    return NextResponse.json({ error: "ثبت تغییر وضعیت با خطا روبه‌رو شد." }, { status: 500 });
  }
}
