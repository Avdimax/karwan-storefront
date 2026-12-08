// Amazon adapter — LIVE scraper of the public search results page.
// Validated recipe (2026-11): split HTML on result markers, extract
// h2[aria-label] title, a-offscreen price (USD forced via i18n-prefs cookie),
// a-icon-alt rating, ratings aria-label count, data-old-hires image.
import { decodeEntities, fetchText, toNum } from "../http";
import type { RawOffer, SearchOptions, StoreResult, StoreAdapter } from "../types";
import { simSearch } from "./sim";

const MARKER = 'data-component-type="s-search-result"';

// memo of successful LIVE results (10 min TTL)
const MEMO_TTL_MS = 10 * 60 * 1000;
const memo = new Map<string, { at: number; result: StoreResult }>();

function inferAmazonDepartment(query: string): string | null {
  if (/\b(shoes?|sneakers?|nike|adidas|new\s*balance|jordan|salomon|asics|timberland|boots?|footwear)\b/i.test(query)) {
    return "fashion-mens-shoes";
  }
  if (/\b(rtx|gpu|ryzen|nvme|ssd|motherboard|ram|ddr[45]|keyboard|mouse|cpu|graphics\s*card|monitor)\b/i.test(query)) {
    return "computers";
  }
  if (/\b(watch(?:es)?|seiko|tissot|garmin|casio|g-shock|smartwatch)\b/i.test(query)) {
    return "fashion-watches";
  }
  if (
    /\b(iphone|samsung|galaxy|ipad|tablet|kindle|sony|bose|airpods|earbuds?|headphones?|camera|gopro|speaker|anker|ugreen|charger|power\s*bank|playstation|ps5|xbox|nintendo|vr|laptop|macbook|electronics?|audio|gaming)\b/i.test(
      query
    )
  ) {
    return "electronics";
  }
  return null;
}

function preferOrganicOffers(items: RawOffer[], limit: number): RawOffer[] {
  const organic = items.filter((item) => !item.sponsored);
  if (organic.length >= Math.min(limit, 4)) {
    return organic.slice(0, limit);
  }
  return items.slice(0, limit);
}

function parseSearchPage(html: string, limit: number): RawOffer[] {
  const blocks = html.split(MARKER);
  const items: RawOffer[] = [];

  for (const block of blocks.slice(1)) {
    if (items.length >= limit) break;

    const asin = (block.match(/data-asin="([A-Z0-9]{10})"/) || [])[1];
    if (!asin) continue;

    // product title: prefer <h2 aria-label="...">
    let title = (block.match(/<h2 aria-label="([^"]{5,300})"/) || [])[1];
    if (!title) {
      const h2 = block.match(/<h2[^>]*>([\s\S]*?)<\/h2>/);
      title = h2 ? h2[1].replace(/<[^>]+>/g, "").trim() : "";
    }
    title = decodeEntities(title || "");
    if (title.length < 5) continue;

    // price: a-offscreen first ("$143.99"), else whole+fraction parts.
    // Amazon hides prices for some geo-restricted listings — keep those
    // items with priceUsd=null (shown as "unavailable" upstream).
    let priceUsd: number | null = null;
    const off = block.match(/class="a-offscreen">\s*\$([\d.,]+)\s*</);
    if (off) {
      priceUsd = toNum(off[1]);
    } else {
      const whole = (block.match(/class="a-price-whole">([\d,]+)</) || [])[1];
      const frac = (block.match(/class="a-price-fraction">(\d\d)</) || [])[1];
      if (whole) {
        priceUsd = toNum(whole);
        if (priceUsd !== null && frac) priceUsd += parseInt(frac, 10) / 100;
      }
    }
    if (priceUsd !== null && priceUsd <= 0) priceUsd = null;

    const ratingStr = (block.match(/>([\d.]+) out of 5 stars</) || [])[1];
    const rating = toNum(ratingStr);

    const reviewsStr =
      (block.match(/aria-label="([\d,]+) ratings?"/) || [])[1] ||
      (block.match(/class="a-size-base s-underline-text">([\d,]+)</) || [])[1];
    const reviews = toNum(reviewsStr);

    const img =
      (block.match(/data-old-hires="(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+)"/) ||
        block.match(/src="(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+\.jpe?g)"/) ||
        [])[1] || "";

    const sponsored = /Sponsored/i.test(block.slice(0, 4000));

    items.push({
      store: "amazon",
      externalId: asin,
      title,
      url: `https://www.amazon.com/dp/${asin}`,
      image: img,
      priceUsd: priceUsd !== null ? Math.round(priceUsd * 100) / 100 : null,
      priceOriginal: priceUsd !== null ? { amount: priceUsd, currency: "USD" } : null,
      rating,
      reviews,
      soldCount: null,
      sponsored,
    });
  }
  return items;
}

