// Resolve any pasted Amazon / AliExpress product link into a cached, presentable product.
// ProductCache first (fresh < 6h), else one live single-listing fetch via the adapter.
import { db } from "@/lib/db";
import { evaluateOffer, isBlockedDecision, type PolicyDecision } from "@/lib/catalog/guardrail";
import { lookup as amazonLookup } from "@/lib/catalog/adapters/amazon";
import { lookup as aliexpressLookup } from "@/lib/catalog/adapters/aliexpress";
import type { StoreId } from "@/lib/catalog/types";

export type ResolveResult =
  | { status: "ok"; store: StoreId; id: string; href: string }
  | { status: "blocked"; decision: PolicyDecision }
  | { status: "not_found" }
  | { status: "unsupported" };

const FRESH_MS = 6 * 60 * 60 * 1000;

export function extractListingId(url: string): { store: StoreId; id: string } | null {
  const asin = url.match(/amazon\.[a-z.]+\/(?:.*\/)?(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})/i);
  if (asin) return { store: "amazon", id: asin[1].toUpperCase() };
  const ali = url.match(/aliexpress\.[a-z.]+\/(?:.*\/)?item\/(\d+)(?:\.html)?/i);
  if (ali) return { store: "aliexpress", id: ali[1] };
  const ebay = url.match(/ebay\.[a-z.]+\/itm\/(?:[^/]+\/)?(\d{9,15})/i);
  if (ebay) return { store: "ebay", id: ebay[1] };
  return null;
}

const SHORT_HOSTS = /^(?:a\.co|amzn\.to|amzn\.eu|amzn\.asia|s\.click\.aliexpress\.com|a\.aliexpress\.com)$/i;

/** Follow one redirect hop of a short link and return its target. */
async function expandShortLink(url: URL): Promise<string | null> {
  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      redirect: "manual",
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36" },
      signal: AbortSignal.timeout(8000),
    });
    const loc = res.headers.get("location");
    return loc ? new URL(loc, url).toString() : null;
  } catch {
    return null;
  }
}

function parseInput(input: string): URL | null {
  const text = input.trim().slice(0, 600);
  const m = text.match(/https?:\/\/[^\s]+/i) ?? (/^[\w.-]+\.[a-z]{2,}\/\S*/i.test(text) ? [`https://${text}`] : null);
  if (!m) return null;
  try {
    const u = new URL(m[0]);
    return u.protocol === "http:" || u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}

export async function resolveListingUrl(input: string): Promise<ResolveResult> {
  const url = parseInput(input);
  if (!url) return { status: "unsupported" };

  let parsed = extractListingId(url.toString());
  if (!parsed && SHORT_HOSTS.test(url.hostname)) {
    const target = await expandShortLink(url);
    if (target) parsed = extractListingId(target);
  }
  if (!parsed) return { status: "unsupported" };
  if (parsed.store === "ebay") return { status: "unsupported" }; // no eBay single-listing lookup yet

  const { store, id } = parsed;
  const ok = { status: "ok", store, id, href: `/product/${store}/${encodeURIComponent(id)}` } as const;

  const cached = await db.productCache
    .findUnique({ where: { store_externalId: { store, externalId: id } } })
    .catch(() => null);
  if (cached && Date.now() - cached.lastSeenAt.getTime() < FRESH_MS) {
    const decision = evaluateOffer({ title: cached.title, url: cached.url, category: cached.category, priceUsd: cached.priceUsd });
    return isBlockedDecision(decision) ? { status: "blocked", decision } : ok;
  }

  const offer = await (store === "amazon" ? amazonLookup(id) : aliexpressLookup(id));
  if (!offer) {
    // stale cached row is still better than nothing
    return cached ? ok : { status: "not_found" };
  }

  const decision = evaluateOffer({ title: offer.title, url: offer.url, priceUsd: offer.priceUsd });
  if (isBlockedDecision(decision)) return { status: "blocked", decision };

  try {
    await db.productCache.upsert({
      where: { store_externalId: { store, externalId: id } },
      create: {
        store,
        externalId: id,
        title: offer.title,
        image: offer.image,
        url: offer.url,
        priceUsd: offer.priceUsd,
        rating: offer.rating,
        reviews: offer.reviews,
      },
      update: {
        title: offer.title,
        image: offer.image,
        url: offer.url,
        // keep a previously known price if this fetch could not see one
        ...(offer.priceUsd !== null ? { priceUsd: offer.priceUsd } : {}),
        ...(offer.rating !== null ? { rating: offer.rating } : {}),
        ...(offer.reviews !== null ? { reviews: offer.reviews } : {}),
        lastSeenAt: new Date(),
        searchCount: { increment: 1 },
      },
    });
  } catch {
    return { status: "not_found" };
  }
  return ok;
}
