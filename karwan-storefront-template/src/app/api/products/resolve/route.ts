// POST /api/products/resolve { url } → opens a pasted Amazon/AliExpress link as a product page.
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/rate-limit";
import { resolveListingUrl } from "@/lib/catalog/resolve";

export const dynamic = "force-dynamic";

const Body = z.object({ url: z.string().trim().min(8).max(600) });

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, { bucket: "resolve", limit: 10, windowMs: 60_000 });
  if (limited) return limited;

  const json = await req.json().catch(() => null);
  const body = Body.safeParse(json);
  if (!body.success) {
    return NextResponse.json({ error: "لینک معتبر نیست." }, { status: 400 });
  }
  try {
    const r = await resolveListingUrl(body.data.url);
    if (r.status === "blocked") {
      return NextResponse.json(
        { status: "blocked", titleFa: r.decision.titleFa ?? null, messageFa: r.decision.messageFa ?? null },
        { status: 200 }
      );
    }
    return NextResponse.json(r, { status: r.status === "ok" ? 200 : r.status === "not_found" ? 404 : 422 });
  } catch {
    return NextResponse.json({ error: "خطایی رخ داد؛ کمی بعد دوباره امتحان کنید." }, { status: 500 });
  }
}
