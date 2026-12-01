// Shared client-side types + formatting helpers for the storefront.
export {
  DEFAULT_DIR,
  DEFAULT_LOCALE,
  LOCALE_CHANGE_EVENT,
  LOCALE_STORAGE_KEY,
  applyDocumentLocale,
  dirForLocale,
  fmtNumberFa,
  fmtTomanFa,
  fmtTomanValueFa,
  fmtUsdClean,
  getStoredLocale,
  isPersianText,
  toLatinDigits,
  toPersianDigits,
  type Locale,
  type TextDir,
} from "@/lib/i18n-dir";
export {
  CORE_HUB_SUGGESTIONS,
  type PolicyAction,
  type PolicyDecision,
  type SuggestedHub,
} from "@/lib/catalog/guardrail";
import type { PolicyDecision } from "@/lib/catalog/guardrail";

export type StoreId = "amazon" | "ebay" | "aliexpress";
export type StoreMode = "LIVE" | "SIM" | "ERROR";

export interface UnifiedItem {
  rank: number;
  store: StoreId;
  mode: StoreMode;
  externalId: string;
  title: string;
  titleFa: string | null;
  url: string;
  image: string;
  priceUsd: number | null;
  priceIrr: number | null;
  rating: number | null;
  reviews: number | null;
  soldCount?: string | null;
  sponsored: boolean;
  matchScore: number;
  duplicateCount: number;
  policyNoticeFa?: string;
}

export interface StoreTelemetry {
  store: StoreId;
  mode: StoreMode;
  ms: number;
  fetched: number;
  queryUsed: string;
  error?: string;
}

export interface SearchResponse {
  classified: {
    raw: string;
    type: "KEYWORD" | "URL";
    language: "fa" | "en";
    normalized: string;
    keywords: string[];
    category?: string;
    brands: string[];
    urlStore?: StoreId | "external";
    priceCapUsd?: number;
    notes: string[];
  };
  stores: StoreTelemetry[];
  items: UnifiedItem[];
  fx: { usdIrr: number; source: string; ageMinutes: number | null };
  translation: { hits: number; misses: number; engine: string; ms: number };
  rawCount: number;
  uniqueCount: number;
  duplicatesMerged: number;
  totalMs: number;
  warnings: string[];
  logId: number | null;
  blocked?: PolicyDecision;
}

export interface CarouselItem {
  externalId: string;
  title: string;
  titleFa: string | null;
  url: string;
  image: string;
  priceUsd: number | null;
  priceIrr: number | null;
  rating: number | null;
  reviews: number | null;
  soldCount: string | null;
}

export interface CarouselPayload {
  store: StoreId;
  query: string;
  mode: StoreMode;
  ms: number;
  cached: boolean;
  fetchedAt: string;
  items: CarouselItem[];
  error?: string;
}

export interface FxPayload {
  usdIrr: number;
  usdToman: number;
  source: string;
  ageMinutes: number | null;
  fetchedAt: string;
}

export type StoreOrigin = "US" | "UK/US" | "Global";

export interface StoreMeta {
  label: string;
  fa: string;
  badge: string;
  dot: string;
  origin: StoreOrigin;
  originFa: string;
  etaFa: string;
  etaEn: string;
  pillClass: string;
  accentHex: string;
  taglineFa: string;
}

