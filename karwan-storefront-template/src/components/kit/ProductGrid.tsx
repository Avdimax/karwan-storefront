// Result grid for engine output — same ProductTile as the home rails and /search.
// Only priced offers are shown (the engine already drops non-LIVE stores and curated ids).
import { ProductTile } from "@/components/kit/ProductTile";
import type { StoreId } from "@/components/storefront/shared";

export interface GridOffer {
  store: StoreId;
  externalId: string;
  title: string;
  titleFa?: string | null;
  image: string;
  priceUsd: number | null;
  rating?: number | null;
  reviews?: number | null;
}

export function ProductGrid({ items, usdIrr }: { items: GridOffer[]; usdIrr: number }) {
  const priced = items.filter((i) => i.priceUsd !== null && i.priceUsd > 0 && /^https:\/\//.test(i.image));
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
      {priced.map((i) => (
        <ProductTile
          key={`${i.store}-${i.externalId}`}
          usdIrr={usdIrr}
          item={{
            store: i.store,
            externalId: i.externalId,
            title: i.title,
            titleFa: i.titleFa ?? null,
            image: i.image,
            priceUsd: i.priceUsd as number,
            rating: i.rating ?? null,
            reviews: i.reviews ?? null,
          }}
        />
      ))}
    </div>
  );
}

export function countPriced(items: GridOffer[]): number {
  return items.filter((i) => i.priceUsd !== null && i.priceUsd > 0 && /^https:\/\//.test(i.image)).length;
}
