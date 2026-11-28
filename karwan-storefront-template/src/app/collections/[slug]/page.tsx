// Collection detail — a live smart search with editorial framing.
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { COLLECTIONS } from "@/lib/site";
import { runSmartSearch } from "@/lib/catalog/engine";
import { ProductCard } from "@/components/kit/ProductCard";
import { Reveal } from "@/components/kit/Reveal";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const c = COLLECTIONS.find((x) => x.slug === slug);
  return { title: c ? c.title : "Collection" };
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const c = COLLECTIONS.find((x) => x.slug === slug);
  if (!c) notFound();

  const result = await runSmartSearch(c.query, { limit: 12, translateTop: 24 });

  return (
    <div className="min-h-[70vh]">
      {/* header */}
      <div className="bg-grid-dark bg-ink">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <Link
            href="/collections"
            className="inline-flex items-center gap-1.5 font-mono2 text-[10px] tracking-widest uppercase text-paper/50 hover:text-gold-bright"
          >
            <ArrowLeft className="h-3 w-3" aria-hidden /> all collections
          </Link>
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <span className="text-5xl text-gold">{c.glyph}</span>
            <div>
              <h1 className="font-display-caps text-4xl font-bold text-paper sm:text-5xl">
                {c.title}
                <span dir="rtl" className="font-fa ml-3 align-middle text-lg font-medium tracking-normal normal-case text-gold-bright">
                  {c.titleFa}
                </span>
              </h1>
              <p className="mt-2 max-w-xl text-sm text-paper/55">{c.blurb}</p>
            </div>
            <div className="ml-auto rounded-xl border border-line-dark bg-ink-soft px-4 py-2.5 text-right font-mono2 text-[10px] tracking-widest uppercase text-paper/50">
              live query · {result.totalMs}ms
              <br />
              <span className="text-gold">{result.classified.normalized}</span>
            </div>
          </div>
        </div>
      </div>

      {/* results */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <p className="font-display font-bold text-ink">{result.items.length} ranked offers</p>
          <span className="font-mono2 text-[10px] tracking-widest uppercase text-muted-foreground">
            {result.rawCount} raw → {result.uniqueCount} unique · {result.duplicatesMerged} merged
          </span>
          <Link
            href={`/search?q=${encodeURIComponent(c.query)}`}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 font-mono2 text-[10px] tracking-widest uppercase text-ink hover:border-gold"
          >
            <RotateCcw className="h-3 w-3" aria-hidden /> refine in search
          </Link>
        </div>
        {result.items.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center">
            <p className="font-display font-bold text-ink">The engine returned nothing this time.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Live fetches rotate hourly — try again or open the query in search.
            </p>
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
