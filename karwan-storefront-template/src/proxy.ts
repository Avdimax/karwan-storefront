// Optimistic admin gate (cheap cookie check). Pages and route handlers re-verify via
// src/lib/admin/guard.ts, so this is not the only line of defence.
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, adminEnabled, verifySessionValue } from "@/lib/admin/auth";

const PUBLIC_ADMIN = new Set(["/admin/login", "/api/admin/login", "/api/admin/logout"]);

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isApi = pathname.startsWith("/api/");

  if (!adminEnabled()) {
    return isApi
      ? NextResponse.json({ error: "یافت نشد." }, { status: 404 })
      : new NextResponse(null, { status: 404 });
  }
  if (PUBLIC_ADMIN.has(pathname)) return NextResponse.next();
  if (verifySessionValue(req.cookies.get(ADMIN_COOKIE)?.value)) return NextResponse.next();

  if (isApi) return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
