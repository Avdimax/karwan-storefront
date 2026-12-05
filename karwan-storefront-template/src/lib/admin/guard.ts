// Server-side admin checks for server components and route handlers (defence in depth;
// proxy.ts does the first, cheap check).
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, adminEnabled, verifySessionValue } from "./auth";

/** For pages/layouts: 404 when admin is disabled, redirect to login when not signed in. */
export async function requireAdminPage(): Promise<void> {
  if (!adminEnabled()) notFound();
  const jar = await cookies();
  if (!verifySessionValue(jar.get(ADMIN_COOKIE)?.value)) redirect("/admin/login");
}

/** For route handlers: returns an error response, or null when authorised. */
export function requireAdminApi(req: NextRequest): NextResponse | null {
  if (!adminEnabled()) return NextResponse.json({ error: "یافت نشد." }, { status: 404 });
  if (!verifySessionValue(req.cookies.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
  }
  return null;
}
