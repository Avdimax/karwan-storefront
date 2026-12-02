// The one product card used in every carousel.
// Data contract: only offers fetched live from a store reach this component,
// so the link always opens a real listing (PDP → exact marketplace URL).
import Link from "next/link";
import { Star } from "lucide-react";
import { landedTotal } from "@/lib/landed";
import { STORE_META, fmtTomanFa, fmtUsdClean, toPersianDigits, type StoreId } from "@/components/storefront/shared";

export interface ProductTileData {
  store: StoreId;
  externalId: string;
  title: string;
  titleFa: string | null;
  image: string;
  priceUsd: number;
  rating: number | null;
  reviews: number | null;
}

function compactCount(n: number): string {
  if (n >= 1000) return `${toPersianDigits((n / 1000).toFixed(n >= 10000 ? 0 : 1))} هزار`;
  return toPersianDigits(String(n));
}

export function ProductTile({ item, usdIrr }: { item: ProductTileData; usdIrr: number }) {
  const meta = STORE_META[item.store];
  const landed = landedTotal(item.priceUsd);
  const href = `/product/${item.store}/${encodeURIComponent(item.externalId)}`;
  const name = item.titleFa?.trim() || item.title;
  const nameIsLatin = !item.titleFa?.trim();

  return (
    <Link
      href={href}
      className="group/tile flex h-full flex-col rounded-lg bg-white p-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron sm:p-3"
    >
      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-md bg-[#f6f7f9] p-2">
        <img
          src={item.image}
          alt=""
          loading="lazy"
          className="max-h-full max-w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover/tile:scale-[1.04]"
        />
      </div>

      <p
        dir={nameIsLatin ? "ltr" : "rtl"}
        className="mt-2.5 line-clamp-2 min-h-[2.6rem] text-[13px] leading-5 text-ink group-hover/tile:text-turquoise group-hover/tile:underline"
        title={item.title}
      >
        {name}
      </p>

      {item.rating !== null && (
        <p className="mt-1 flex items-center gap-1 text-[12px] text-muted-foreground">
          <Star className="h-3.5 w-3.5 fill-saffron text-saffron" aria-hidden="true" />
          <span className="font-semibold text-ink">{toPersianDigits(item.rating.toFixed(1))}</span>
          {item.reviews !== null && item.reviews > 0 && <span>({compactCount(item.reviews)} نظر)</span>}
        </p>
      )}

      <div className="mt-auto pt-2">
        {landed !== null && (
          <p className="text-[15px] font-extrabold leading-6 text-ink">
            {fmtTomanFa(landed * usdIrr)}
          </p>
        )}
        <p className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span>قیمت تمام‌شده تا ایران</span>
          <span dir="ltr" className="font-sans tabular-nums">{fmtUsdClean(item.priceUsd)}</span>
        </p>
        <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-ink/70">
          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
          از {meta.fa}
        </p>
      </div>
    </Link>
  );
}

export function ProductTileSkeleton() {
  return (
    <div className="flex h-full flex-col rounded-lg bg-white p-3" aria-hidden="true">
      <div className="aspect-square animate-pulse rounded-md bg-paper" />
      <div className="mt-3 h-3 w-5/6 animate-pulse rounded bg-paper" />
      <div className="mt-2 h-3 w-3/5 animate-pulse rounded bg-paper" />
      <div className="mt-4 h-4 w-1/2 animate-pulse rounded bg-paper" />
    </div>
  );
}
