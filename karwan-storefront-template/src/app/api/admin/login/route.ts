import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/rate-limit";
import { ADMIN_COOKIE, adminEnabled, createSessionValue, sessionCookieOptions, tokenMatches } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ token: z.string().min(1).max(512) });

export async function POST(req: NextRequest) {
  if (!adminEnabled()) return NextResponse.json({ error: "یافت نشد." }, { status: 404 });
  const limited = rateLimit(req, { bucket: "admin-login", limit: 10, windowMs: 10 * 60_000 });
  if (limited) return limited;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !tokenMatches(parsed.data.token)) {
    return NextResponse.json({ error: "توکن نادرست است." }, { status: 401 });
  }
  const value = createSessionValue();
  if (!value) return NextResponse.json({ error: "یافت نشد." }, { status: 404 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, value, sessionCookieOptions());
  return res;
}
