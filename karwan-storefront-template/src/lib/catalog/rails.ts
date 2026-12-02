// Home-page product rails — defined as LIVE store queries, never as static product lists.
//
// Integrity rules (docs/VISUAL-OVERHAUL-PLAN.md §4):
//  • only offers returned by a LIVE adapter run are kept (no SIM / curated backfill)
//  • every kept offer has a real store id, a positive USD price, an https image and passes the guardrail
//  • kept offers are written to ProductCache *before* the page renders, so every tile's PDP link resolves
//  • a rail with fewer than MIN_ITEMS live offers is not rendered
//  • eBay rails exist only when the Browse API is configured
import { db } from "@/lib/db";
import { amazonAdapter } from "./adapters/amazon";
import { ebayAdapter } from "./adapters/ebay";
import { aliexpressAdapter } from "./adapters/aliexpress";
import { evaluateOffer, isBlockedDecision } from "./guardrail";
import { translateTitles } from "./translate";
import type { RawOffer, StoreAdapter, StoreId } from "./types";

export interface RailDef {
  id: string;
  store: StoreId;
  query: string;
  titleFa: string;
  /** Short line under the title explaining what this row is. */
  noteFa: string;
}

export interface RailItem {
  store: StoreId;
  externalId: string;
  title: string;
  titleFa: string | null;
  url: string;
  image: string;
  priceUsd: number;
  rating: number | null;
  reviews: number | null;
}

export interface RailPayload {
  def: RailDef;
  items: RailItem[];
  fetchedAt: string | null;
  /** true when served from a cache older than the TTL while a refresh runs */
  stale: boolean;
}

const FRESH_MS = 30 * 60 * 1000;
/** Never show prices older than this, even if live refreshes keep failing. */
const MAX_STALE_MS = 24 * 60 * 60 * 1000;
const LIVE_WAIT_MS = 14_000;
const FETCH_LIMIT = 16;
const MAX_ITEMS = 14;
export const MIN_RAIL_ITEMS = 4;

export function ebayIsLive(): boolean {
  return Boolean(
    (process.env.EBAY_CLIENT_ID && process.env.EBAY_CLIENT_SECRET) || process.env.EBAY_OAUTH_TOKEN
  );
}

// Amazon hides prices on many electronics searches unless a US delivery ZIP is bound to the
// session, so Amazon rails use queries that reliably return priced listings. Rails that can't
// be filled with live, priced offers simply don't render.
const ALL_RAILS: RailDef[] = [
  {
    id: "aliexpress-audio",
    store: "aliexpress",
    query: "wireless earbuds anc",
    titleFa: "هندزفری و ایرباد بی‌سیم",
    noteFa: "مستقیم از فروشندگان علی‌اکسپرس",
  },
  {
    id: "amazon-storage",
    store: "amazon",
    query: "nvme ssd 1tb",
    titleFa: "حافظه SSD از آمازون",
    noteFa: "سریع‌ترین هاردهای NVMe در آمازون آمریکا",
  },
  {
    id: "aliexpress-charging",
    store: "aliexpress",
    query: "gan usb c charger 65w",
    titleFa: "شارژر و پاوربانک",
    noteFa: "قیمت اقتصادی، مستقیم از علی‌اکسپرس",
  },
  {
    id: "amazon-coffee",
    store: "amazon",
    query: "nespresso vertuo",
    titleFa: "قهوه‌ساز و کپسول از آمازون",
    noteFa: "مدل‌های اورجینال آمازون آمریکا",
  },
  {
    id: "aliexpress-keyboards",
    store: "aliexpress",
    query: "mechanical keyboard wireless",
    titleFa: "کیبوردهای مکانیکی",
    noteFa: "از برندهای محبوب علی‌اکسپرس",
  },
  {
    id: "aliexpress-wearables",
    store: "aliexpress",
    query: "smart watch amoled",
    titleFa: "ساعت هوشمند و مچ‌بند",
    noteFa: "پوشیدنی‌های پرفروش علی‌اکسپرس",
  },
  {
    id: "aliexpress-gaming",
    store: "aliexpress",
    query: "wireless game controller",
    titleFa: "دسته بازی و لوازم گیمینگ",
    noteFa: "برای کنسول، کامپیوتر و موبایل",
  },
  {
    id: "ebay-sneakers",
    store: "ebay",
    query: "nike running shoes new",
    titleFa: "کتونی اورجینال از ایبی",
    noteFa: "آگهی‌های نو از فروشندگان ایبی",
  },
];

/** Rails that can actually be served right now (eBay only with API credentials). */
export function activeRails(): RailDef[] {
  return ALL_RAILS.filter((r) => r.store !== "ebay" || ebayIsLive());
}

function adapterFor(store: StoreId): StoreAdapter {
  return store === "amazon" ? amazonAdapter : store === "ebay" ? ebayAdapter : aliexpressAdapter;
}

