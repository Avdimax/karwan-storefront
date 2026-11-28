import { NextRequest, NextResponse } from "next/server";
import { getCarousel } from "@/lib/catalog/carousel";
import type { StoreId } from "@/lib/catalog/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VALID_STORES: StoreId[] = ["amazon", "ebay", "aliexpress"];

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const store = (searchParams.get("store") || "") as StoreId;
  const refresh = searchParams.get("refresh") === "1";

  if (!VALID_STORES.includes(store)) {
    return NextResponse.json(
      { error: "store must be one of: amazon, ebay, aliexpress" },
      { status: 400 }
    );
  }

  try {
    const payload = await getCarousel(store, refresh);
    return NextResponse.json(payload);
  } catch (err) {
    console.error("carousel route error:", err);
    return NextResponse.json(
      { error: "carousel failed", detail: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
