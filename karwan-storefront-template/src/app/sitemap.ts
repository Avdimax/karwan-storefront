import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { COLLECTIONS } from "@/lib/site";

// product URLs change as rails refresh; rebuild the sitemap at most hourly
export const revalidate = 3600;

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const STATIC_ROUTES = [
  "",
  "/collections",
  "/deals",
  "/stores",
  "/faq",
  "/about",
  "/contact",
  "/legal",
  "/journal",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: `${BASE_URL}${path || "/"}`,
    lastModified: now,
    changeFrequency: path === "" ? "daily" : "weekly",
    priority: path === "" ? 1 : 0.6,
  }));

  for (const c of COLLECTIONS) {
    entries.push({
      url: `${BASE_URL}/collections/${c.slug}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    });
  }

  try {
    const articles = await db.article.findMany({
      select: { slug: true, publishedAt: true },
      orderBy: { publishedAt: "desc" },
    });
    for (const a of articles) {
      entries.push({
        url: `${BASE_URL}/journal/${a.slug}`,
        lastModified: a.publishedAt,
        changeFrequency: "monthly",
        priority: 0.5,
      });
    }
  } catch {
    // DB unavailable: static and collection entries still ship.
  }

  try {
    const products = await db.productCache.findMany({
      where: {
        priceUsd: { gt: 0 },
        image: { startsWith: "https://" },
        NOT: { externalId: { startsWith: "KRW-" } },
      },
      select: { store: true, externalId: true, lastSeenAt: true },
      orderBy: { lastSeenAt: "desc" },
      take: 500,
    });
    for (const p of products) {
      entries.push({
        url: `${BASE_URL}/product/${p.store}/${encodeURIComponent(p.externalId)}`,
        lastModified: p.lastSeenAt,
        changeFrequency: "daily",
        priority: 0.7,
      });
    }
  } catch {
    // DB unavailable: skip product pages.
  }

  return entries;
}
