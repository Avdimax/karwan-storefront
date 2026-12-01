// eBay adapter.
// Production path: official Browse API (OAuth) when credentials are present
// (EBAY_CLIENT_ID + EBAY_CLIENT_SECRET, or EBAY_OAUTH_TOKEN).
// Prototype path: the public search page is bot-blocked (HTTP 403 from most
// datacenter IPs, verified 2026-11), so without credentials we fall back to
// the deterministic SIM catalog — identical adapter contract, clearly labeled.
import { fetchText, toNum } from "../http";
import type { RawOffer, SearchOptions, StoreResult, StoreAdapter } from "../types";
import { simSearch } from "./sim";

interface EbayBrowseItem {
  itemId: string;
  title: string;
  itemWebUrl?: string;
  image?: { imageUrl?: string };
  price?: { value?: string; currency?: string };
  condition?: string;
  itemEndDate?: string;
  adultOnly?: boolean;
  seller?: { username?: string; feedbackPercentage?: string };
}

let cachedToken: { value: string; expiresAt: number } | null = null;

async function getAppToken(): Promise<{ token: string | null; error?: string }> {
  const clientId = process.env.EBAY_CLIENT_ID;
  const clientSecret = process.env.EBAY_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return {
      token: null,
      error: "missing EBAY_CLIENT_ID or EBAY_CLIENT_SECRET",
    };
  }

  if (cachedToken && cachedToken.expiresAt > Date.now() + 30000) {
    return { token: cachedToken.value };
  }
  try {
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const res = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${basic}`,
      },
      body: "grant_type=client_credentials&scope=https://api.ebay.com/oauth/api_scope",
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      return { token: null, error: `eBay OAuth rejected the app (${res.status})` };
    }
    const json = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!json.access_token) {
      return { token: null, error: "eBay OAuth response did not include an access token" };
    }
    cachedToken = {
      value: json.access_token,
      expiresAt: Date.now() + (json.expires_in ?? 7200) * 1000,
    };
    return { token: cachedToken.value };
  } catch (err) {
    return {
      token: null,
      error: err instanceof Error ? err.message : "eBay OAuth request failed",
    };
  }
}

async function searchViaBrowseApi(
  q: string,
  limit: number,
  token: string
): Promise<RawOffer[]> {
  const params = new URLSearchParams({
    q,
    limit: String(Math.min(limit, 50)),
    filter: "buyingOptions:{FIXED_PRICE}",
  });
  const url = `https://api.ebay.com/buy/browse/v1/item_summary/search?${params.toString()}`;
  const text = await fetchText(url, {
    timeoutMs: 12000,
    retries: 0,
    headers: { Authorization: `Bearer ${token}` },
  });
  const json = JSON.parse(text) as { itemSummaries?: EbayBrowseItem[] };
  const out: RawOffer[] = [];
  for (const it of json.itemSummaries ?? []) {
    if (out.length >= limit) break;
    if (it.adultOnly) continue;
    const price = toNum(it.price?.value);
    if (!it.title || price === null) continue;
    out.push({
      store: "ebay",
      externalId: it.itemId,
      title: it.title,
      url: it.itemWebUrl || `https://www.ebay.com/itm/${it.itemId}`,
      image: it.image?.imageUrl || "",
      priceUsd: price,
      priceOriginal: { amount: price, currency: it.price?.currency || "USD" },
      rating: null,
      reviews: null,
      soldCount: null,
      sponsored: false,
    });
  }
  return out;
}

export const ebayAdapter: StoreAdapter = {
  id: "ebay",
  label: "eBay",

  async search(query: string, opts: SearchOptions = {}): Promise<StoreResult> {
    const { limit = 12, timeoutMs = 15000 } = opts;
    const t0 = Date.now();
    const q = query.trim();

    // 1) production path — Browse API with OAuth
    let token: string | null = process.env.EBAY_OAUTH_TOKEN || null;
    let liveError: string | undefined;
    if (!token) {
      const auth = await getAppToken();
      token = auth.token;
      liveError = auth.error;
    }

    if (token) {
      try {
        const items = await searchViaBrowseApi(q, limit, token);
        if (items.length > 0) {
          return {
            store: "ebay",
            mode: "LIVE",
            ms: Date.now() - t0,
            queryUsed: q,
            fetched: items.length,
            items,
          };
        }
        liveError = "eBay Browse API returned no matching listings";
      } catch (err) {
        liveError = err instanceof Error ? err.message : "eBay Browse API request failed";
      }
    }

    // 2) prototype path — deterministic SIM (eBay blocks datacenter IPs)
    const sim = simSearch(q, "ebay", limit, "simulated (add EBAY_CLIENT_ID/SECRET for live)");
    return {
      store: "ebay",
      mode: "SIM",
      ms: Date.now() - t0,
      queryUsed: q,
      fetched: sim.items.length,
      items: sim.items,
      error: `eBay live search unavailable: ${liveError || "API credentials are not configured"}`,
    };
  },
};
