// USD -> IRR rate service.
// Primary source: TGJU free-market indicator (live HTTP, no key required).
// Secondary: open.er-api.com (official-ish rate).
// Final fallback: research snapshot (see doc 01, section FX).
import { db } from "@/lib/db";
import { fetchText, toNum } from "./http";

export interface FxQuote {
  usdIrr: number;
  source: string; // tgju | er-api | snapshot
  fetchedAt: Date;
  ageMinutes: number | null;
}

const TTL_MINUTES = 60;
const SNAPSHOT_USD_IRR = 2_925_500; // TGJU snapshot captured 2026-11-26 (Rial per USD)

async function fetchFromTgju(timeoutMs: number): Promise<number | null> {
  try {
    const text = await fetchText(
      "https://api.tgju.org/v1/market/indicator/summary-table-data/price_dollar_rl/1",
      { timeoutMs, retries: 0 }
    );
    const json = JSON.parse(text) as { data?: string[][] };
    const row = json.data?.[0]?.[0]; // latest free-market price, Rial per USD
    return toNum(row);
  } catch {
    return null;
  }
}

async function fetchFromErApi(timeoutMs: number): Promise<number | null> {
  try {
    const text = await fetchText("https://open.er-api.com/v6/latest/USD", {
      timeoutMs,
      retries: 0,
    });
    const json = JSON.parse(text) as { rates?: Record<string, number> };
    const irr = json.rates?.IRR;
    return typeof irr === "number" ? irr : null;
  } catch {
    return null;
  }
}

/**
 * Get current USD->IRR quote with DB caching (TTL 60 min).
 * Never throws — always returns a quote (snapshot fallback).
 */
export async function getFxQuote(): Promise<FxQuote> {
  // 1) DB cache within TTL
  try {
    const latest = await db.fxRate.findFirst({ orderBy: { fetchedAt: "desc" } });
    if (latest) {
      const ageMin = (Date.now() - latest.fetchedAt.getTime()) / 60000;
      if (ageMin < TTL_MINUTES) {
        return {
          usdIrr: latest.usdIrr,
          source: latest.source,
          fetchedAt: latest.fetchedAt,
          ageMinutes: Math.round(ageMin),
        };
      }
    }
  } catch {
    // DB hiccup — continue to live fetch
  }

  // 2) Live sources in priority order
  let usdIrr = await fetchFromTgju(8000);
  let source = "tgju (free market)";
  if (!usdIrr) {
    usdIrr = await fetchFromErApi(8000);
    source = "open.er-api.com (official)";
  }
  if (!usdIrr) {
    usdIrr = SNAPSHOT_USD_IRR;
    source = "research snapshot";
  }

  // 3) Persist snapshot row (best effort)
  try {
    await db.fxRate.create({ data: { usdIrr, source } });
  } catch {
    // non-fatal
  }

  return { usdIrr, source, fetchedAt: new Date(), ageMinutes: 0 };
}

export function usdToIrr(usd: number, usdIrr: number): number {
  return Math.round(usd * usdIrr);
}
