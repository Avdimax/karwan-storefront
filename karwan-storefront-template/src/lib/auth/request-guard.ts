// CSRF defence for state-changing auth routes (on top of POST-only + SameSite=Lax cookies):
//   - a present Origin header must match this site; Sec-Fetch-Site must not say cross-site
//   - the body must be declared JSON (a cross-site <form> cannot send application/json)
import { NextResponse } from "next/server";
import { getEnv } from "@/env";

const hostOf = (v: string | null): string | null => {
  if (!v) return null;
  try {
    return new URL(v).host.toLowerCase();
  } catch {
    return null;
  }
};

export function originAllowed(req: Request): boolean {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return false;
  const origin = req.headers.get("origin");
  if (origin === null) return true; // non-browser client (curl, server-to-server): no ambient cookies to abuse
  const o = hostOf(origin);
  if (!o) return false;
  const allowed = new Set<string>();
  for (const h of [req.headers.get("host"), req.headers.get("x-forwarded-host")]) {
    if (h) allowed.add(h.split(",")[0]!.trim().toLowerCase());
  }
  const site = hostOf(getEnv().NEXT_PUBLIC_SITE_URL ?? null);
  if (site) allowed.add(site);
  return allowed.has(o);
}

const FORBIDDEN = () => NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });

/** Returns a 403 response when the request fails the CSRF checks, else null. */
export function csrfGuard(req: Request): NextResponse | null {
  if (!originAllowed(req)) return FORBIDDEN();
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return FORBIDDEN();
  return null;
}
