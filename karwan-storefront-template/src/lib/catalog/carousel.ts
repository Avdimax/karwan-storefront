// Store carousels — per-store trending products with cache, hourly rotation,
// and commercial quality gates (zero unpriced items, zero SVG placeholders).
import { db } from "@/lib/db";
import { upsertProductCache } from "@/lib/pdp";
import { getFxQuote, usdToIrr } from "./fx";
import { translateTitles } from "./translate";
import { amazonAdapter } from "./adapters/amazon";
import { ebayAdapter } from "./adapters/ebay";
import { aliexpressAdapter } from "./adapters/aliexpress";
import { curatedFallbackOffers, getCuratedTitleFa } from "./adapters/sim";
import { evaluateOffer, isBlockedDecision } from "./guardrail";
import type { RawOffer, StoreId, StoreMode } from "./types";

const TRENDING: Record<StoreId, string[]> = {
  amazon: [
    "sony wh-1000xm5 headphones",
    "airpods pro 2",
    "nvidia rtx 5070 graphics card",
    "samsung 990 pro nvme ssd",
    "logitech mx master 3s",
    "anker prime power bank",
    "dyson v15 vacuum",
    "kindle paperwhite",
    "apple watch ultra 2",
    "nespresso vertuo",
  ],
  ebay: [
    "nike vomero running shoes",
    "new balance 9060 sneakers",
    "air jordan 1 retro",
    "refurbished iphone 15 pro",
    "gaming laptop rtx",
    "playstation 5 dualsense controller",
    "keychron mechanical keyboard",
    "seiko automatic watch",
    "sony alpha mirrorless camera",
    "garmin forerunner watch",
  ],
  aliexpress: [
    "ugreen gan usb c charger",
    "anker soundcore earbuds",
    "8bitdo wireless controller",
    "keychron mechanical keyboard",
    "xiaomi smart band 9",
    "baseus 100w power bank",
    "mini smart projector",
    "salomon trail sneakers",
    "logitech wireless mouse",
    "samsung nvme ssd",
  ],
};

const TTL_MIN = 15;
const CAROUSEL_LIMIT = 10;
const MIN_CAROUSEL_ITEMS = 6;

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

function pickHourlyQuery(store: StoreId): string {
  const list = TRENDING[store];
  const hourIndex = Math.floor(Date.now() / 3_600_000) % list.length;
  return list[hourIndex];
}

function hasValidPrice(priceUsd: number | null | undefined): priceUsd is number {
  return typeof priceUsd === "number" && Number.isFinite(priceUsd) && priceUsd > 0;
}

function hasCleanPresentation(item: {
  title: string;
  url?: string;
  image: string;
  priceUsd: number | null;
}): boolean {
  if (!hasValidPrice(item.priceUsd)) return false;
  if (
    !item.image ||
    item.image.startsWith("data:image/svg+xml") ||
    item.image.includes("images.unsplash.com")
  ) {
    return false;
  }
  if (/—\s*simulated/i.test(item.title)) return false;
  const policy = evaluateOffer({
    title: item.title,
    url: item.url,
    priceUsd: item.priceUsd,
  });
  if (isBlockedDecision(policy)) return false;
  return true;
}

function filterAndBackfillOffers(
  store: StoreId,
  query: string,
  liveOffers: RawOffer[]
): { offers: RawOffer[]; backfilled: boolean } {
  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();
  const cleanLive: RawOffer[] = [];

  for (const o of liveOffers) {
    if (!hasCleanPresentation(o)) continue;
    const titleKey = o.title.trim().toLowerCase();
    if (seenIds.has(o.externalId) || seenTitles.has(titleKey)) continue;
    seenIds.add(o.externalId);
    seenTitles.add(titleKey);
    cleanLive.push(o);
  }

  if (cleanLive.length >= MIN_CAROUSEL_ITEMS) {
    return { offers: cleanLive.slice(0, CAROUSEL_LIMIT), backfilled: false };
  }

  // Backfill with curated, reliably priced offers so homepage rails NEVER
  // display "price on request", restricted items, or empty rows when upstream geo-hides prices.
  const fallbackPool = curatedFallbackOffers(store, query, CAROUSEL_LIMIT + 4);
  const merged = [...cleanLive];
  for (const fb of fallbackPool) {
    if (merged.length >= CAROUSEL_LIMIT) break;
    if (!hasCleanPresentation(fb)) continue;
    const titleKey = fb.title.trim().toLowerCase();
    if (seenIds.has(fb.externalId) || seenTitles.has(titleKey)) continue;
    seenIds.add(fb.externalId);
    seenTitles.add(titleKey);
    merged.push(fb);
  }

  return { offers: merged, backfilled: true };
}

