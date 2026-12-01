// ProductCache persistence + PDP lookup with adapter fallback.
import { db } from "@/lib/db";
import {
  evaluateOffer,
  isBlockedDecision,
  type PolicyDecision,
} from "@/lib/catalog/guardrail";
import type { RawOffer, StoreId } from "@/lib/catalog/types";

export interface PdpProduct {
  store: StoreId;
  externalId: string;
  title: string;
  titleFa: string | null;
  descriptionFa: string | null;
  image: string;
  url: string;
  priceUsd: number | null;
  rating: number | null;
  reviews: number | null;
  soldCount: string | null;
  category: string | null;
  specs: Array<{ k: string; v: string }>;
  seenCount: number;
  lastSeenAt: string;
  policyDecision: PolicyDecision;
}

/** Fire-and-forget upsert of an offer into ProductCache (called from engine + carousel). */
export function upsertProductCache(offers: RawOffer[], category?: string): void {
  void (async () => {
    for (const o of offers) {
      if (!o.priceUsd && !o.image) continue;
      if (
        isBlockedDecision(
          evaluateOffer({
            title: o.title,
            url: o.url,
            category: category ?? null,
            priceUsd: o.priceUsd,
          })
        )
      ) {
        continue;
      }
      try {
        await db.productCache.upsert({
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
            soldCount: o.soldCount ?? null,
            category: category ?? null,
            specsJson: null,
          },
          update: {
            title: o.title,
            image: o.image,
            url: o.url,
            priceUsd: o.priceUsd,
            rating: o.rating,
            reviews: o.reviews,
            soldCount: o.soldCount ?? null,
            category: category ?? undefined,
            searchCount: { increment: 1 },
            lastSeenAt: new Date(),
          },
        });
      } catch {
        // non-fatal — cache is best-effort
      }
    }
  })();
}

function rowToPdp(row: {
  store: string;
  externalId: string;
  title: string;
  titleFa: string | null;
  descriptionFa: string | null;
  image: string;
  url: string;
  priceUsd: number | null;
  rating: number | null;
  reviews: number | null;
  soldCount: string | null;
  category: string | null;
  specsJson: string | null;
  searchCount: number;
  lastSeenAt: Date;
}): PdpProduct {
  let specs: Array<{ k: string; v: string }> = [];
  if (row.specsJson) {
    try {
      specs = JSON.parse(row.specsJson);
    } catch {
      specs = [];
    }
  }
  const policyDecision = evaluateOffer({
    title: row.title,
    url: row.url,
    category: row.category,
    priceUsd: row.priceUsd,
  });
  return {
    store: row.store as StoreId,
    externalId: row.externalId,
    title: row.title,
    titleFa: row.titleFa,
    descriptionFa: row.descriptionFa,
    image: row.image,
    url: row.url,
    priceUsd: row.priceUsd,
    rating: row.rating,
    reviews: row.reviews,
    soldCount: row.soldCount,
    category: row.category,
    specs,
    seenCount: row.searchCount,
    lastSeenAt: row.lastSeenAt.toISOString(),
    policyDecision,
  };
}

/** PDP lookup: ProductCache first; on miss, try adapters by id (SIM-safe), cache compliant result. */
export async function getProduct(
  store: StoreId,
  id: string
): Promise<PdpProduct | null> {
  const cached = await db.productCache.findUnique({
    where: { store_externalId: { store, externalId: id } },
  });
  if (cached) return rowToPdp(cached);

  // miss → adapter sweep (never throws; SIM fallback keeps PDP alive)
  const { amazonAdapter } = await import("@/lib/catalog/adapters/amazon");
  const { ebayAdapter } = await import("@/lib/catalog/adapters/ebay");
  const { aliexpressAdapter } = await import("@/lib/catalog/adapters/aliexpress");
  const adapter =
    store === "amazon" ? amazonAdapter : store === "ebay" ? ebayAdapter : aliexpressAdapter;

  const result = await adapter.search(id, { limit: 8 });
  const hit = result.items.find((it) => it.externalId === id) ?? result.items[0] ?? null;
  if (!hit) return null;

  // Checkpoint 4 — Evaluate offer policy BEFORE caching so restricted direct URLs return Policy UI cleanly
  const policyDecision = evaluateOffer({
    title: hit.title,
    url: hit.url,
    priceUsd: hit.priceUsd,
  });

  if (isBlockedDecision(policyDecision)) {
    return {
      store: hit.store,
      externalId: hit.externalId,
      title: hit.title,
      titleFa: null,
      descriptionFa: null,
      image: hit.image,
      url: hit.url,
      priceUsd: hit.priceUsd,
      rating: hit.rating,
      reviews: hit.reviews,
      soldCount: hit.soldCount ?? null,
      category: null,
      specs: [],
      seenCount: 1,
      lastSeenAt: new Date().toISOString(),
      policyDecision,
    };
  }

  try {
    const row = await db.productCache.upsert({
      where: { store_externalId: { store, externalId: hit.externalId } },
      create: {
        store: hit.store,
        externalId: hit.externalId,
        title: hit.title,
        image: hit.image,
        url: hit.url,
        priceUsd: hit.priceUsd,
        rating: hit.rating,
        reviews: hit.reviews,
        soldCount: hit.soldCount ?? null,
        category: null,
      },
      update: { lastSeenAt: new Date() },
    });
    return rowToPdp(row);
  } catch {
    return {
      store: hit.store,
      externalId: hit.externalId,
      title: hit.title,
      titleFa: null,
      descriptionFa: null,
      image: hit.image,
      url: hit.url,
      priceUsd: hit.priceUsd,
      rating: hit.rating,
      reviews: hit.reviews,
      soldCount: hit.soldCount ?? null,
      category: null,
      specs: [],
      seenCount: 1,
      lastSeenAt: new Date().toISOString(),
      policyDecision,
    };
  }
}

