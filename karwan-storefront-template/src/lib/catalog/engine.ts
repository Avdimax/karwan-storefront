// Smart Search Engine — the backend brain of the aggregator.
// Pipeline: classify -> normalize -> fan-out -> dedup -> rank -> translate -> dual-currency -> log.
import { db } from "@/lib/db";
import { upsertProductCache } from "@/lib/pdp";
import { getFxQuote, usdToIrr } from "./fx";
import { translateTitles } from "./translate";
import {
  isPersian,
  normalizePersianDigits,
  translateQueryFaToEn,
} from "./lexicon";
import { amazonAdapter } from "./adapters/amazon";
import { ebayAdapter } from "./adapters/ebay";
import { aliexpressAdapter } from "./adapters/aliexpress";
import {
  evaluateOffer,
  evaluateQuery,
  isBlockedDecision,
  type PolicyDecision,
} from "./guardrail";
import type {
  ClassifiedQuery,
  RawOffer,
  StoreId,
  StoreResult,
  UnifiedItem,
} from "./types";

const RANKING_WEIGHTS = {
  relevance: 0.45,
  rating: 0.25,
  reviews: 0.15,
  priceCompetitiveness: 0.15,
};

const STOPWORDS = new Set([
  "the", "a", "an", "for", "with", "and", "new", "original", "genuine", "oem",
  "set", "pack", "pcs", "free", "shipping", "case", "cover", "gen", "generation",
  "2nd", "3rd", "4th", "5th", "1st",
]);

const BRANDS = [
  "apple", "iphone", "samsung", "galaxy", "xiaomi", "redmi", "sony", "jbl",
  "anker", "bose", "logitech", "razer", "asus", "lenovo", "hp", "dell",
  "microsoft", "canon", "nikon", "nike", "adidas", "philips", "dyson",
  "kindle", "airpods", "macbook", "playstation", "nintendo", "switch",
];

// ---------- 1) Query classification ----------

