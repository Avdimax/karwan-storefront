import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { runSmartSearch } from "@/lib/catalog/engine";
import type { StoreId } from "@/lib/catalog/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VALID_STORES: StoreId[] = ["amazon", "ebay", "aliexpress"];

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, { bucket: "search", limit: 20, windowMs: 60_000 });
  if (limited) return limited;
  try {
    const body = (await req.json()) as {
      query?: string;
      limit?: number;
      translateTop?: number;
      stores?: string[];
    };

    const query = (body.query || "").trim();
    if (!query) {
      return NextResponse.json(
        { error: "عبارت جست‌وجو را وارد کنید.", code: "EMPTY_QUERY" },
        { status: 400 }
      );
    }

    const storeFilter =
      Array.isArray(body.stores) && body.stores.length > 0
        ? body.stores.filter((s): s is StoreId =>
            (VALID_STORES as string[]).includes(s)
          )
        : undefined;

    const result = await runSmartSearch(query, {
      limit: Math.min(body.limit ?? 12, 24),
      translateTop: Math.min(body.translateTop ?? 16, 24),
      storeFilter: storeFilter && storeFilter.length > 0 ? storeFilter : undefined,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("search route error:", err);
    return NextResponse.json(
      { error: "جست‌وجو با خطا روبه‌رو شد؛ لطفاً دوباره تلاش کنید." },
      { status: 500 }
    );
  }
}
