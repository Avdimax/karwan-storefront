// Dynamic PDP — source offer → bilingual card with landed-cost transparency.
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ChevronLeft,
  Compass,
  ExternalLink,
  Info,
  Package,
  Plane,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { getProduct, getRelated, ensureDescriptionFa } from "@/lib/pdp";
import { getFxQuote } from "@/lib/catalog/fx";
import {
  CORE_HUB_SUGGESTIONS,
  STORE_META,
  type StoreId,
} from "@/components/storefront/shared";
import { landedCost } from "@/lib/landed";
import { fmtTomanFa, fmtUsdClean, toPersianDigits } from "@/components/storefront/shared";
import { LandedTable } from "@/components/kit/LandedTable";
import { AddToCart } from "@/components/kit/AddToCart";
import { Carousel } from "@/components/kit/Carousel";
import { ProductTile } from "@/components/kit/ProductTile";
import { JsonLd } from "@/components/kit/JsonLd";

export const dynamic = "force-dynamic";

const STORE_IDS: StoreId[] = ["amazon", "ebay", "aliexpress"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ store: string; id: string }>;
}) {
  const { store, id } = await params;
  if (!STORE_IDS.includes(store as StoreId)) return { title: "کالا" };
  const p = await getProduct(store as StoreId, decodeURIComponent(id));
  if (!p) return { title: "کالا پیدا نشد" };
  return {
    title: (p.titleFa ?? p.title).slice(0, 80),
    description: `خرید ${p.title.slice(0, 100)} از ${STORE_META[p.store].fa} با کاروان — قیمت تمام‌شده‌ی تومانی تا درِ خانه.`,
  };
}

