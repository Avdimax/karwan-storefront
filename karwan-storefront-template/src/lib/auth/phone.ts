// Iranian mobile numbers. Everything the app stores or compares is the canonical `09xxxxxxxxx` form.

/** Persian (۰-۹) and Arabic-Indic (٠-٩) digits -> ASCII digits. */
export function toAsciiDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/**
 * Accepts `09123456789`, `9123456789`, `989123456789`, `+989123456789`, `00989123456789`, with spaces,
 * dashes, dots, parentheses, ZWNJ/bidi marks and Persian/Arabic digits. Returns `09xxxxxxxxx` or null.
 */
export function normalizeIranMobile(input: unknown): string | null {
  if (typeof input !== "string" || input.length > 40) return null;
  const s = toAsciiDigits(input).replace(/[\s\-.()‌‍‎‏‪-‮⁦-⁩]/g, "");
  const m = /^(?:\+98|0098|98|0)?(9\d{9})$/.exec(s);
  return m ? `0${m[1]}` : null;
}

/** `09123456789` -> `0912***6789` (for UI and API responses). */
export function maskPhone(phone: string): string {
  return phone.length === 11 ? `${phone.slice(0, 4)}***${phone.slice(-4)}` : "***";
}
