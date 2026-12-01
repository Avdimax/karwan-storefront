// Unified catalog types — shared by adapters, engine and API routes.

export type StoreId = "amazon" | "ebay" | "aliexpress";

export type StoreMode = "LIVE" | "SIM" | "ERROR";

export interface RawOffer {
  store: StoreId;
  externalId: string; // ASIN / eBay itemID / AliExpress productId
  title: string;
  url: string;
  image: string;
  priceUsd: number | null;
  priceOriginal?: { amount: number; currency: string } | null;
  rating: number | null; // 0..5
  reviews: number | null;
  soldCount?: string | null; // e.g. "48 sold" (AliExpress)
  sponsored?: boolean;
}

export interface StoreResult {
  store: StoreId;
  mode: StoreMode;
  ms: number;
  queryUsed: string;
  fetched: number;
  items: RawOffer[];
  error?: string;
}

export interface SearchOptions {
  limit?: number;
  timeoutMs?: number;
}

export interface StoreAdapter {
  id: StoreId;
  label: string;
  /** Returns raw offers; implementations must never throw — return SIM/[] on failure. */
  search(query: string, opts?: SearchOptions): Promise<StoreResult>;
}

export type QueryType = "KEYWORD" | "URL";

export interface ClassifiedQuery {
  raw: string;
  type: QueryType;
  language: "fa" | "en";
  normalized: string; // english keywords used for the fan-out
  keywords: string[];
  category?: string;
  brands: string[];
  urlStore?: StoreId | "external";
  priceCapUsd?: number;
  notes: string[]; // human-readable explanation of what the engine understood
}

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
  matchScore: number; // 0..100
  duplicateCount: number; // how many similar offers were merged into this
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

export interface SearchTelemetry {
  totalMs: number;
  stores: StoreTelemetry[];
  rawCount: number;
  uniqueCount: number;
  duplicatesMerged: number;
  fx: { usdIrr: number; source: string; ageMinutes: number | null };
  translation: { hits: number; misses: number; engine: string; ms: number };
  ranking: { weights: Record<string, number>; notes: string[] };
  warnings: string[];
}
