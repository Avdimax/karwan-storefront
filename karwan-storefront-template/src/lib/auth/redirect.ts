// `?next=` handling: only same-site relative paths survive; everything else becomes the fallback.
export function safeNextPath(raw: unknown, fallback = "/account"): string {
  if (typeof raw !== "string") return fallback;
  const v = raw.trim();
  if (!v || v.length > 300) return fallback;
  if (!v.startsWith("/") || v.startsWith("//")) return fallback;
  if (/[\\\u0000-\u001f\u007f]/.test(v)) return fallback;
  try {
    const u = new URL(v, "http://karwan.invalid");
    if (u.origin !== "http://karwan.invalid") return fallback;
    if (u.pathname === "/login" || u.pathname.startsWith("/api/")) return fallback;
    return u.pathname + u.search + u.hash;
  } catch {
    return fallback;
  }
}
