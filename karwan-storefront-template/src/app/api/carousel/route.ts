import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { getCarousel } from "@/lib/catalog/carousel";
import type { StoreId } from "@/lib/catalog/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VALID_STORES: StoreId[] = ["amazon", "ebay", "aliexpress"];

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const store = (searchParams.get("store") || "") as StoreId;
  const refresh = searchParams.get("refresh") === "1";

  const limited = refresh
    ? rateLimit(req, { bucket: "carousel-refresh", limit: 3, windowMs: 60_000 })
    : rateLimit(req, { bucket: "carousel", limit: 30, windowMs: 60_000 });
  if (limited) return limited;

  if (!VALID_STORES.includes(store)) {
    return NextResponse.json(
      { error: "فروشگاه نامعتبر است." },
      { status: 400 }
    );
  }

  try {
    const payload = await getCarousel(store, refresh);
    return NextResponse.json(payload);
  } catch (err) {
    console.error("carousel route error:", err);
    return NextResponse.json(
      { error: "بارگذاری کالاها با خطا روبه‌رو شد." },
      { status: 500 }
    );
  }
}
