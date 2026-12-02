// Titled product row: header + "see all" + Carousel of ProductTiles + source line.
import Link from "next/link";
import { Carousel } from "@/components/kit/Carousel";
import { ProductTile } from "@/components/kit/ProductTile";
import { STORE_META, toPersianDigits } from "@/components/storefront/shared";
import type { RailPayload } from "@/lib/catalog/rails";

function minutesAgoFa(iso: string | null): string | null {
  if (!iso) return null;
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 1) return "همین حالا";
  if (min < 60) return `${toPersianDigits(min)} دقیقه پیش`;
  const h = Math.round(min / 60);
  return `${toPersianDigits(h)} ساعت پیش`;
}

export function ProductCarousel({ rail, usdIrr }: { rail: RailPayload; usdIrr: number }) {
  const { def, items } = rail;
  const meta = STORE_META[def.store];
  const ago = minutesAgoFa(rail.fetchedAt);
  const seeAll = `/search?q=${encodeURIComponent(def.query)}&stores=${def.store}`;

  return (
    <section aria-labelledby={`rail-${def.id}`} className="rounded-xl bg-white px-4 pb-4 pt-4 sm:px-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 id={`rail-${def.id}`} className="text-lg font-extrabold text-ink sm:text-xl">
            {def.titleFa}
          </h2>
          <Link href={seeAll} className="text-[13px] font-semibold text-turquoise underline-offset-4 hover:underline">
            مشاهده همه نتایج
          </Link>
        </div>
        <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
          {def.noteFa}
          {ago && <span>· به‌روزشده {ago}</span>}
        </p>
      </div>

      <Carousel label={def.titleFa} className="mt-3">
        {items.map((it) => (
          <ProductTile key={`${it.store}:${it.externalId}`} item={it} usdIrr={usdIrr} />
        ))}
      </Carousel>
    </section>
  );
}