export const STORE_META: Record<StoreId, StoreMeta> = {
  amazon: {
    label: "Amazon",
    fa: "آمازون",
    badge: "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-300",
    dot: "bg-[#FF9900]",
    origin: "US",
    originFa: "آمریکا",
    etaFa: "۷ تا ۱۲ روز",
    etaEn: "7–12d",
    pillClass:
      "border-amber-500/30 bg-amber-500/12 text-amber-800 dark:text-amber-300",
    accentHex: "#FF9900",
    taglineFa: "هاب پرایم آمریکا · تضمین اصالت",
  },
  ebay: {
    label: "eBay",
    fa: "ایبی",
    badge: "border-blue-600/30 bg-blue-600/10 text-blue-900 dark:text-blue-300",
    dot: "bg-[#0064D2]",
    origin: "UK/US",
    originFa: "آمریکا و اروپا",
    etaFa: "۹ تا ۱۴ روز",
    etaEn: "9–14d",
    pillClass:
      "border-blue-600/30 bg-blue-600/10 text-blue-800 dark:text-blue-300",
    accentHex: "#0064D2",
    taglineFa: "کلکسیونی، ریفربیشد و ضمانت اصالت",
  },
  aliexpress: {
    label: "AliExpress",
    fa: "علی‌اکسپرس",
    badge: "border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300",
    dot: "bg-[#FF4747]",
    origin: "Global",
    originFa: "جهانی",
    etaFa: "۱۲ تا ۱۸ روز",
    etaEn: "12–18d",
    pillClass:
      "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    accentHex: "#FF4747",
    taglineFa: "خرید مستقیم و اقتصادی از تولیدکننده",
  },
};

export type ExtendedStoreKey = "alibaba" | "amazon_ae";

export interface ExtendedStoreMeta {
  id: ExtendedStoreKey;
  label: string;
  fa: string;
  shortFa: string;
  origin: StoreOrigin;
  originFa: string;
  etaFa: string;
  etaEn: string;
  pillClass: string;
  dot: string;
  accentHex: string;
  badgeFa: string;
  href: string;
}

export const EXTENDED_STORES: Record<ExtendedStoreKey, ExtendedStoreMeta> = {
  alibaba: {
    id: "alibaba",
    label: "Alibaba",
    fa: "علی‌بابا · عمده و کارخانه‌ای",
    shortFa: "علی‌بابا",
    origin: "Global",
    originFa: "چین · کارخانه",
    etaFa: "۱۴ تا ۲۵ روز",
    etaEn: "14–25d",
    pillClass:
      "border-orange-500/30 bg-orange-500/12 text-orange-800 dark:text-orange-300",
    dot: "bg-[#FF6A00]",
    accentHex: "#FF6A00",
    badgeFa: "عمده و تجاری",
    href: "/search?q=wholesale+bulk+electronics",
  },
  amazon_ae: {
    id: "amazon_ae",
    label: "Amazon UAE",
    fa: "آمازون امارات",
    shortFa: "آمازون امارات",
    origin: "Global",
    originFa: "دبی · اکسپرس",
    etaFa: "۵ تا ۹ روز",
    etaEn: "5–9d",
    pillClass:
      "border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300",
    dot: "bg-[#FF9900]",
    accentHex: "#FF9900",
    badgeFa: "ارسال فوق‌سریع دبی",
    href: "/search?q=apple+airpods+pro",
  },
};

export const URL_RE =
  /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i;

export function detectUrlStore(q: string): StoreId | "external" | null {
  if (!URL_RE.test(q.trim())) return null;
  const l = q.toLowerCase();
  if (l.includes("amazon.")) return "amazon";
  if (l.includes("ebay.")) return "ebay";
  if (l.includes("aliexpress.")) return "aliexpress";
  return "external";
}

export function fmtUsd(n: number | null): string {
  if (n === null) return "—";
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function fmtIrr(n: number | null): string {
  if (n === null) return "—";
  return n.toLocaleString("en-US");
}

export function fmtToman(irr: number | null): string {
  if (irr === null) return "—";
  return Math.round(irr / 10).toLocaleString("en-US");
}

export function placeholderImage(initial: string, color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" rx="12" fill="${color}"/><text x="150" y="150" font-family="Arial" font-size="110" font-weight="bold" fill="#ffffff" text-anchor="middle" dominant-baseline="central">${initial.toUpperCase()}</text></svg>`;
  return `data:image/svg+xml;base64,${typeof window === "undefined" ? Buffer.from(svg).toString("base64") : window.btoa(unescape(encodeURIComponent(svg)))}`;
}
