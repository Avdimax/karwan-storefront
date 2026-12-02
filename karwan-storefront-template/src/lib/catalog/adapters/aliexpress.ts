// AliExpress adapter — LIVE scraper of the public search page.
// Validated recipe (2026-11): page embeds "itemList":{"content":[ ... ]} JSON
// array with displayTitle / salePrice / image / tradeDesc. USD prices forced
// via the aep_usuc_f cookie (c_tp=USD&region=US).
import { decodeEntities, fetchText } from "../http";
import type { RawOffer, SearchOptions, StoreResult, StoreAdapter } from "../types";
import { simSearch } from "./sim";

const USD_COOKIE =
  "aep_usuc_f=site=glo&c_tp=USD&region=US&b_locale=en_US&shipToCountry=US";

/** Extract a balanced JSON array that follows `marker`. */
function extractArrayAfter(html: string, marker: string): unknown[] | null {
  const start = html.indexOf(marker);
  if (start < 0) return null;
  let i = start + marker.length - 1; // position of '['
  let depth = 0;
  let end = -1;
  let inStr = false;
  let esc = false;
  for (; i < html.length; i++) {
    const ch = html[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "[") depth++;
    else if (ch === "]") {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end < 0) return null;
  try {
    return JSON.parse(html.slice(start + marker.length - 1, end + 1)) as unknown[];
  } catch {
    return null;
  }
}

interface AliItem {
  productId?: string;
  redirectedId?: string;
  title?: { displayTitle?: string };
  prices?: {
    salePrice?: { minPrice?: number; formattedPrice?: string; currencyCode?: string };
  };
  image?: { imgUrl?: string };
  trade?: { tradeDesc?: string };
}

function parseItems(arr: unknown[], limit: number): RawOffer[] {
  const out: RawOffer[] = [];
  for (const raw of arr) {
    if (out.length >= limit) break;
    const it = raw as AliItem;
    const id = it.productId || it.redirectedId;
    const title = it.title?.displayTitle;
    const price = it.prices?.salePrice?.minPrice;
    if (!id || !title || typeof price !== "number" || price <= 0) continue;

    // imgUrl is protocol-relative ("//ae-pic-a1.aliexpress-media.com/kf/...")
    const imgRaw = it.image?.imgUrl || "";
    const imgUrl = imgRaw.startsWith("//") ? `https:${imgRaw}` : imgRaw;

    out.push({
      store: "aliexpress",
      externalId: String(id),
      title,
      url: `https://www.aliexpress.com/item/${id}.html`,
      image: imgUrl,
      priceUsd: Math.round(price * 100) / 100,
      priceOriginal: { amount: price, currency: it.prices?.salePrice?.currencyCode || "USD" },
      rating: null, // rating not embedded in the SRP payload
      reviews: null,
      soldCount: it.trade?.tradeDesc || null,
      sponsored: false,
    });
  }
  return out;
}

function absUrl(u: string): string {
  return u.startsWith("//") ? `https:${u}` : u;
}

/**
 * Single-listing fetch: one request, no retries. The item page is client-rendered, so
 * the server HTML carries only og: title/image (+ DCData images) but no price — priceUsd
 * stays null rather than being invented. (The USD cookie used by search is NOT sent:
 * with it the item URL bounces to a captcha page.)
 */
export async function lookup(id: string): Promise<RawOffer | null> {
  if (!/^\d{6,20}$/.test(id)) return null;
  try {
    const html = await fetchText(`https://www.aliexpress.com/item/${id}.html`, { timeoutMs: 15000, retries: 0 });
    let title = "";
    let image = "";

    const og = (html.match(/<meta property="og:title" content="([^"]+)"/) || [])[1];
    if (og) title = og.replace(/\s+-\s+AliExpress.*$/i, "");
    image = absUrl((html.match(/<meta property="og:image" content="([^"]+)"/) || [])[1] || "");
    if (!image) {
      const dc = html.indexOf("window._d_c_.DCData = ");
      const start = dc + "window._d_c_.DCData = ".length;
      const end = dc >= 0 ? html.indexOf("};", start) : -1;
      if (end > start) {
        try {
          const d = JSON.parse(html.slice(start, end + 1)) as { imagePathList?: string[] };
          if (Array.isArray(d.imagePathList) && d.imagePathList[0]) image = absUrl(d.imagePathList[0]);
        } catch {
          /* ignore */
        }
      }
    }
    title = decodeEntities(title).replace(/\s+/g, " ").trim();
    if (title.length < 3 || !image.startsWith("https://")) return null;

    return {
      store: "aliexpress",
      externalId: id,
      title,
      url: `https://www.aliexpress.com/item/${id}.html`,
      image,
      priceUsd: null,
      priceOriginal: null,
      rating: null,
      reviews: null,
      soldCount: null,
      sponsored: false,
    };
  } catch {
    return null;
  }
}

export const aliexpressAdapter: StoreAdapter = {
  id: "aliexpress",
  label: "AliExpress",

  async search(query: string, opts: SearchOptions = {}): Promise<StoreResult> {
    const { limit = 12, timeoutMs = 15000 } = opts;
    const t0 = Date.now();
    const q = query.trim();
    const slug = q.trim().toLowerCase().replace(/\s+/g, "-");
    const url = `https://www.aliexpress.com/w/wholesale-${slug}.html`;

    try {
      const html = await fetchText(url, {
        timeoutMs,
        retries: 1,
        headers: { Cookie: USD_COOKIE },
      });
      const arr = extractArrayAfter(html, '"itemList":{"content":[');
      const items = arr ? parseItems(arr, limit) : [];

      if (items.length === 0) {
        const sim = simSearch(q, "aliexpress", limit, "simulated (empty live response)");
        return {
          store: "aliexpress",
          mode: "SIM",
          ms: Date.now() - t0,
          queryUsed: q,
          fetched: sim.items.length,
          items: sim.items,
          error: "live page returned 0 parseable items",
        };
      }

      return {
        store: "aliexpress",
        mode: "LIVE",
        ms: Date.now() - t0,
        queryUsed: q,
        fetched: items.length,
        items,
      };
    } catch (err) {
      const sim = simSearch(q, "aliexpress", limit, "simulated (network)");
      return {
        store: "aliexpress",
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
