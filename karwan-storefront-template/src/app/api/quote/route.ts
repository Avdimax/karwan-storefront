// Server-authoritative cart quote: identity lines in, landed prices out.
import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { buildQuote, quoteRequestSchema } from "@/lib/quote";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, { bucket: "quote", limit: 60, windowMs: 60_000 });
  if (limited) return limited;
  try {
    const parsed = quoteRequestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "اطلاعات سبد خرید معتبر نیست." }, { status: 400 });
    }
    return NextResponse.json(await buildQuote(parsed.data.lines));
  } catch (err) {
    console.error("quote route error:", err);
    return NextResponse.json({ error: "محاسبه قیمت با خطا روبه‌رو شد." }, { status: 500 });
  }
}
