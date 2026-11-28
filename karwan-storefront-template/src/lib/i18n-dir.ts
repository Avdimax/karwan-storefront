// Persian/RTL formatting, numeral conversion & bilingual direction utilities.
// Single source of truth for Toman (10 IRR = 1 Toman), Persian digits, and FA/EN dir switching.

export type Locale = "fa" | "en";
export type TextDir = "rtl" | "ltr";

export const DEFAULT_LOCALE: Locale = "fa";
export const DEFAULT_DIR: TextDir = "rtl";
export const LOCALE_STORAGE_KEY = "karwan.locale";
export const LOCALE_CHANGE_EVENT = "karwan:locale-change";

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"] as const;

export function dirForLocale(locale: Locale): TextDir {
  return locale === "fa" ? "rtl" : "ltr";
}

export function getStoredLocale(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (raw === "en" || raw === "fa") return raw;
  } catch {
    // ignore storage access issues
  }
  const attr = document.documentElement.lang;
  if (attr === "en") return "en";
  return DEFAULT_LOCALE;
}

export function applyDocumentLocale(locale: Locale): void {
  if (typeof window === "undefined") return;
  const dir = dirForLocale(locale);
  document.documentElement.lang = locale;
  document.documentElement.dir = dir;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(
    new CustomEvent<{ locale: Locale; dir: TextDir }>(LOCALE_CHANGE_EVENT, {
      detail: { locale, dir },
    })
  );
}

/** Converts ASCII digits 0-9 into Persian digits ۰-۹. */
export function toPersianDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

/** Converts Persian (۰-۹) and Arabic-Indic (٠-٩) digits back to ASCII 0-9. */
export function toLatinDigits(input: string): string {
  return input
    .replace(/[\u06F0-\u06F9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660));
}

/** Detects whether text contains Persian/Arabic characters. */
export function isPersianText(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

/** Formats a numeric value with standard comma grouping and Persian numerals. */
export function fmtNumberFa(
  n: number | null | undefined,
  maximumFractionDigits = 0
): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  const formatted = n.toLocaleString("en-US", {
    maximumFractionDigits,
  });
  return toPersianDigits(formatted);
}

/**
 * Converts an Iranian Rial (IRR) figure to rounded Toman (10 IRR = 1 Toman)
 * formatted with comma grouping and Persian digits.
 * Example: fmtTomanFa(184500000) -> "۱۸,۴۵۰,۰۰۰ تومان"
 */
export function fmtTomanFa(
  irr: number | null | undefined,
  opts?: { withUnit?: boolean }
): string {
  if (irr === null || irr === undefined || !Number.isFinite(irr)) return "—";
  const toman = Math.round(irr / 10);
  const digits = toPersianDigits(toman.toLocaleString("en-US"));
  const withUnit = opts?.withUnit ?? true;
  return withUnit ? `${digits} تومان` : digits;
}

/**
 * Formats a value that is ALREADY denominated in Toman (e.g. fx.usdToman)
 * with comma grouping and Persian digits — prevents accidental 10x division.
 */
export function fmtTomanValueFa(
  toman: number | null | undefined,
  opts?: { withUnit?: boolean }
): string {
  if (toman === null || toman === undefined || !Number.isFinite(toman)) {
    return "—";
  }
  const rounded = Math.round(toman);
  const digits = toPersianDigits(rounded.toLocaleString("en-US"));
  const withUnit = opts?.withUnit ?? true;
  return withUnit ? `${digits} تومان` : digits;
}

/** Formats a USD price cleanly as "$143.99" (or "—" when null/undefined/NaN). */
export function fmtUsdClean(usd: number | null | undefined): string {
  if (usd === null || usd === undefined || !Number.isFinite(usd)) return "—";
  return `$${usd.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
