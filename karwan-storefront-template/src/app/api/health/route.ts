// GET /api/health: 200 {ok:true,db:"up"} when `SELECT 1` succeeds, 503 {ok:false,db:"down"} otherwise.
// Used by the Docker HEALTHCHECK, load balancers and uptime monitors. Public by design (not behind
// the admin proxy, no auth, no CSRF: it is a safe GET). Exposes no secrets; `sha` appears only when
// GIT_SHA is set. Results are cached for 2s, so hammering it costs at most one tiny query per 2s.
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createCachedHealth } from "@/lib/health";

export const dynamic = "force-dynamic";

const health = createCachedHealth({
  probe: () => db.$queryRaw`SELECT 1`,
  gitSha: process.env.GIT_SHA,
});

export async function GET() {
  const { status, body } = await health();
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function HEAD() {
  const { status } = await health();
  return new NextResponse(null, { status, headers: { "Cache-Control": "no-store" } });
}