export function classifyQuery(raw: string): ClassifiedQuery {
  const notes: string[] = [];
  const input = raw.trim();
  const language = isPersian(input) ? "fa" : "en";

  // URL detection
  const urlRe = /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i;
  if (urlRe.test(input)) {
    const lower = input.toLowerCase();
    if (lower.includes("amazon.")) {
      const k = extractParam(input, ["k", "keywords"]);
      const asin = (input.match(/\/dp\/([A-Z0-9]{10})/i) || [])[1];
      notes.push("Amazon URL detected");
      const kw = k || asin || "amazon product";
      notes.push(asin && !k ? `ASIN extracted: ${asin}` : `keyword extracted: "${kw}"`);
      return {
        raw: input, type: "URL", language, normalized: kw.toLowerCase(),
        keywords: kw.toLowerCase().split(/\s+/), brands: detectBrands(kw),
        urlStore: "amazon", notes,
      };
    }
    if (lower.includes("ebay.")) {
      const k = extractParam(input, ["_nkw", "q"]);
      notes.push("eBay URL detected");
      const kw = k || "ebay product";
      notes.push(`keyword extracted: "${kw}"`);
      return {
        raw: input, type: "URL", language, normalized: kw.toLowerCase(),
        keywords: kw.toLowerCase().split(/\s+/), brands: detectBrands(kw),
        urlStore: "ebay", notes,
      };
    }
    if (lower.includes("aliexpress.")) {
      notes.push("AliExpress URL detected");
      let kw = "aliexpress product";
      const w = input.match(/wholesale-([\w-]+)\.html/);
      const item = input.match(/\/item\/(\d+)\.html/);
      if (w) {
        kw = decodeURIComponent(w[1].replace(/-/g, " "));
        notes.push(`keyword extracted: "${kw}"`);
      } else if (item) {
        notes.push(`direct product link (id ${item[1]}) — deep extraction lands in milestone 2`);
        kw = "product";
      }
      return {
        raw: input, type: "URL", language, normalized: kw.toLowerCase(),
        keywords: kw.toLowerCase().split(/\s+/), brands: detectBrands(kw),
        urlStore: "aliexpress", notes,
      };
    }
    // generic external URL — use slug tokens
    const slug = input
      .replace(/^https?:\/\//, "")
      .replace(/\?.*$/, "")
      .replace(/[-_/]+/g, " ")
      .replace(/\.[a-z]{2,4}($|\s)/g, " ");
    const kw = slug.replace(/\s+/g, " ").trim().slice(0, 60);
    notes.push("External URL detected — keywords taken from slug");
    return {
      raw: input, type: "URL", language, normalized: kw || "product",
      keywords: (kw || "product").split(/\s+/), brands: detectBrands(kw),
      urlStore: "external", notes,
    };
  }

  // keyword query
  let normalized = input.toLowerCase();
  if (language === "fa") {
    normalized = translateQueryFaToEn(input);
    notes.push("Persian query detected — mapped via fa→en shopping lexicon");
  }

  // price intent: "under 50", "زیر 50", "< 50"
  let priceCapUsd: number | undefined;
  const priceRe = /(?:under|below|max|<|زیر|تا)\s*\$?(\d[\d.,]*)/i;
  const pm = normalizePersianDigits(input).match(priceRe);
  if (pm) {
    const n = Number(pm[1].replace(/,/g, ""));
    if (Number.isFinite(n) && n > 0) {
      if (n >= 1000) {
        // treat as Toman -> USD
        priceCapUsd = Math.round((n * 10) / 2_925_500 * 100) / 100;
        notes.push(`Price intent: under ${n} Toman ≈ $${priceCapUsd}`);
      } else {
        priceCapUsd = n;
        notes.push(`Price intent: under $${n}`);
      }
    }
  }

  const brands = detectBrands(normalized);
  if (brands.length > 0) notes.push(`Brands detected: ${brands.join(", ")}`);

  const category = detectCategory(normalized);
  if (category) notes.push(`Category: ${category}`);

  const keywords = normalized.split(/\s+/).filter((w) => w.length > 0);
  return {
    raw: input, type: "KEYWORD", language, normalized,
    keywords, brands, priceCapUsd, category, notes,
  };
}

function extractParam(url: string, names: string[]): string | null {
  for (const n of names) {
    const m = url.match(new RegExp(`[?&]${n}=([^&#]+)`, "i"));
    if (m) return decodeURIComponent(m[1].replace(/\+/g, " "));
  }
  return null;
}

function detectBrands(text: string): string[] {
  const found: string[] = [];
  for (const b of BRANDS) {
    if (text.includes(b)) found.push(b);
  }
  return found;
}

const CATEGORIES: Array<[RegExp, string]> = [
  [/earbud|airpod|headphone|headset|ear ?phone/i, "Audio"],
  [/laptop|macbook|notebook/i, "Computers"],
  [/phone|iphone|galaxy|mobile/i, "Phones"],
  [/tablet|ipad/i, "Tablets"],
  [/watch/i, "Wearables"],
  [/camera|canon|nikon/i, "Cameras"],
  [/keyboard|mouse|monitor|pc/i, "Accessories"],
  [/playstation|xbox|console|game/i, "Gaming"],
  [/shoes|sneaker/i, "Fashion"],
  [/power ?bank|charger|cable/i, "Power"],
  [/vacuum|microwave|refrigerator/i, "Home"],
];

function detectCategory(text: string): string | undefined {
  for (const [re, cat] of CATEGORIES) {
    if (re.test(text)) return cat;
  }
  return undefined;
}

// ---------- 2) Dedup ----------

function signature(o: RawOffer): string {
  const tokens = o.title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
  const brand = tokens.find((t) => BRANDS.includes(t)) || "";
  const core = tokens
    .filter((t) => t !== brand && !/^\d+$/.test(t))
    .sort()
    .slice(0, 3)
    .join("+");
  return `${brand}|${core || tokens.slice(0, 3).sort().join("+")}`;
}

function dedup(items: RawOffer[]): { unique: RawOffer[]; duplicatesMerged: number } {
  const bySig = new Map<string, RawOffer & { dupCount: number }>();
  let merged = 0;
  for (const o of items) {
    const sig = signature(o);
    const existing = bySig.get(sig);
    if (existing) {
      merged++;
      existing.dupCount++;
      // keep the cheapest priced offer; prefer priced over unpriced
      const newPrice = o.priceUsd ?? Infinity;
      const oldPrice = existing.priceUsd ?? Infinity;
      if (newPrice < oldPrice) {
        bySig.set(sig, { ...o, dupCount: existing.dupCount });
      }
    } else {
      bySig.set(sig, { ...o, dupCount: 1 });
    }
  }
  return {
    unique: Array.from(bySig.values()).map((v) => {
      const { dupCount, ...rest } = v;
      return { ...rest, dupCount };
    }),
    duplicatesMerged: merged,
  };
}

// ---------- 3) Ranking ----------

function relevanceScore(keywords: string[], title: string): number {
  const titleTokens = new Set(
    title.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/)
  );
  if (keywords.length === 0) return 0.5;
  let hit = 0;
  for (const k of keywords) {
    if (k.length > 1 && titleTokens.has(k)) hit++;
  }
  return hit / keywords.length;
}