/** Related products for PDP — same store, same category, most-recently-seen (policy-filtered). */
export async function getRelated(
  store: StoreId,
  excludeId: string,
  category: string | null,
  n = 4
): Promise<PdpProduct[]> {
  const rows = await db.productCache.findMany({
    where: {
      store,
      externalId: { not: excludeId },
      ...(category ? { category } : {}),
    },
    orderBy: { lastSeenAt: "desc" },
    take: n * 2,
  });
  const allowedPrimary = rows
    .map(rowToPdp)
    .filter((p) => !isBlockedDecision(p.policyDecision));
  if (allowedPrimary.length >= n) return allowedPrimary.slice(0, n);

  const fill = await db.productCache.findMany({
    where: { store, externalId: { not: excludeId } },
    orderBy: { lastSeenAt: "desc" },
    take: n * 2,
  });
  const allowedFill = fill
    .map(rowToPdp)
    .filter((p) => !isBlockedDecision(p.policyDecision));
  const seen = new Set(allowedPrimary.map((p) => p.externalId));
  return [
    ...allowedPrimary,
    ...allowedFill.filter((p) =>
      seen.has(p.externalId) ? false : (seen.add(p.externalId), true)
    ),
  ].slice(0, n);
}

/**
 * Ensure a Persian description exists on the cached product (one LLM call,
 * persisted permanently — mirrors the TranslationCache strategy).
 */
export async function ensureDescriptionFa(product: PdpProduct): Promise<string> {
  if (isBlockedDecision(product.policyDecision)) {
    return product.policyDecision.messageFa ?? "";
  }
  if (product.descriptionFa && product.descriptionFa.length > 0) {
    return product.descriptionFa;
  }
  const facts: string[] = [];
  if (product.category) facts.push(`Category: ${product.category}`);
  if (product.rating) facts.push(`Rated ${product.rating}/5 on ${product.store}`);
  if (product.reviews) facts.push(`${product.reviews.toLocaleString("en-US")} reviews`);
  if (product.soldCount) facts.push(`${product.soldCount} on the source store`);

  let fa = "";
  try {
    const ZAI = (await import("z-ai-web-dev-sdk")).default;
    const zai = await ZAI.create();
    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: "user",
          content: `You write concise product descriptions in Persian (Farsi) for an Iranian cross-border shop.
Product: "${product.title}"
${facts.length ? facts.join("; ") : ""}
Write 2 short sentences (max 40 words) describing what the product is and why it is worth importing. No marketing fluff, no Latin transliteration of common words, keep brand/model names in Latin letters. Output only the Persian text.`,
        },
      ],
      thinking: { type: "disabled" },
    });
    fa = (completion.choices[0]?.message?.content ?? "").trim();
  } catch {
    fa = "";
  }
  if (!fa) {
    fa = `${product.titleFa ?? product.title} — این کالا از ${storeFaName(product.store)} با ارسال هوایی از هاب اروپا به ایران می‌رسد. قیمت نهایی شامل کرایه بین‌المللی، عوارض گمرکی و کارمزد خدمت است و پیش از پرداخت به تومان نمایش داده می‌شود.`;
  }
  try {
    await db.productCache.update({
      where: { store_externalId: { store: product.store, externalId: product.externalId } },
      data: { descriptionFa: fa },
    });
  } catch {
    // best-effort
  }
  return fa;
}

function storeFaName(store: StoreId): string {
  return store === "amazon" ? "آمازون" : store === "ebay" ? "ایبی" : "علی‌اکسپرس";
}