/** Parse a single /dp/{ASIN} product page. Returns null if title or https image is missing. */
function parseProductPage(html: string, asin: string): RawOffer | null {
  // Amazon serves unrelated/recommendation pages for unknown ASINs — the page must name this ASIN.
  const named =
    new RegExp(`rel="canonical" href="[^"]*/dp/${asin}`, "i").test(html) ||
    new RegExp(`ASIN"[^>]*value="${asin}"|value="${asin}"[^>]*name="ASIN"`, "i").test(html);
  if (!named) return null;
  const t = html.match(/id="productTitle"[^>]*>([\s\S]*?)<\/span>/);
  const title = t ? decodeEntities(t[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ")) : "";
  if (title.length < 3) return null;

  // main image: data-old-hires, else the largest key of data-a-dynamic-image
  const landing = (html.match(/<img[^>]*id="landingImage"[^>]*>/) || [])[0] || "";
  let image = (landing.match(/data-old-hires="(https:\/\/[^"]+)"/) || [])[1] || "";
  if (!image) {
    const dyn = (landing.match(/data-a-dynamic-image="([^"]+)"/) || [])[1];
    if (dyn) {
      try {
        const map = JSON.parse(decodeEntities(dyn)) as Record<string, [number, number]>;
        image =
          Object.entries(map).sort((a, b) => (b[1]?.[0] ?? 0) * (b[1]?.[1] ?? 0) - (a[1]?.[0] ?? 0) * (a[1]?.[1] ?? 0))[0]?.[0] ?? "";
      } catch {
        /* ignore */
      }
    }
  }
  if (!image.startsWith("https://")) return null;

  // price: first USD a-offscreen inside the core price block only (never "other sellers"/ads)
  let priceUsd: number | null = null;
  const coreAt = html.search(/id="corePrice(?:_desktop|_feature_div)"|id="apex_desktop"/);
  if (coreAt >= 0) {
    const m = html.slice(coreAt, coreAt + 6000).match(/class="a-offscreen">\s*\$([\d.,]+)\s*</);
    if (m) priceUsd = toNum(m[1]);
  }
  if (priceUsd !== null && priceUsd <= 0) priceUsd = null;

  const rating = toNum((html.match(/id="acrPopover"[^>]*title="([\d.]+) out of 5 stars"/) || [])[1]);
  const reviews = toNum(
    (html.match(/id="acrCustomerReviewText"[^>]*>\s*\(?([\d,]+)/) ||
      html.match(/id="acrCustomerReviewText"[^>]*aria-label="([\d,]+)/) ||
      [])[1]
  );

  return {
    store: "amazon",
    externalId: asin,
    title,
    url: `https://www.amazon.com/dp/${asin}`,
    image,
    priceUsd: priceUsd !== null ? Math.round(priceUsd * 100) / 100 : null,
    priceOriginal: priceUsd !== null ? { amount: priceUsd, currency: "USD" } : null,
    rating,
    reviews,
    soldCount: null,
    sponsored: false,
  };
}

/** Single-listing fetch: one request, no retries. Never throws. */
export async function lookup(id: string): Promise<RawOffer | null> {
  const asin = id.trim().toUpperCase();
  if (!/^[A-Z0-9]{10}$/.test(asin)) return null;
  try {
    const html = await fetchText(`https://www.amazon.com/dp/${asin}`, {
      timeoutMs: 15000,
      retries: 0,
      headers: { Cookie: "i18n-prefs=USD; lc-main=en_US" },
    });
    return parseProductPage(html, asin);
  } catch {
    return null;
  }
}

export const amazonAdapter: StoreAdapter = {
  id: "amazon",
  label: "Amazon US",

  async search(query: string, opts: SearchOptions = {}): Promise<StoreResult> {
    const { limit = 12, timeoutMs = 15000 } = opts;
    const t0 = Date.now();
    const q = query.trim();

    const dept = inferAmazonDepartment(q);

    // in-memory TTL cache of successful LIVE results — avoids re-hitting
    // Amazon from the same IP and tripping soft rate-limits (observed:
    // Amazon serves an empty 200 page after repeated identical requests)
    const memoKey = `${q.toLowerCase()}::${dept ?? "all"}::${limit}`;
    const hit = memo.get(memoKey);
    if (hit && Date.now() - hit.at < MEMO_TTL_MS) {
      return { ...hit.result, ms: 0 };
    }

    try {
      const url = `https://www.amazon.com/s?k=${encodeURIComponent(q)}${dept ? `&i=${dept}` : ""}`;
      const headers = { Cookie: "i18n-prefs=USD; lc-main=en_US" };
      const parseCap = Math.max(limit * 2, limit + 8);
      let html = await fetchText(url, { timeoutMs, retries: 1, headers });
      let items = preferOrganicOffers(parseSearchPage(html, parseCap), limit);

      // occasional empty/interstitial variant — one retry
      if (items.length === 0) {
        await new Promise((r) => setTimeout(r, 600));
        html = await fetchText(url, { timeoutMs, retries: 0, headers });
        items = preferOrganicOffers(parseSearchPage(html, parseCap), limit);
      }

      if (items.length === 0) {
        // structure changed or bot page — fall back to SIM
        const sim = simSearch(q, "amazon", limit, "simulated (empty live response)");
        return {
          store: "amazon",
          mode: "SIM",
          ms: Date.now() - t0,
          queryUsed: q,
          fetched: sim.items.length,
          items: sim.items,
          error: "live page returned 0 parseable items",
        };
      }

      const result: StoreResult = {
        store: "amazon",
        mode: "LIVE",
        ms: Date.now() - t0,
        queryUsed: q,
        fetched: items.length,
        items,
      };
      memo.set(memoKey, { at: Date.now(), result });
      return { ...result };
    } catch (err) {
      const sim = simSearch(q, "amazon", limit, "simulated (network)");
      return {
        store: "amazon",
        mode: "SIM",
        ms: Date.now() - t0,
        queryUsed: q,
        fetched: sim.items.length,
        items: sim.items,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  },
};
