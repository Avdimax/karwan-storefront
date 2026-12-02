// Server-authoritative pricing. The client only ever sends line identity
// (store, externalId, qty); every number here is derived from ProductCache,
// the landed-cost model and the current FX quote.
import { z } from "zod";
import { db } from "@/lib/db";
import { landedCost } from "@/lib/landed";
import { getFxQuote } from "@/lib/catalog/fx";
import { evaluateOffer, isBlockedDecision } from "@/lib/catalog/guardrail";

export const STORES = ["amazon", "ebay", "aliexpress"] as const;

export const quoteLineSchema = z.object({
  store: z.enum(STORES),
  externalId: z.string().trim().min(1).max(64),
  qty: z.number().int().min(1).max(20),
});

export const quoteRequestSchema = z.object({
  lines: z.array(quoteLineSchema).min(1).max(30),
});

export type QuoteLineInput = z.infer<typeof quoteLineSchema>;

export type QuoteLineIssue = "NOT_FOUND" | "NO_PRICE" | "BLOCKED";

export interface QuoteLine {
  store: string;
  externalId: string;
  qty: number;
  ok: boolean;
  issue?: QuoteLineIssue;
  messageFa?: string;
  title?: string;
  titleFa?: string | null;
  image?: string;
  unitUsd?: number;
  unitLandedUsd?: number;
  lineUsd?: number;
  lineLandedUsd?: number;
}

export interface Quote {
  lines: QuoteLine[];
  ok: boolean; // every line orderable
  subtotalUsd: number;
  landedUsd: number;
  totalIrr: number;
  totalToman: number;
  fx: { usdIrr: number; source: string; ageMinutes: number | null };
}

const r2 = (n: number) => Math.round(n * 100) / 100;

const MSG: Record<QuoteLineIssue, string> = {
  NOT_FOUND: "این کالا در دسترس نیست؛ لطفاً آن را از سبد حذف کنید.",
  NO_PRICE: "قیمت این کالا فعلاً مشخص نیست.",
  BLOCKED:
    "این کالا به دلیل محدودیت‌های قانونی یا مقررات گمرکی و حمل هوایی، در کاروان قابل سفارش نیست.",
};

export async function buildQuote(input: QuoteLineInput[]): Promise<Quote> {
  // merge duplicate identities
  const merged = new Map<string, QuoteLineInput>();
  for (const l of input) {
    const k = `${l.store}:${l.externalId}`;
    const prev = merged.get(k);
    merged.set(k, prev ? { ...prev, qty: Math.min(prev.qty + l.qty, 20) } : { ...l });
  }
  const wanted = [...merged.values()];

  const [fx, rows] = await Promise.all([
    getFxQuote(),
    db.productCache.findMany({
      where: { OR: wanted.map((l) => ({ store: l.store, externalId: l.externalId })) },
    }),
  ]);
  const byKey = new Map(rows.map((r) => [`${r.store}:${r.externalId}`, r]));

  const lines: QuoteLine[] = wanted.map((l) => {
    const base = { store: l.store, externalId: l.externalId, qty: l.qty };
    const row = byKey.get(`${l.store}:${l.externalId}`);
    const fail = (issue: QuoteLineIssue): QuoteLine => ({
      ...base,
      ok: false,
      issue,
      messageFa: MSG[issue],
    });
    if (!row || l.externalId.startsWith("KRW-")) return fail("NOT_FOUND");
    if (row.priceUsd === null || !Number.isFinite(row.priceUsd) || row.priceUsd <= 0) {
      return fail("NO_PRICE");
    }
    const decision = evaluateOffer({
      title: row.titleFa ? `${row.title} ${row.titleFa}` : row.title,
      category: row.category,
      priceUsd: row.priceUsd,
    });
    if (isBlockedDecision(decision)) return fail("BLOCKED");

    const unitLanded = landedCost(row.priceUsd).total;
    return {
      ...base,
      ok: true,
      title: row.title,
      titleFa: row.titleFa,
      image: row.image,
      unitUsd: r2(row.priceUsd),
      unitLandedUsd: unitLanded,
      lineUsd: r2(row.priceUsd * l.qty),
      lineLandedUsd: r2(unitLanded * l.qty),
    };
  });

  const good = lines.filter((l) => l.ok);
  const subtotalUsd = r2(good.reduce((s, l) => s + (l.lineUsd ?? 0), 0));
  const landedUsd = r2(good.reduce((s, l) => s + (l.lineLandedUsd ?? 0), 0));
  const totalIrr = Math.round(landedUsd * fx.usdIrr);

  return {
    lines,
    ok: lines.length > 0 && lines.every((l) => l.ok),
    subtotalUsd,
    landedUsd,
    totalIrr,
    totalToman: Math.round(totalIrr / 10),
    fx: { usdIrr: fx.usdIrr, source: fx.source, ageMinutes: fx.ageMinutes },
  };
}