function toCarouselItems(
  raw: RawOffer[],
  faMap: Map<string, string>,
  usdIrr: number
): CarouselItem[] {
  const seen = new Set<string>();
  return raw
    .filter((o) => {
      if (!hasCleanPresentation(o)) return false;
      if (seen.has(o.externalId)) return false;
      seen.add(o.externalId);
      return true;
    })
    .map((o) => {
      const priceUsd = o.priceUsd as number;
      return {
        externalId: o.externalId,
        title: o.title,
        titleFa: getCuratedTitleFa(o.title) ?? faMap.get(o.title) ?? null,
        url: o.url,
        image: o.image,
        priceUsd,
        priceIrr: usdToIrr(priceUsd, usdIrr),
        rating: o.rating,
        reviews: o.reviews,
        soldCount: o.soldCount ?? null,
      };
    });
}

export async function getCarousel(
  store: StoreId,
  refresh: boolean
): Promise<CarouselPayload> {
  const query = pickHourlyQuery(store);

  // 1) fresh cache? Only serve cached payloads that pass the quality gate!
  if (!refresh) {
    try {
      const cached = await db.carouselCache.findUnique({ where: { store } });
      if (cached && !cached.itemsJson.includes("images.unsplash.com")) {
        const ageMin = (Date.now() - cached.fetchedAt.getTime()) / 60000;
        if (ageMin < TTL_MIN) {
          const parsed = JSON.parse(cached.itemsJson) as CarouselItem[];
          const cleanCached = parsed.filter((it) => hasCleanPresentation(it));
          if (cleanCached.length >= MIN_CAROUSEL_ITEMS) {
            return {
              store,
              query: cached.query,
              mode: cached.mode as StoreMode,
              ms: cached.ms,
              cached: true,
              fetchedAt: cached.fetchedAt.toISOString(),
              items: cleanCached,
            };
          }
        }
      }
    } catch {
      // cache read failure — refetch
    }
  }

  // 2) live fetch + quality gate backfill
  const adapter =
    store === "amazon"
      ? amazonAdapter
      : store === "ebay"
        ? ebayAdapter
        : aliexpressAdapter;

  const result = await adapter.search(query, { limit: CAROUSEL_LIMIT });
  const { offers, backfilled } = filterAndBackfillOffers(
    store,
    query,
    result.items
  );

  upsertProductCache(offers); // best-effort PDP cache fill
  const fx = await getFxQuote();

  // Only invoke translation service for titles that lack a curated Persian title
  const titlesNeedingTranslation = offers
    .map((i) => i.title)
    .filter((t) => !getCuratedTitleFa(t));
  const translation =
    titlesNeedingTranslation.length > 0
      ? await translateTitles(titlesNeedingTranslation)
      : { map: new Map<string, string>(), hits: 0, misses: 0, engine: "curated", ms: 0 };

  const items = toCarouselItems(offers, translation.map, fx.usdIrr);
  const effectiveMode: StoreMode =
    result.mode === "LIVE" && !backfilled ? "LIVE" : result.mode;

  const payload: CarouselPayload = {
    store,
    query: result.queryUsed,
    mode: effectiveMode,
    ms: result.ms,
    cached: false,
    fetchedAt: new Date().toISOString(),
    items,
  };

  // 3) persist cache (best effort)
  try {
    await db.carouselCache.upsert({
      where: { store },
      create: {
        store,
        itemsJson: JSON.stringify(items),
        mode: effectiveMode,
        ms: result.ms,
        query: result.queryUsed,
        fetchedAt: new Date(),
      },
      update: {
        itemsJson: JSON.stringify(items),
        mode: effectiveMode,
        ms: result.ms,
        query: result.queryUsed,
        fetchedAt: new Date(),
      },
    });
  } catch {
    // non-fatal
  }

  return payload;
}

export const carouselStores: StoreId[] = ["amazon", "ebay", "aliexpress"];
export const trendingQueries = TRENDING;
