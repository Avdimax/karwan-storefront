// Stores — one section per connected marketplace, filled with the same live, verified rails as home.
import Link from "next/link";
import { getFxQuote } from "@/lib/catalog/fx";
import { MIN_RAIL_ITEMS, ebayIsLive, getActiveRails } from "@/lib/catalog/rails";
import { STORE_META, type StoreId } from "@/components/storefront/shared";
import { PageHeader } from "@/components/kit/PageHeader";
import { ProductCarousel } from "@/components/kit/ProductCarousel";

export const metadata = { title: "فروشگاه‌ها" };
export const dynamic = "force-dynamic";

const STORE_COPY: Record<StoreId, { blurbFa: string; deliveryFa: string }> = {
  amazon: {
    blurbFa: "کالاهای اورجینال آمازون آمریکا؛ قطعات کامپیوتر، لوازم خانه و برندهای معتبر.",
    deliveryFa: "۷ تا ۱۲ روز کاری",
  },
  aliexpress: {
    blurbFa: "قیمت اقتصادی مستقیم از فروشندگان علی‌اکسپرس؛ گجت، لوازم جانبی و پوشیدنی.",
    deliveryFa: "۱۲ تا ۱۸ روز کاری",
  },
  ebay: {
    blurbFa: "آگهی‌های نو و کلکسیونی از فروشندگان ایبی.",
    deliveryFa: "۹ تا ۱۴ روز کاری",
  },
};

export default async function StoresPage() {
  const [fx, rails] = await Promise.all([getFxQuote(), getActiveRails()]);
  const stores: StoreId[] = ebayIsLive() ? ["amazon", "aliexpress", "ebay"] : ["amazon", "aliexpress"];

  return (
    <div className="min-h-[70vh] bg-paper pb-12">
      <PageHeader
        title="فروشگاه‌ها"
        subtitle="کاروان مستقیم از این فروشگاه‌ها خرید می‌کند. همه‌ی کالاها و قیمت‌های این صفحه زنده از خودِ فروشگاه دریافت شده‌اند."
      />

      <div className="mx-auto max-w-[1500px] space-y-8 px-3 py-5 sm:px-6">
        {stores.map((store) => {
          const meta = STORE_META[store];
          const copy = STORE_COPY[store];
          const storeRails = rails.filter((r) => r.def.store === store && r.items.length >= MIN_RAIL_ITEMS);
          return (
            <section key={store} aria-labelledby={`store-${store}`} className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl bg-white p-5">
                <div>
                  <h2 id={`store-${store}`} className="flex items-center gap-2 text-xl font-extrabold text-ink">
                    <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} aria-hidden="true" />
                    {meta.fa}
                    <span className="font-sans text-sm font-semibold text-muted-foreground">{meta.label}</span>
                  </h2>
                  <p className="mt-1 text-sm leading-7 text-muted-foreground">{copy.blurbFa}</p>
                  <p className="text-[13px] text-ink/80">زمان تحویل تا ایران: {copy.deliveryFa}</p>
                </div>
                <Link
                  href={`/search?q=&stores=${store}`}
                  className="inline-flex h-10 items-center rounded-full bg-saffron px-5 text-sm font-bold text-ink hover:bg-gold-bright"
                >
                  جست‌وجو در {meta.fa}
                </Link>
              </div>
              {storeRails.length === 0 ? (
                <p className="rounded-xl bg-white p-5 text-sm text-muted-foreground">
                  ردیف‌های این فروشگاه در حال به‌روزرسانی است؛ چند دقیقه‌ی دیگر دوباره سر بزنید.
                </p>
              ) : (
                storeRails.map((r) => <ProductCarousel key={r.def.id} rail={r} usdIrr={fx.usdIrr} />)
              )}
            </section>
          );
        })}
        {!ebayIsLive() && (
          <p className="text-center text-[13px] text-muted-foreground">ایبی به‌زودی اضافه می‌شود.</p>
        )}
      </div>
    </div>
  );
}
