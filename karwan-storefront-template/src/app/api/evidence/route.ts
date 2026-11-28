import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

interface StoreEntry {
  store: string;
  mode: string;
  ms: number;
  fetched: number;
  error?: string | null;
}

export async function GET() {
  try {
    const [logs, totalSearches] = await Promise.all([
      db.searchLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
      db.searchLog.count(),
    ]);

    const recent = logs.map((l) => {
      let stores: StoreEntry[] = [];
      try {
        stores = JSON.parse(l.storesJson) as StoreEntry[];
      } catch {
        stores = [];
      }
      return {
        id: l.id,
        queryRaw: l.queryRaw,
        queryType: l.queryType,
        language: l.language,
        normalized: l.normalized,
        totalMs: l.totalMs,
        resultsRaw: l.resultsRaw,
        resultsUnique: l.resultsUnique,
        duplicatesMerged: l.duplicatesMerged,
        createdAt: l.createdAt.toISOString(),
        stores,
      };
    });

    const allStores = recent.flatMap((r) => r.stores);
    const liveShare =
      allStores.length > 0
        ? Math.round(
            (allStores.filter((s) => s.mode === "LIVE").length / allStores.length) * 100
          )
        : 0;

    return NextResponse.json({
      totalSearches,
      recent,
      aggregates: {
        liveSharePercent: liveShare,
        avgTotalMs:
          recent.length > 0
            ? Math.round(recent.reduce((a, r) => a + r.totalMs, 0) / recent.length)
            : null,
      },
    });
  } catch (err) {
    console.error("evidence route error:", err);
    return NextResponse.json(
      { error: "evidence failed", detail: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