export function isPresentable(o: RawOffer): o is RawOffer & { priceUsd: number } {
  if (typeof o.priceUsd !== "number" || !Number.isFinite(o.priceUsd) || o.priceUsd <= 0) return false;
  if (!o.image || !/^https:\/\//.test(o.image)) return false; // real store CDN images only
  if (!o.externalId || /^KRW-/.test(o.externalId)) return false; // curated ids are never real listings
  if (!/^https:\/\//.test(o.url)) return false;
  return !isBlockedDecision(evaluateOffer({ title: o.title, url: o.url, priceUsd: o.priceUsd }));
}

async function persistToProductCache(items: RailItem[]): Promise<void> {
  await Promise.all(
    items.map((o) =>
      db.productCache
        .upsert({
          where: { store_externalId: { store: o.store, externalId: o.externalId } },
          create: {
            store: o.store,
            externalId: o.externalId,
            title: o.title,
            image: o.image,
            url: o.url,
            priceUsd: o.priceUsd,
            rating: o.rating,
            reviews: o.reviews,
          },
          update: {
            title: o.title,
            image: o.image,
            url: o.url,
            priceUsd: o.priceUsd,
            rating: o.rating,
            reviews: o.reviews,
            lastSeenAt: new Date(),
            searchCount: { increment: 1 },
          },
        })
        .catch(() => undefined)
    )
  );
}

/** Attach Persian titles that already exist in the translation cache (real LLM output only). */
async function attachCachedPersian(items: RailItem[]): Promise<RailItem[]> {
  if (items.length === 0) return items;
  const { createHash } = await import("crypto");
  const hashes = items.map((i) => createHash("sha1").update(i.title).digest("hex"));
  const rows: { hash: string; target: string }[] = await db.translationCache
    .findMany({ where: { hash: { in: hashes }, engine: { not: "fallback-dict" } }, select: { hash: true, target: true } })
    .catch(() => []);
  const byHash = new Map<string, string>(rows.map((r) => [r.hash, r.target]));
  return items.map((i, idx) => ({ ...i, titleFa: byHash.get(hashes[idx]) ?? null }));
}

// Amazon throttles bursts from one IP (empty 200 pages), so its rails run one at a time.
let amazonQueue: Promise<unknown> = Promise.resolve();
function runForStore<T>(store: StoreId, task: () => Promise<T>): Promise<T> {
  if (store !== "amazon") return task();
  const next = amazonQueue.then(() => new Promise((r) => setTimeout(r, 900))).then(task);
  amazonQueue = next.catch(() => undefined);
  return next;
}

/**
 * Marketplace search pages often list a listing at its cheapest variant or a coupon/"teaser"
 * price (e.g. a $1.09 "65W charger" that is really a cable). Drop offers priced far below the
 * rail's median so the row never advertises a price the shopper can't actually get.
 */
export function dropTeaserPrices<T extends { priceUsd: number }>(items: T[]): T[] {
  if (items.length < 4) return items;
  const sorted = [...items].map((i) => i.priceUsd).sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return items.filter((i) => i.priceUsd >= Math.max(3, median * 0.3));
}

async function fetchLive(def: RailDef): Promise<RailItem[] | null> {
  const t0 = Date.now();
  const result = await runForStore(def.store, () =>
    adapterFor(def.store).search(def.query, { limit: FETCH_LIMIT })
  );
  if (result.mode !== "LIVE") return null; // never cache or show simulated output

  const seen = new Set<string>();
  let items: RailItem[] = [];
  for (const o of result.items) {
    if (!isPresentable(o) || seen.has(o.externalId)) continue;
    seen.add(o.externalId);
    items.push({
      store: o.store,
      externalId: o.externalId,
      title: o.title,
      titleFa: null,
      url: o.url,
      image: o.image,
      priceUsd: Math.round(o.priceUsd * 100) / 100,
      rating: o.rating,
      reviews: o.reviews,
    });
  }
  items = dropTeaserPrices(items).slice(0, MAX_ITEMS);
  if (items.length < MIN_RAIL_ITEMS) return null;

  await persistToProductCache(items);
  await db.railCache
    .upsert({
      where: { id: def.id },
      create: { id: def.id, store: def.store, query: def.query, itemsJson: JSON.stringify(items), ms: Date.now() - t0 },
      update: { store: def.store, query: def.query, itemsJson: JSON.stringify(items), ms: Date.now() - t0, fetchedAt: new Date() },
    })
    .catch(() => undefined);

  // Warm Persian titles for next render (LLM if available; failures are harmless).
  void translateTitles(items.map((i) => i.title)).catch(() => undefined);
  return items;
}

const inflight = new Map<string, Promise<RailItem[] | null>>();
// After a failed live fetch, don't retry (or make visitors wait) for a few minutes.
const FAIL_COOLDOWN_MS = 5 * 60 * 1000;
const lastFailure = new Map<string, number>();

function refresh(def: RailDef): Promise<RailItem[] | null> {
  const existing = inflight.get(def.id);
  if (existing) return existing;
  const failedAt = lastFailure.get(def.id);
  if (failedAt && Date.now() - failedAt < FAIL_COOLDOWN_MS) return Promise.resolve(null);
  const p = fetchLive(def)
    .catch(() => null)
    .then((r) => {
      if (r) lastFailure.delete(def.id);
      else lastFailure.set(def.id, Date.now());
      return r;
    })
    .finally(() => inflight.delete(def.id));
  inflight.set(def.id, p);
  return p;
}

export async function getRail(def: RailDef): Promise<RailPayload> {
  const cached = await db.railCache.findUnique({ where: { id: def.id } }).catch(() => null);
  if (cached && cached.query === def.query && Date.now() - cached.fetchedAt.getTime() < MAX_STALE_MS) {
    const items = JSON.parse(cached.itemsJson) as RailItem[];
    const age = Date.now() - cached.fetchedAt.getTime();
    const stale = age > FRESH_MS;
    if (stale) void refresh(def); // stale-while-revalidate
    return { def, items: await attachCachedPersian(items), fetchedAt: cached.fetchedAt.toISOString(), stale };
  }

  // Cold start: wait for a live fetch, but never longer than LIVE_WAIT_MS.
  const live = await Promise.race([
    refresh(def),
    new Promise<null>((r) => setTimeout(() => r(null), LIVE_WAIT_MS)),
  ]);
  return {
    def,
    items: live ? await attachCachedPersian(live) : [],
    fetchedAt: live ? new Date().toISOString() : null,
    stale: false,
  };
}

export async function getActiveRails(): Promise<RailPayload[]> {
  return Promise.all(activeRails().map((d) => getRail(d)));
}
