// KARWAN home (v3 "Lapis & Saffron").
// Anatomy: hero slider → category cards overlapping it → smart-search stage →
// live product carousels interleaved with a second card row → how pricing works.
// Every price on this page comes from a live store fetch (see lib/catalog/rails.ts).
import Link from "next/link";
import { getFxQuote } from "@/lib/catalog/fx";
import { activeRails, getActiveRails, MIN_RAIL_ITEMS } from "@/lib/catalog/rails";
import { landedCost } from "@/lib/landed";
import { fmtTomanFa, fmtUsdClean, STORE_META, toPersianDigits } from "@/components/storefront/shared";
import { HeroSlider, type HeroSlide } from "@/components/kit/HeroSlider";
import { CategoryCard } from "@/components/kit/CategoryCard";
import { CARDS_ROW_1, CARDS_ROW_2 } from "@/lib/category-cards";
import { ProductCarousel } from "@/components/kit/ProductCarousel";
import { SmartSearchStage, type StageExample } from "@/components/kit/SmartSearchStage";

export const dynamic = "force-dynamic";

const SLIDES: HeroSlide[] = [
  {
    id: "gpu",
    kickerFa: "قطعات کامپیوتر",
    titleFa: "کارت گرافیک و قطعات، مستقیم از آمریکا",
    bodyFa: "سری RTX، پردازنده و حافظه‌ی NVMe را با قیمت نهایی تومانی، گمرک و ارسال هوایی مقایسه کنید.",
    ctaFa: "دیدن کارت‌های گرافیک",
    href: "/search?q=rtx+graphics+card",
    image: "/images/hero/gpu.jpg",
    imageAlt: "کارت گرافیک گیمینگ با نورپردازی",
    tone: "#05070c",
  },
  {
    id: "controller",
    kickerFa: "گیمینگ",
    titleFa: "دسته و لوازم کنسول، بدون واسطه",
    bodyFa: "دسته‌های اورجینال و نسخه‌های ویژه را از آمازون و علی‌اکسپرس، کنار هم ببینید.",
    ctaFa: "دیدن دسته‌های بازی",
    href: "/search?q=wireless+game+controller",
    image: "/images/hero/controller.jpg",
    imageAlt: "دسته بازی بی‌سیم سفید و بنفش",
    tone: "#06060a",
  },
  {
    id: "wheel",
    kickerFa: "شبیه‌سازی رانندگی",
    titleFa: "فرمان و پدال برای میز بازی شما",
    bodyFa: "تجهیزات سیم‌ریسینگ را با برآورد وزن و حمل هوایی، پیش از خرید بسنجید.",
    ctaFa: "دیدن فرمان‌ها",
    href: "/search?q=racing+wheel+pedals",
    image: "/images/hero/racing-wheel.jpg",
    imageAlt: "فرمان و پدال شبیه‌ساز رانندگی",
    tone: "#030304",
  },
  {
    id: "paste-link",
    kickerFa: "جست‌وجوی هوشمند",
    titleFa: "لینک کالا را بچسبانید، قیمت نهایی را ببینید",
    bodyFa: "لینک آمازون یا علی‌اکسپرس را در جست‌وجو بگذارید؛ کاروان همان کالا را پیدا می‌کند و قیمت تا ایران را حساب می‌کند.",
    ctaFa: "امتحان جست‌وجوی هوشمند",
    href: "#smart-search",
    image: "/images/catalog/laptop-pro.jpg",
    imageAlt: "لپ‌تاپ روی میز کار",
    tone: "#16233f",
  },
];


