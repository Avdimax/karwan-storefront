// Deals — price-cap smart searches (the engine's price-intent feature, surfaced).
import Link from "next/link";
import { DEAL_TIERS } from "@/lib/site";
import { runSmartSearch } from "@/lib/catalog/engine";
import { PageHeader } from "@/components/kit/PageHeader";
import { ProductGrid, countPriced } from "@/components/kit/ProductGrid";
import { toPersianDigits } from "@/components/storefront/shared";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "پیشنهادهای امروز" };

export default async function DealsPage({ searchParams }: { searchParams: Promise<{ cap?: string }> }) {
  const sp = await searchParams;
  const cap = DEAL_TIERS.find((t) => t.cap === Number(sp.cap)) ?? DEAL_TIERS[1];
  const result = await runSmartSearch(`under ${cap.cap}`, { limit: 12, translateTop: 24 });
  const count = countPriced(result.items);

  return (
    <div className="min-h-[70vh] bg-paper pb-12">
      <PageHeader
        title="پیشنهادهای امروز"
        subtitle="کالاهای زیر یک سقف قیمت، زنده از فروشگاه‌ها؛ قیمت‌ها تمام‌شده تا ایران است."
      >
        <nav aria-label="سقف قیمت" className="flex flex-wrap gap-2">
          {DEAL_TIERS.map((t) => (
            <Link
              key={t.cap}
              href={`/deals?cap=${t.cap}`}
              aria-current={t.cap === cap.cap ? "page" : undefined}
              className={cn(
                "rounded-full border px-4 py-1.5 text-[13px] font-semibold transition-colors",
                t.cap === cap.cap ? "border-lapis bg-lapis text-white" : "border-border bg-white text-ink hover:border-lapis/50"
              )}
            >
              {t.fa}
            </Link>
          ))}
        </nav>
      </PageHeader>

      <div className="mx-auto max-w-[1500px] px-3 py-4 sm:px-6">
        <p className="mb-3 text-sm font-bold text-ink">{toPersianDigits(count)} کالا {cap.fa}</p>
        {count === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center">
            <p className="font-bold text-ink">همین حالا کالایی {cap.fa} پیدا نشد.</p>
            <p className="mt-1 text-sm text-muted-foreground">سقف بالاتری را امتحان کنید.</p>
          </div>
        ) : (
          <ProductGrid items={result.items} usdIrr={result.fx.usdIrr} />
        )}
      </div>
    </div>
  );
}
