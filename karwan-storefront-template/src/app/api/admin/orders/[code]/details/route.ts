// POST { sourceOrderRef?, trackingNumber?, carrier? } — update operational fields without a status change.
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/admin/guard";
import { detailsSchema } from "@/lib/orders/admin-schemas";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const denied = requireAdminApi(req);
  if (denied) return denied;

  const { code } = await ctx.params;
  const parsed = detailsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "اطلاعات ارسال‌شده معتبر نیست." }, { status: 400 });
  }
  const d = parsed.data;
  try {
    const upd = await db.order.updateMany({
      where: { code: code.toUpperCase() },
      data: {
        ...(d.sourceOrderRef !== undefined && { sourceOrderRef: d.sourceOrderRef }),
        ...(d.trackingNumber !== undefined && { trackingNumber: d.trackingNumber }),
        ...(d.carrier !== undefined && { carrier: d.carrier }),
      },
    });
    if (upd.count === 0) return NextResponse.json({ error: "سفارش پیدا نشد." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin details error:", err);
    return NextResponse.json({ error: "ذخیره با خطا روبه‌رو شد." }, { status: 500 });
  }
}
