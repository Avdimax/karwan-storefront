// About — the model, the pipeline, the promise.
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata = { title: "About" };

const PIPELINE = [
  { k: "01", t: "Classify", d: "Keyword vs URL, Persian vs Latin, price intents parsed into hard caps." },
  { k: "02", t: "Normalize", d: "fa→en shopping lexicon, digit normalization, brand detection." },
  { k: "03", t: "Fan-out", d: "Three store adapters queried in parallel through the offshore fetch worker." },
  { k: "04", t: "Dedup", d: "Signature-based merge of identical listings; cheapest offer kept." },
  { k: "05", t: "Rank", d: "Relevance 45% · rating 25% · reviews 15% · price 15%." },
  { k: "06", t: "Price & translate", d: "USD→IRR at the live TGJU snapshot; Persian titles cached forever." },
];

export default function AboutPage() {
  return (
    <div className="min-h-[70vh]">
      <div className="bg-grid-dark bg-ink">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <p className="num-chip">✳ ABOUT / درباره</p>
          <h1 className="font-display-caps mt-2 max-w-3xl text-4xl font-bold text-paper sm:text-6xl">
            A trade caravan for the{" "}
            <span className="text-gold-grad">API era.</span>
          </h1>
          <p dir="rtl" className="font-fa mt-4 max-w-xl text-lg leading-8 text-paper/65">
            کاروان یک پلتفرم تجمیع خرید از فروشگاه‌های جهانی برای ایران است: یک جست‌وجو، سه فروشگاه،
            قیمت نهایی شفاف و تحویل با پست هوایی از هاب اروپا.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="space-y-6">
            <h2 className="font-display-caps text-2xl font-bold text-ink">The problem we chose</h2>
            <p className="text-[15px] leading-7 text-ink/80">
              Iranians can&apos;t open Amazon or eBay directly. Prices shown by resellers are opaque,
              customs math is invisible, and &quot;delivery in 2 weeks&quot; usually means &quot;nobody
              knows.&quot; KARWAN rebuilds that experience: search the world&apos;s stores from one
              bar, see every price in USD and Toman, and read the landed-cost table before you pay.
            </p>
            <h2 className="font-display-caps text-2xl font-bold text-ink">The architecture in one breath</h2>
            <p className="text-[15px] leading-7 text-ink/80">
              A Next.js storefront talks to a Laravel-class backend contract: smart-search engine,
              per-store adapters behind one interface, an offshore fetch worker for the stores that
              block Iranian traffic, permanent translation cache, TGJU FX snapshots, ZarinPal
              payments, Kavenegar SMS. Logistics stay with the operator&apos;s existing freight
              channel — the software only has to be honest about money and time.
            </p>
            <Link
              href="/collections"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 font-mono2 text-[11px] tracking-widest uppercase text-paper hover:bg-gold hover:text-ink"
            >
              try the engine <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2">
            {PIPELINE.map((p) => (
              <div key={p.k} className="bg-card p-5">
                <span className="font-display text-3xl font-bold text-gold/70">{p.k}</span>
                <p className="font-display-caps mt-2 font-bold text-ink">{p.t}</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{p.d}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