function rankItems(
  unique: Array<RawOffer & { dupCount?: number }>,
  keywords: string[],
  storeModes: Record<string, string>
): Array<RawOffer & { dupCount?: number; matchScore: number }> {
  const prices = unique.map((u) => u.priceUsd ?? 0);
  const minP = Math.min(...prices, 1);
  const maxP = Math.max(...prices, 1);

  return unique
    .map((u) => {
      const rel = relevanceScore(keywords, u.title);
      const rating = u.rating !== null ? u.rating / 5 : 0.6; // unrated -> neutral
      const reviews =
        u.reviews !== null
          ? Math.min(Math.log10(u.reviews + 1) / 5, 1)
          : 0.3;
      const priceComp = u.priceUsd
        ? 1 - (u.priceUsd - minP) / Math.max(maxP - minP, 0.01)
        : 0.5;
      // prefer genuinely-fetched offers over simulated ones
      const modeAdj = storeModes[u.store] === "LIVE" ? 0.08 : -0.18;
      const score =
        RANKING_WEIGHTS.relevance * rel +
        RANKING_WEIGHTS.rating * rating +
        RANKING_WEIGHTS.reviews * reviews +
        RANKING_WEIGHTS.priceCompetitiveness * priceComp +
        modeAdj;
      return { ...u, matchScore: Math.round(Math.min(Math.max(score, 0), 1) * 100) };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}

// ---------- 4) Full pipeline ----------

export interface SmartSearchOutput {
  classified: ClassifiedQuery;
  stores: StoreResult[];
  items: UnifiedItem[];
  fx: Awaited<ReturnType<typeof getFxQuote>>;
  translation: { hits: number; misses: number; engine: string; ms: number };
  rawCount: number;
  uniqueCount: number;
  duplicatesMerged: number;
  totalMs: number;
  warnings: string[];
  logId: number | null;
  blocked?: PolicyDecision;
}

export async function runSmartSearch(
  rawQuery: string,
  opts: { limit?: number; translateTop?: number; storeFilter?: StoreId[] } = {}
): Promise<SmartSearchOutput> {
  const t0 = Date.now();
  const { limit = 12, translateTop = 16, storeFilter } = opts;
  const warnings: string[] = [];

  const classified = classifyQuery(rawQuery);
  if (!classified.normalized || classified.normalized.trim().length === 0) {
    classified.normalized = classified.raw.toLowerCase();
    warnings.push("Query produced empty keywords — falling back to raw input");
  }

  // Checkpoint 1 — Pre-search policy gate (zero scraping, caching, or LLM calls)
  const queryDecision = evaluateQuery(classified.raw, classified.normalized);
  if (isBlockedDecision(queryDecision)) {
    const fx = await getFxQuote();
    const totalMs = Date.now() - t0;
    let logId: number | null = null;
    try {
      const log = await db.searchLog.create({
        data: {
          queryRaw: classified.raw,
          queryType: classified.type,
          language: classified.language,
          normalized: classified.normalized,
          keywordsUsed: classified.keywords.join(" "),
          category: classified.category ?? null,
          totalMs,
          resultsRaw: 0,
          resultsUnique: 0,
          duplicatesMerged: 0,
          storesJson: JSON.stringify([]),
          metaJson: JSON.stringify({
            policyAction: queryDecision.action,
            policyCode: queryDecision.code,
            fx: { usdIrr: fx.usdIrr, source: fx.source },
            notes: classified.notes,
            warnings,
          }),
        },
      });
      logId = log.id;
    } catch (err) {
      warnings.push("SearchLog persistence failed: " + (err instanceof Error ? err.message : err));
    }

    return {
      classified,
      stores: [],
      items: [],
      fx,
      translation: { hits: 0, misses: 0, engine: "policy-blocked", ms: 0 },
      rawCount: 0,
      uniqueCount: 0,
      duplicatesMerged: 0,
      totalMs,
      warnings,
      logId,
      blocked: queryDecision,
    };
  }

  // fan-out (each adapter never throws; returns SIM on failure)
  const adapters = [amazonAdapter, ebayAdapter, aliexpressAdapter].filter(
    (a) => !storeFilter || storeFilter.includes(a.id)
  );
  const stores: StoreResult[] = await Promise.all(
    adapters.map((a) => a.search(classified.normalized, { limit }))
  );

  // Checkpoint 3 — Post-fetch offer scrubber (BEFORE cache upsert, dedup, rank, translate)
  // Simulated (SIM) fallback offers are never shown to shoppers or cached as products:
  // a store that couldn't be reached is reported as unavailable instead.
  const unavailable = stores.filter((s) => s.mode !== "LIVE");
  for (const s of unavailable) {
    warnings.push(`${s.store} unavailable right now — its results are not shown`);
  }
  const allRaw: RawOffer[] = stores
    .filter((s) => s.mode === "LIVE")
    .flatMap((s) => s.items)
    .filter((o) => !/^KRW-/.test(o.externalId));
  const policyNoticeByKey = new Map<string, string>();
  const raw: RawOffer[] = [];
  let scrubbedCount = 0;

  for (const o of allRaw) {
    const decision = evaluateOffer({
      title: o.title,
      url: o.url,
      category: classified.category ?? null,
      priceUsd: o.priceUsd,
    });
    if (isBlockedDecision(decision)) {
      scrubbedCount++;
      continue;
    }
    raw.push(o);
    if (decision.action === "ALLOW_WITH_NOTICE" && decision.noticeFa) {
      policyNoticeByKey.set(`${o.store}:${o.externalId}`, decision.noticeFa);
    }
  }
  if (scrubbedCount > 0) {
    warnings.push(`${scrubbedCount} restricted offers removed by policy guardrail`);
  }

  // best-effort persistence of compliant offers into the PDP product cache
  upsertProductCache(raw, classified.category);
  const deduped = dedup(raw);
  const duplicatesMerged = deduped.duplicatesMerged;
  let unique = deduped.unique;

  if (classified.priceCapUsd !== undefined) {
    const preCap = unique;
    const filtered = unique.filter(
      (u) => u.priceUsd !== null && u.priceUsd <= classified.priceCapUsd!
    );
    if (filtered.length > 0) {
      if (preCap.length - filtered.length > 0) {
        warnings.push(`${preCap.length - filtered.length} items above price cap removed`);
      }
      unique = filtered;
    } else {
      warnings.push("Price cap filtered everything out — cap ignored");
    }
  }

  const storeModes: Record<string, string> = {};
  for (const s of stores) storeModes[s.store] = s.mode;

  const ranked = rankItems(unique, classified.keywords, storeModes);

  // FX quote
  const fx = await getFxQuote();

  // translation of top items (cached permanently)
  const top = ranked.slice(0, translateTop);
  const translation = await translateTitles(top.map((t) => t.title));

  const items: UnifiedItem[] = top.map((t, i) => {
    const policyNoticeFa = policyNoticeByKey.get(`${t.store}:${t.externalId}`);
    return {
      rank: i + 1,
      store: t.store,
      mode: stores.find((s) => s.store === t.store)?.mode ?? "LIVE",
      externalId: t.externalId,
      title: t.title,
      titleFa: translation.map.get(t.title) ?? null,
      url: t.url,
      image: t.image,
      priceUsd: t.priceUsd,
      priceIrr: t.priceUsd !== null ? usdToIrr(t.priceUsd, fx.usdIrr) : null,
      rating: t.rating,
      reviews: t.reviews,
      soldCount: t.soldCount ?? null,
      sponsored: t.sponsored ?? false,
      matchScore: t.matchScore,
      duplicateCount: Math.max(t.dupCount ?? 1, 1),
      ...(policyNoticeFa ? { policyNoticeFa } : {}),
    };
  });

  const totalMs = Date.now() - t0;

  // persist telemetry
  let logId: number | null = null;
  try {
    const log = await db.searchLog.create({
      data: {
        queryRaw: classified.raw,
        queryType: classified.type,
        language: classified.language,
        normalized: classified.normalized,
        keywordsUsed: classified.keywords.join(" "),
        category: classified.category ?? null,
        totalMs,
        resultsRaw: raw.length,
        resultsUnique: unique.length,
        duplicatesMerged,
        storesJson: JSON.stringify(
          stores.map((s) => ({
            store: s.store, mode: s.mode, ms: s.ms,
            fetched: s.fetched, queryUsed: s.queryUsed, error: s.error ?? null,
          }))
        ),
        metaJson: JSON.stringify({
          policyAction: queryDecision.action,
          policyCode: queryDecision.code,
          policyScrubbed: scrubbedCount,
          fx: { usdIrr: fx.usdIrr, source: fx.source },
          translation: { hits: translation.hits, misses: translation.misses, engine: translation.engine },
          rankingWeights: RANKING_WEIGHTS,
          notes: classified.notes,
          warnings,
        }),
      },
    });
    logId = log.id;
  } catch (err) {
    warnings.push("SearchLog persistence failed: " + (err instanceof Error ? err.message : err));
  }

  return {
    classified,
    stores,
    items,
    fx,
    translation,
    rawCount: raw.length,
    uniqueCount: unique.length,
    duplicatesMerged,
    totalMs,
    warnings,
    logId,
  };
}
