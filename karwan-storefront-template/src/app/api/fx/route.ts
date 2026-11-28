import { NextResponse } from "next/server";
import { getFxQuote } from "@/lib/catalog/fx";

export const dynamic = "force-dynamic";

export async function GET() {
  const quote = await getFxQuote();
  return NextResponse.json({
    usdIrr: quote.usdIrr,
    usdToman: Math.round(quote.usdIrr / 10),
    source: quote.source,
    ageMinutes: quote.ageMinutes,
    fetchedAt: quote.fetchedAt.toISOString(),
  });
}
