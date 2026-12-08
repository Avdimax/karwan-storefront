// GET /api/search/suggest?q= — instant, cache-only suggestions for the omnibox.
// Never fans out to stores: answers come from ProductCache (only real, previously
// fetched listings), the department tree and the fa→en lexicon, so it stays fast.
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { classifyQuery } from "@/lib/catalog/engine";
import { getFxQuote } from "@/lib/catalog/fx";
import { evaluateQuery, isBlockedDecision } from "@/lib/catalog/guardrail";
import { DEPARTMENT_TREE } from "@/lib/site";
import { rateLimit } from "@/lib/rate-limit";
import { extractListingId } from "@/lib/catalog/resolve";
import type { StoreId } from "@/lib/catalog/types";

export const dynamic = "force-dynamic";

interface SuggestProduct {
  store: StoreId;
  externalId: string;
  title: string;
  titleFa: string | null;
  image: string;
  priceUsd: number;
}

export async function GET(req: NextRequest) {
  const limited = rateLimit(req, { bucket: "suggest", limit: 60, windowMs: 60_000 });
  if (limited) return limited;
  const raw = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 300);
  if (raw.length < 2) {
    return NextResponse.json({ interpretation: null, products: [], categories: [], link: null });
  }

  const classified = classifyQuery(raw);
  const policy = evaluateQuery(classified.raw, classified.normalized);
  if (isBlockedDecision(policy)) {
    return NextResponse.json({
      interpretation: { language: classified.language, normalized: classified.normalized, type: classified.type },
      blocked: { titleFa: policy.titleFa ?? null, messageFa: policy.messageFa ?? null },
      products: [],
      categories: [],
      link: null,
    });
  }

  // 1) pasted link → exact listing if we've already fetched it
  let link: { store: StoreId | "external"; id: string | null; product: SuggestProduct | null } | null = null;
  if (classified.type === "URL") {
    const parsed = extractListingId(raw);
    let product: SuggestProduct | null = null;
    if (parsed) {
      const row = await db.productCache
        .findUnique({ where: { store_externalId: { store: parsed.store, externalId: parsed.id } } })
        .catch(() => null);
      if (row && row.priceUsd) {
        product = {
          store: row.store as StoreId,
          externalId: row.externalId,
          title: row.title,
          titleFa: row.titleFa,
          image: row.image,
          priceUsd: row.priceUsd,
        };
      }
    }
    link = { store: parsed?.store ?? classified.urlStore ?? "external", id: parsed?.id ?? null, product };
  }

  // 2) products already seen live, matched on the English interpretation
  const terms = classified.normalized
    .split(/\s+/)
    .filter((t) => t.length >= 2 && /^[a-z0-9-]+$/i.test(t) && !["under", "new", "best", "cheap"].includes(t))
    .slice(0, 4);
  let products: SuggestProduct[] = [];
  if (classified.type === "KEYWORD" && terms.length > 0) {
    const rows = await db.productCache
      .findMany({
        where: {
          AND: terms.map((t) => ({ title: { contains: t, mode: "insensitive" as const } })),
          priceUsd: { gt: 0 },
          NOT: { externalId: { startsWith: "KRW-" } }, // never suggest curated placeholders
          image: { startsWith: "https://" },
        },
        orderBy: [{ searchCount: "desc" }, { lastSeenAt: "desc" }],
        take: 5,
      })
      .catch(() => []);
    products = rows.map((r) => ({
      store: r.store as StoreId,
      externalId: r.externalId,
      title: r.title,
      titleFa: r.titleFa,
      image: r.image,
      priceUsd: r.priceUsd as number,
    }));
  }

  // 3) departments / sub-categories whose names match (fa or en)
  const needle = raw.toLowerCase();
  const enNeedle = classified.normalized.toLowerCase();
  const categories: { labelFa: string; href: string; parentFa: string }[] = [];
  for (const dept of DEPARTMENT_TREE) {
    for (const sub of dept.subcategories) {
      const hay = `${sub.labelFa} ${sub.labelEn}`.toLowerCase();
      if (hay.includes(needle) || terms.some((t) => hay.includes(t)) || (enNeedle && hay.includes(enNeedle))) {
        categories.push({ labelFa: sub.labelFa, href: sub.href, parentFa: dept.titleFa });
      }
      if (categories.length >= 4) break;
    }
    if (categories.length >= 4) break;
  }

  const fx = await getFxQuote();
  return NextResponse.json({
    usdIrr: fx.usdIrr,
    interpretation: {
      type: classified.type,
      language: classified.language,
      normalized: classified.normalized,
      priceCapUsd: classified.priceCapUsd ?? null,
      brands: classified.brands,
      category: classified.category ?? null,
    },
    products,
    categories,
    link,
  });
}
