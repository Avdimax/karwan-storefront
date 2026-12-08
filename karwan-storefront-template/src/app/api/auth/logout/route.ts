import { NextRequest, NextResponse } from "next/server";
import { csrfGuard } from "@/lib/auth/request-guard";
import { clearSessionCookie, destroySession } from "@/lib/auth/session";
import { NO_STORE, currentSessionToken } from "@/lib/auth/http";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const blocked = csrfGuard(req);
  if (blocked) return blocked;
  try {
    await destroySession(await currentSessionToken());
  } catch (err) {
    console.error("auth logout error:", err instanceof Error ? err.message : err);
  }
  return clearSessionCookie(NextResponse.json({ ok: true }, { headers: NO_STORE }));
}