export default async function Pdp({
  params,
}: {
  params: Promise<{ store: string; id: string }>;
}) {
  const { store, id } = await params;
  if (!STORE_IDS.includes(store as StoreId)) notFound();
  const product = await getProduct(store as StoreId, decodeURIComponent(id));
  if (!product) notFound();

  const policy = product.policyDecision;
  if (policy.action === "HARD_EXCLUDE" || policy.action === "SOFT_EXCLUDE") {
    const isHard = policy.action === "HARD_EXCLUDE";
    const hubs = policy.suggestedHubs ?? CORE_HUB_SUGGESTIONS;
    return (
      <div dir="rtl" className="font-fa min-h-[70vh] bg-paper py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-3.5">
              <span
                className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                  isHard
                    ? "border border-gold/40 bg-ink text-gold-bright"
                    : "border border-border bg-paper-soft text-ink"
                }`}
              >
                {isHard ? (
                  <ShieldAlert className="h-6 w-6" aria-hidden="true" />
                ) : (
                  <Compass className="h-6 w-6 text-gold" aria-hidden="true" />
                )}
              </span>
              <div>
                <p className="text-xs font-semibold text-gold">
                  {isHard ? "محدودیت قانونی و گمرکی" : "خارج از حوزه ارسال هوایی"}
                </p>
                <h1 className="mt-1 text-xl font-extrabold text-ink sm:text-2xl">
                  {policy.titleFa ?? "این کالا قابل سفارش در کاروان نیست"}
                </h1>
              </div>
            </div>

            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              {policy.messageFa}
            </p>

            <div className="mt-6 border-t border-border pt-5">
              <p className="mb-3 text-xs font-bold text-ink">
                پیشنهادهای تخصصی و قابل ارسال کاروان:
              </p>
              <div className="flex flex-wrap gap-2">
                {hubs.map((hub) => (
                  <Link
                    key={hub.href}
                    href={hub.href}
                    className="inline-flex min-h-10 items-center rounded-full border border-border bg-paper-soft px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold hover:bg-gold/15"
                  >
                    {hub.labelFa}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-ink px-6 py-2.5 text-xs font-bold text-paper transition-colors hover:bg-gold hover:text-ink"
              >
                بازگشت به فروشگاه
              </Link>
              <Link
                href="/collections"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card px-5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-gold"
              >
                مشاهده دسته‌بندی‌ها
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const [fx, descriptionFa, related] = await Promise.all([
    getFxQuote(),
    ensureDescriptionFa(product),
    getRelated(product.store, product.externalId, product.title, 12),
  ]);

  // translated title — serve from TranslationCache if the engine already saw it
  let titleFa = product.titleFa;
  if (!titleFa) {
    const { translateTitles } = await import("@/lib/catalog/translate");
    const t = await translateTitles([product.title]);
    const hit = t.map.get(product.title) ?? null;
    titleFa = hit && hit !== product.title ? hit : null;
  }

  const meta = STORE_META[product.store];
  const landed = product.priceUsd !== null ? landedCost(product.priceUsd) : null;
  const landedToman = landed ? landed.total * fx.usdIrr : null;

  const specs: Array<{ k: string; v: string; ltr?: boolean }> =
    product.specs.length > 0
      ? product.specs.map((s) => ({ ...s, ltr: true }))
      : [
          { k: "فروشگاه مبدأ", v: `${meta.fa} (${meta.label})` },
          { k: "شناسه کالا در فروشگاه", v: product.externalId, ltr: true },
          ...(product.rating !== null ? [{ k: "امتیاز در فروشگاه", v: `${toPersianDigits(product.rating.toFixed(1))} از ۵` }] : []),
          ...(product.reviews !== null ? [{ k: "تعداد نظرها", v: toPersianDigits(product.reviews.toLocaleString("en-US")) }] : []),
          ...(product.soldCount ? [{ k: "فروش", v: product.soldCount, ltr: true }] : []),
          { k: "آخرین بررسی قیمت", v: new Date(product.lastSeenAt).toLocaleDateString("fa-IR") },
        ];

  return (
    <div className="min-h-[70vh] bg-paper pb-12">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Product",
              name: titleFa ?? product.title,
              description: product.title,
              image: product.image,
              sku: product.externalId,
              url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/product/${product.store}/${encodeURIComponent(product.externalId)}`,
              ...(product.rating !== null && product.reviews !== null
                ? {
                    aggregateRating: {
                      "@type": "AggregateRating",
                      ratingValue: product.rating,
                      reviewCount: product.reviews,
                    },
                  }
                : {}),
              ...(landedToman !== null
                ? {
                    offers: {
                      "@type": "Offer",
                      priceCurrency: "IRR",
                      price: Math.round(landedToman * 10),
                      availability: "https://schema.org/InStock",
                      url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/product/${product.store}/${encodeURIComponent(product.externalId)}`,
                    },
                  }
                : {}),
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "خانه",
                  item: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: meta.fa,
                  item: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/search?q=&stores=${product.store}`,
                },
                {
                  "@type": "ListItem",
                  position: 3,
                  name: titleFa ?? product.title,
                  item: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/product/${product.store}/${encodeURIComponent(product.externalId)}`,
                },
              ],
            },
          ],
        }}
      />
      {/* breadcrumb */}
      <nav aria-label="مسیر" className="mx-auto max-w-[1500px] px-4 pt-4 text-[12px] text-muted-foreground sm:px-6">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link href="/" className="hover:text-turquoise hover:underline">خانه</Link></li>
          <li aria-hidden="true"><ChevronLeft className="h-3 w-3 ltr:rotate-180" /></li>
          <li><Link href={`/search?q=&stores=${product.store}`} className="hover:text-turquoise hover:underline">{meta.fa}</Link></li>
          <li aria-hidden="true"><ChevronLeft className="h-3 w-3 ltr:rotate-180" /></li>
          <li className="max-w-[40ch] truncate text-ink/80" dir="auto">{titleFa ?? product.title}</li>
        </ol>
      </nav>

      <div className="mx-auto mt-4 max-w-[1500px] px-3 sm:px-6">
        <div className="grid grid-cols-1 gap-6 rounded-xl bg-white p-4 sm:p-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.2fr)_300px] lg:gap-8">
          {/* ============ gallery ============ */}
          <div className="lg:sticky lg:top-4 lg:self-start">
            <div className="flex aspect-square items-center justify-center rounded-lg bg-[#f6f7f9] p-6">
              <img
                src={product.image}
                alt={product.title}
                className="max-h-full max-w-full object-contain mix-blend-multiply"
              />
            </div>
          </div>

          {/* ============ info column ============ */}
          <div className="min-w-0">
            <a
              href={product.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-turquoise hover:underline"
            >
              <span className={`h-2 w-2 rounded-full ${meta.dot}`} aria-hidden="true" />
              مشاهده‌ی همین کالا در {meta.fa}
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <h1 className="mt-2 text-xl font-extrabold leading-9 text-ink sm:text-2xl" dir={titleFa ? "rtl" : "ltr"}>
              {titleFa ?? product.title}
            </h1>
            {titleFa && (
              <p dir="ltr" className="mt-1 text-sm leading-6 text-muted-foreground">
                {product.title}
              </p>
            )}

            {product.rating !== null && (
              <p className="mt-2 flex items-center gap-2 text-[13px] text-muted-foreground">
                <span className="font-bold text-ink">{toPersianDigits(product.rating.toFixed(1))}</span>
                <span className="text-saffron" aria-hidden="true">
                  {"★★★★★".slice(0, Math.round(product.rating))}
                  <span className="text-border">{"★★★★★".slice(Math.round(product.rating))}</span>
                </span>
                {product.reviews !== null && <span>({toPersianDigits(product.reviews.toLocaleString("en-US"))} نظر در {meta.fa})</span>}
              </p>
            )}

            <hr className="my-4 border-border" />

            {landedToman !== null && product.priceUsd !== null ? (
              <div>
                <p className="text-[13px] text-muted-foreground">قیمت تمام‌شده تا درِ خانه</p>
                <p className="mt-0.5 text-3xl font-extrabold text-ink">{fmtTomanFa(landedToman)}</p>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  قیمت در {meta.fa}: <span dir="ltr" className="font-sans font-semibold text-ink">{fmtUsdClean(product.priceUsd)}</span>
                  {" · "}شامل کرایه، گمرک و کارمزد
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">قیمت این کالا در فروشگاه مبدأ در دسترس نیست.</p>
            )}

            {policy.action === "ALLOW_WITH_NOTICE" && policy.noticeFa && (
              <div role="note" className="mt-4 flex items-start gap-2.5 rounded-lg border border-saffron/40 bg-saffron/10 px-4 py-3 text-xs leading-6 text-ink">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-saffron" aria-hidden="true" />
                <span>{policy.noticeFa}</span>
              </div>
            )}

            <section className="mt-6" aria-labelledby="about-title">
              <h2 id="about-title" className="text-base font-extrabold text-ink">درباره‌ی این کالا</h2>
              <p className="mt-2 text-sm leading-7 text-ink/85">{descriptionFa}</p>
            </section>

            <section className="mt-6" aria-labelledby="specs-title">
              <h2 id="specs-title" className="text-base font-extrabold text-ink">مشخصات</h2>
              <dl className="mt-2 overflow-hidden rounded-lg border border-border">
                {specs.map((s, i) => (
                  <div key={s.k} className={`grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-3 px-4 py-2.5 text-sm ${i % 2 === 0 ? "bg-[#f6f7f9]" : "bg-white"}`}>
                    <dt className="font-semibold text-ink">{s.k}</dt>
                    <dd dir={s.ltr ? "ltr" : undefined} className="min-w-0 break-words text-ink/80 rtl:text-right">{s.v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          {/* ============ buy box ============ */}
          <aside aria-label="خرید" className="lg:sticky lg:top-4 lg:self-start">
            <div className="rounded-xl border border-border p-4">
              {landedToman !== null && (
                <p className="text-2xl font-extrabold text-ink">{fmtTomanFa(landedToman)}</p>
              )}
              <ul className="mt-3 space-y-2.5 text-[13px] leading-5 text-ink/85">
                <li className="flex items-start gap-2"><Plane className="mt-0.5 h-4 w-4 shrink-0 text-turquoise" aria-hidden="true" />ارسال هوایی، ۷ تا ۱۲ روز کاری تا درِ خانه</li>
                <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-turquoise" aria-hidden="true" />نرخ ارز هنگام پرداخت قفل می‌شود</li>
                <li className="flex items-start gap-2"><Package className="mt-0.5 h-4 w-4 shrink-0 text-turquoise" aria-hidden="true" />خرید مستقیم از {meta.fa}، تجمیع در هاب اروپا</li>
              </ul>
              <div className="mt-4">
                <AddToCart
                  store={product.store}
                  externalId={product.externalId}
                  title={product.title}
                  titleFa={titleFa}
                  image={product.image}
                  url={product.url}
                  priceUsd={product.priceUsd}
                />
              </div>
              <p className="mt-3 text-center text-[11px] text-muted-foreground">پرداخت تومانی با زرین‌پال</p>
            </div>
          </aside>
        </div>

        {/* ============ landed breakdown ============ */}
        {landed && (
          <section aria-labelledby="landed-title" className="mt-5 grid grid-cols-1 gap-6 rounded-xl bg-white p-5 sm:p-8 lg:grid-cols-[1fr_1.2fr] lg:items-center">
            <div>
              <h2 id="landed-title" className="text-xl font-extrabold text-ink">این قیمت از کجا می‌آید؟</h2>
              <p className="mt-3 max-w-prose text-sm leading-7 text-muted-foreground">
                جدول کنار، قیمت تمام‌شده را ردیف‌به‌ردیف نشان می‌دهد: قیمت فروشگاه، کرایه‌ی هوایی، عوارض گمرکی و کارمزد کاروان. هزینه‌ی پنهانی در کار نیست.
              </p>
              <Link href="/journal/landed-price-explained" className="mt-4 inline-block text-sm font-semibold text-turquoise hover:underline">
                توضیح کامل محاسبه‌ی قیمت
              </Link>
            </div>
            <div className="rounded-lg border border-border p-4 sm:p-5">
              <LandedTable priceUsd={product.priceUsd ?? 0} usdIrr={fx.usdIrr} />
            </div>
          </section>
        )}

        {/* ============ related (same store, shared keywords, live-cached only) ============ */}
        {related.length >= 3 && (
          <section aria-labelledby="related-title" className="mt-5 rounded-xl bg-white px-4 pb-4 pt-5 sm:px-6">
            <h2 id="related-title" className="text-lg font-extrabold text-ink sm:text-xl">کالاهای مشابه در {meta.fa}</h2>
            <Carousel label={`کالاهای مشابه در ${meta.fa}`} className="mt-3">
              {related
                .filter((r) => r.priceUsd !== null)
                .map((r) => (
                  <ProductTile
                    key={r.externalId}
                    usdIrr={fx.usdIrr}
                    item={{
                      store: r.store,
                      externalId: r.externalId,
                      title: r.title,
                      titleFa: r.titleFa,
                      image: r.image,
                      priceUsd: r.priceUsd as number,
                      rating: r.rating,
                      reviews: r.reviews,
                    }}
                  />
                ))}
            </Carousel>
          </section>
        )}
      </div>
    </div>
  );
}