export default async function Home() {
  const [fx, rails] = await Promise.all([getFxQuote(), getActiveRails()]);
  const visible = rails.filter((r) => r.items.length >= MIN_RAIL_ITEMS);
  const stores = Array.from(new Set(activeRails().map((r) => r.store)));

  // Real examples for the search stage: the link example is a live listing from a rail.
  const linkSample = visible.find((r) => r.def.store === "amazon")?.items[0] ?? visible[0]?.items[0];
  const examples: StageExample[] = [
    { kind: "persian", typedFa: "هدفون بی‌سیم سونی", query: "هدفون بی‌سیم سونی", understoodFa: "به «sony wireless headphones» ترجمه و در همه‌ی فروشگاه‌ها جست‌وجو می‌شود." },
    linkSample
      ? { kind: "link", typedFa: linkSample.url, query: linkSample.url, understoodFa: `شناسه‌ی کالا از لینک ${STORE_META[linkSample.store].fa} خوانده می‌شود و همان کالا قیمت‌گذاری می‌شود.` }
      : { kind: "link", typedFa: "amazon.com/dp/…", query: "https://www.amazon.com/s?k=airpods+pro", understoodFa: "شناسه‌ی کالا از لینک خوانده می‌شود و همان کالا قیمت‌گذاری می‌شود." },
    { kind: "budget", typedFa: "کیبورد مکانیکی زیر ۶۰ دلار", query: "کیبورد مکانیکی زیر 60 دلار", understoodFa: "فقط کیبوردهای مکانیکی ارزان‌تر از ۶۰ دلار نشان داده می‌شوند." },
  ];

  // Worked pricing example from a real, live product.
  const priced = visible[0]?.items[0];
  const example = priced ? landedCost(priced.priceUsd) : null;

  const [first, second, ...rest] = visible;

  return (
    <div className="bg-paper pb-10">
      <HeroSlider slides={SLIDES} />

      <div className="relative z-10 mx-auto -mt-14 max-w-[1500px] space-y-5 px-3 sm:-mt-32 sm:px-5 lg:-mt-48">
        <div className="no-scrollbar -mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 xl:grid-cols-4">
          {CARDS_ROW_1.map((c) => (
            <div key={c.id} className="w-[80%] shrink-0 snap-start sm:w-auto">
              <CategoryCard card={c} />
            </div>
          ))}
        </div>

        <SmartSearchStage stores={stores} examples={examples} />

        {first && <ProductCarousel rail={first} usdIrr={fx.usdIrr} />}
        {second && <ProductCarousel rail={second} usdIrr={fx.usdIrr} />}

        <div className="no-scrollbar -mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 xl:grid-cols-4">
          {CARDS_ROW_2.map((c) => (
            <div key={c.id} className="w-[80%] shrink-0 snap-start sm:w-auto">
              <CategoryCard card={c} />
            </div>
          ))}
        </div>

        {rest.map((r) => (
          <ProductCarousel key={r.def.id} rail={r} usdIrr={fx.usdIrr} />
        ))}

        {visible.length === 0 && (
          <section className="rounded-xl bg-white p-6 text-center">
            <h2 className="text-lg font-extrabold text-ink">فهرست کالاها در حال به‌روزرسانی است</h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">
              ارتباط با فروشگاه‌ها چند لحظه طول می‌کشد. تا آن موقع از جست‌وجوی بالای صفحه استفاده کنید؛ نتیجه‌ها مستقیم از فروشگاه می‌آیند.
            </p>
          </section>
        )}

        {/* How pricing works — computed from a live listing, not an invented example */}
        {priced && example && (
          <section aria-labelledby="pricing-title" className="grid grid-cols-1 gap-6 rounded-xl bg-white p-5 sm:p-8 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <div>
              <h2 id="pricing-title" className="text-xl font-extrabold text-ink sm:text-2xl">
                قیمتی که می‌بینید، قیمتی است که می‌پردازید
              </h2>
              <p className="mt-3 max-w-prose text-sm leading-7 text-muted-foreground sm:text-base">
                هر قیمت تومانی در کاروان شامل قیمت فروشگاه، حمل هوایی، گمرک و کارمزد است. نرخ دلار هنگام ثبت سفارش قفل می‌شود.
              </p>
              <Link href="/journal/landed-price-explained" className="mt-4 inline-block text-sm font-semibold text-turquoise underline-offset-4 hover:underline">
                جزئیات محاسبه‌ی قیمت
              </Link>
            </div>

            <div className="rounded-lg border border-border">
              <div className="flex items-center gap-3 border-b border-border p-3">
                <img src={priced.image} alt="" className="h-14 w-14 shrink-0 rounded object-contain" />
                <div className="min-w-0">
                  <p dir="ltr" className="truncate text-start text-sm text-ink">{priced.title}</p>
                  <p className="text-[12px] text-muted-foreground">نمونه‌ی واقعی از {STORE_META[priced.store].fa}، هم‌اکنون</p>
                </div>
              </div>
              <dl className="divide-y divide-border text-sm">
                {[
                  ["قیمت در فروشگاه", example.item],
                  ["حمل هوایی بین‌المللی", example.shipping],
                  ["گمرک و ترخیص", example.customs],
                  ["کارمزد کاروان", example.service],
                ].map(([label, usd]) => (
                  <div key={label as string} className="flex items-center justify-between px-3 py-2.5">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="flex items-baseline gap-3">
                      <span className="text-ink">{fmtTomanFa((usd as number) * fx.usdIrr)}</span>
                      <span dir="ltr" className="w-20 text-end font-sans text-[12px] tabular-nums text-muted-foreground">{fmtUsdClean(usd as number)}</span>
                    </dd>
                  </div>
                ))}
                <div className="flex items-center justify-between bg-paper/60 px-3 py-3">
                  <dt className="font-bold text-ink">قیمت نهایی تا درِ خانه</dt>
                  <dd className="text-base font-extrabold text-ink">{fmtTomanFa(example.total * fx.usdIrr)}</dd>
                </div>
              </dl>
              <p className="px-3 pb-3 pt-2 text-[12px] text-muted-foreground">
                نرخ امروز: هر دلار {fmtTomanFa(fx.usdIrr)} · منبع: {fx.source.split(" ")[0]} · {toPersianDigits(visible.reduce((n, r) => n + r.items.length, 0))} کالای زنده در این صفحه
              </p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
