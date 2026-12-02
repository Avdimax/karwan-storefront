// Collection detail — a live smart search with editorial framing.
import Link from "next/link";
import { notFound } from "next/navigation";
import { COLLECTIONS } from "@/lib/site";
import { runSmartSearch } from "@/lib/catalog/engine";
import { PageHeader } from "@/components/kit/PageHeader";
import { ProductGrid, countPriced } from "@/components/kit/ProductGrid";
import { toPersianDigits } from "@/components/storefront/shared";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = COLLECTIONS.find((x) => x.slug === slug);
  return { title: c ? c.titleFa : "مجموعه" };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = COLLECTIONS.find((x) => x.slug === slug);
  if (!c) notFound();

  const result = await runSmartSearch(c.query, { limit: 12, translateTop: 24 });
  const count = countPriced(result.items);

  return (
    <div className="min-h-[70vh] bg-paper pb-12">
      <PageHeader crumbs={[{ href: "/collections", labelFa: "همه‌ی مجموعه‌ها" }]} title={c.titleFa} subtitle={c.blurbFa} />

      <div className="mx-auto max-w-[1500px] px-3 py-4 sm:px-6">
        <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
          <p className="font-bold text-ink">{toPersianDigits(count)} کالا</p>
          <Link
            href={`/search?q=${encodeURIComponent(c.query)}`}
            className="ms-auto text-[13px] font-semibold text-turquoise hover:underline"
          >
            فیلتر و مرتب‌سازی در جست‌وجو
          </Link>
        </div>
        {count === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center">
            <p className="font-bold text-ink">فروشگاه‌ها همین حالا نتیجه‌ای برنگرداندند.</p>
            <p className="mt-1 text-sm text-muted-foreground">چند دقیقه‌ی دیگر دوباره امتحان کنید یا همین عبارت را در جست‌وجو باز کنید.</p>
          </div>
        ) : (
          <ProductGrid items={result.items} usdIrr={result.fx.usdIrr} />
        )}
      </div>
    </div>
  );
}
