// Deals — price-cap smart searches (the engine's price-intent feature, surfaced).
import Link from "next/link";
import { notFound } from "next/navigation";
import { DEAL_TIERS } from "@/lib/site";
import { runSmartSearch } from "@/lib/catalog/engine";
import { ProductCard } from "@/components/kit/ProductCard";
import { Reveal } from "@/components/kit/Reveal";

export const dynamic = "force-dynamic";
export const metadata = { title: "Deals" };

export default async function DealsPage({
  searchParams,
}: {
  searchParams: Promise<{ cap?: string }>;
}) {
  const sp = await searchParams;
  const cap = DEAL_TIERS.find((t) => t.cap === Number(sp.cap)) ?? DEAL_TIERS[1];

  const result = await runSmartSearch(`under ${cap.cap}`, { limit: 12, translateTop: 24 });
  if (!result) notFound();

  return (
    <div className="min-h-[70vh]">
      <div className="bg-grid-dark bg-ink">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <p className="num-chip">✳ DEALS</p>
          <h1 className="font-display-caps mt-2 text-4xl font-bold text-paper sm:text-5xl">
            Everything under{" "}
            <span className="text-gold-grad">${cap.cap}.</span>
          </h1>
          <p dir="rtl" className="font-fa mt-2 text-paper/60">{cap.fa} — رتبه‌بندی زنده بین سه فروشگاه</p>

          {/* tier tabs */}
          <div className="mt-6 flex flex-wrap gap-2">
            {DEAL_TIERS.map((t) => (
              <Link
                key={t.cap}
                href={`/deals?cap=${t.cap}`}
                className={`rounded-full border px-4 py-2 font-mono2 text-[11px] tracking-widest uppercase transition-colors ${
                  t.cap === cap.cap
                    ? "border-gold bg-gold text-ink"
                    : "border-line-dark text-paper/60 hover:border-gold/60 hover:text-gold-bright"
                }`}
              >
                under ${t.cap}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <p className="font-display font-bold text-ink">{result.items.length} offers ≤ ${cap.cap}</p>
          <span className="font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground">
            price intent parsed by the engine: “under {cap.cap}” → hard cap ${result.classified.priceCapUsd ?? cap.cap}
          </span>
          <Link
            href={`/search?q=under%20${cap.cap}`}
            className="ml-auto rounded-full border border-border bg-card px-3.5 py-1.5 font-mono2 text-[10px] tracking-widest uppercase text-ink hover:border-gold"
          >
            open in search
          </Link>
        </div>
        {result.items.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center">
            <p className="font-display font-bold text-ink">Nothing under ${cap.cap} right now.</p>
            <p className="mt-1 text-sm text-muted-foreground">Try a wider cap — live fetches rotate hourly.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
            {result.items.map((item, i) => (
              <ProductCard key={`${item.store}-${item.externalId}`} item={item} index={i} usdIrr={result.fx.usdIrr} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
