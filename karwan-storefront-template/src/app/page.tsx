// KARWAN home — Medagang Bento Hero, ShopQue Category Rail, Verticals & Live Store Carousels.
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Cpu,
  Flame,
  Footprints,
  Gamepad2,
  Headphones,
  Home as HomeIcon,
  Lock,
  Plane,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Watch,
} from "lucide-react";
import { getFxQuote } from "@/lib/catalog/fx";
import { getCarousel } from "@/lib/catalog/carousel";
import { db } from "@/lib/db";
import {
  CIRCLE_CATEGORIES,
  HERO_SPOTLIGHTS,
  HOW_IT_WORKS,
  SITE,
  type CircleCategoryIcon,
} from "@/lib/site";
import {
  CAMPAIGN_BENTO_ROW_1,
  CAMPAIGN_BENTO_ROW_2,
  QUAD_DISCOVERY_ROW_1,
  QUAD_DISCOVERY_ROW_2,
  THEMED_LINEUP_BANDS,
} from "@/lib/merchandising";
import { landedCost, landedTotal } from "@/lib/landed";
import {
  fmtTomanFa,
  fmtUsdClean,
  STORE_META,
  toPersianDigits,
} from "@/components/storefront/shared";
import { Ticker } from "@/components/kit/Ticker";
import { SearchPanel } from "@/components/kit/SearchPanel";
import { StoreRail } from "@/components/kit/StoreRail";
import { SectionHead } from "@/components/kit/SectionHead";
import { Reveal } from "@/components/kit/Reveal";
import { NewsletterForm } from "@/components/kit/NewsletterForm";
import { QuadCategoryGrid } from "@/components/kit/QuadCategoryGrid";
import { ThemedLineupBand } from "@/components/kit/ThemedLineupBand";
import { CampaignBentoGrid } from "@/components/kit/CampaignBentoGrid";

export const dynamic = "force-dynamic";

const CATEGORY_ICONS: Record<CircleCategoryIcon, React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>> = {
  Smartphone,
  Footprints,
  Cpu,
  Headphones,
  Gamepad2,
  Watch,
  Home: HomeIcon,
  Flame,
};

const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    titleFa: "تضمین ۱۰۰٪ اصالت کالا",
    subFa: "خرید مستقیم از فروشندگان رسمی جهانی",
  },
  {
    icon: Lock,
    titleFa: "نرخ تومانی قفل‌شده در تسویه",
    subFa: "بدون تغییر قیمت پس از ثبت سفارش",
  },
  {
    icon: Plane,
    titleFa: "حمل هوایی سریع ۷ تا ۱۲ روز",
    subFa: "تجمیع در هاب بین‌المللی با کد رهگیری",
  },
  {
    icon: ReceiptText,
    titleFa: "شفافیت کامل هزینه گمرک و ارسال",
    subFa: "محاسبه دقیق تمام هزینه‌ها پیش از پرداخت",
  },
] as const;

const VERTICAL_HUBS = [
  {
    slug: "digital-mobile",
    badgeFa: "هاب دیجیتال و موبایل",
    titleFa: "دیجیتال و موبایل با محاسبه رجیستری",
    bodyFa:
      "آیفون، پرچم‌داران سامسونگ، مک‌بوک و گجت‌های پرطرفدار با برآورد شفاف هزینه رجیستری و گمرک.",
    ctaFa: "مشاهده موبایل و دیجیتال",
    href: "/collections/phones",
    accent: "#38bdf8",
    dark: true,
    tags: ["iPhone & Galaxy", "محاسبه رجیستری", "تضمین آکبند"],
  },
  {
    slug: "sneakers-shoes",
    badgeFa: "هاب کفش و کتونی",
    titleFa: "کفش و کتونی اورجینال با راهنمای سایز اروپا/آمریکا",
    bodyFa:
      "کتونی‌های رانینگ نایک، نیوبالانس و جردن با بررسی اصالت و تطبیق دقیق سایز EU و US.",
    ctaFa: "مشاهده کتونی‌های اورجینال",
    href: "/search?q=nike+running+shoes",
    accent: "#ff5a36",
    dark: false,
    tags: ["Nike & New Balance", "سایز EU / US", "ضمانت اصالت"],
  },
  {
    slug: "pc-hardware",
    badgeFa: "هاب سخت‌افزار و گیمینگ",
    titleFa: "قطعات کامپیوتر و سخت‌افزار گیمینگ",
    bodyFa:
      "کارت گرافیک RTX سری ۵۰، پردازنده‌های رایزن، SSD NVMe و تجهیزات حرفه‌ای با حمل هوایی بیمه‌شده.",
    ctaFa: "مشاهده قطعات کامپیوتر",
    href: "/search?q=rtx+gpu+ssd",
    accent: "#a3e635",
    dark: true,
    tags: ["NVIDIA RTX", "AMD Ryzen", "حمل بیمه‌شده"],
  },
] as const;

export default async function Home() {
  const fx = await getFxQuote();
  const [amazon, ebay, aliexpress] = await Promise.all([
    getCarousel("amazon", false),
    getCarousel("ebay", false),
    getCarousel("aliexpress", false),
  ]);
  const articles = await db.article.findMany({
    orderBy: { publishedAt: "desc" },
    take: 3,
  });

  const example = landedCost(60);
  const ticker = [
    {
      text: `LIVE RATE 1 USD = ${fmtTomanFa(fx.usdIrr)}`,
      fa: "نرخ لحظه‌ای دلار",
      live: true,
    },
    { text: "AMAZON · EBAY · ALIEXPRESS · ALIBABA", fa: "خرید از فروشگاه‌های جهانی" },
    { text: "100% LANDED TOMAN TRANSPARENCY", fa: "قیمت نهایی شفاف به تومان" },
    { text: "AIR FREIGHT 7–12 DAYS", fa: "پست هوایی ۷ تا ۱۲ روز" },
    { text: "PERSIAN SMART SEARCH", fa: "جست‌وجوی هوشمند فارسی" },
  ];

  return (
    <div dir="rtl" className="font-fa flex min-h-screen flex-col">
      <Ticker entries={ticker} />

      {/* ============ ABOVE-THE-FOLD BENTO HERO ============ */}
      <section className="bg-grid-light border-b border-border bg-paper">
        <div className="mx-auto max-w-7xl px-4 pt-6 pb-10 sm:px-6 lg:pt-8 lg:pb-12">
          <div className="grid gap-7 lg:grid-cols-12 lg:items-center lg:gap-8">
            {/* Start Column (Right in RTL): Headline, Value Prop & Smart Search */}
            <div className="lg:col-span-7">
              <Reveal>
                <div className="text-center lg:text-start">
                  <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-ink shadow-xs">
                    <span className="h-2 w-2 rounded-full bg-live" aria-hidden="true" />
                    <span>کاروان · دروازه خرید بین‌المللی</span>
                    <span className="text-border">|</span>
                    <span className="font-bold text-gold">
                      هر دلار: {fmtTomanFa(fx.usdIrr)}
                    </span>
                  </p>

                  <h1 className="mt-4 text-3xl font-extrabold leading-[1.2] tracking-tight text-ink sm:text-5xl xl:text-[3.35rem]">
                    خرید بی‌واسطه از{" "}
                    <span className="text-gold-grad">بزرگ‌ترین فروشگاه‌های جهان</span>
                    <span className="mt-1.5 block text-2xl font-bold text-ink/90 sm:text-3xl xl:text-4xl">
                      تحویل درب منزل در ایران
                    </span>
                  </h1>

                  <p
                    dir="ltr"
                    className="font-display-caps mt-2.5 text-xs font-semibold tracking-[0.2em] text-muted-foreground sm:text-[13px]"
                  >
                    SHOP THE WORLD · DELIVERED IN TOMAN
                  </p>

                  <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base lg:mx-0">
                    نام کالا را به فارسی بنویسید یا لینک{" "}
                    <strong className="text-ink">آمازون</strong>،{" "}
                    <strong className="text-ink">ایبی</strong> و{" "}
                    <strong className="text-ink">علی‌اکسپرس</strong> را بچسبانید — قیمت تمام‌شده
                    تومانی با حمل هوایی و گمرک همان لحظه محاسبه می‌شود.
                  </p>
                </div>
              </Reveal>

              <Reveal delay={70} className="mt-6">
                <SearchPanel align="responsive" />
              </Reveal>
            </div>

            {/* End Column (Left in RTL): Medagang Obsidian Product Showcase Stack */}
            <div className="lg:col-span-5">
              <Reveal delay={110}>
                <div className="mb-2.5 flex items-center justify-between px-1">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
                    <h2 className="text-xs font-bold text-ink sm:text-sm">
                      ویترین کالاهای شاخص جهانی
                    </h2>
                  </div>
                  <Link
                    href="/deals"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-gold hover:text-ink"
                  >
                    <span>همه پیشنهادها</span>
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {/* Featured Flagship Spotlight Card (HERO_SPOTLIGHTS[0]) */}
                {HERO_SPOTLIGHTS[0] && (() => {
                  const spot = HERO_SPOTLIGHTS[0];
                  const storeMeta = STORE_META[spot.store];
                  const landedUsd = landedTotal(spot.priceUsd) ?? spot.priceUsd;
                  const landedToman = fmtTomanFa(landedUsd * fx.usdIrr);
                  return (
                    <Link
                      href={spot.href}
                      className="group relative block overflow-hidden rounded-3xl border border-line-dark bg-ink text-paper shadow-[0_22px_50px_-24px_rgba(10,10,11,0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/60"
                    >
                      <div
                        className="pointer-events-none absolute -top-14 -right-14 h-40 w-40 rounded-full opacity-25 blur-3xl transition-opacity group-hover:opacity-40"
                        style={{ backgroundColor: spot.accent }}
                        aria-hidden="true"
                      />
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-ink-soft">
                        <img
                          src={spot.image}
                          alt={spot.titleFa}
                          loading="eager"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-transparent"
                          aria-hidden="true"
                        />
                        <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-ink/85 px-2.5 py-1 text-[11px] font-semibold text-paper backdrop-blur-md">
                          <span className={`h-2 w-2 rounded-full ${storeMeta.dot}`} aria-hidden="true" />
                          <span>{storeMeta.fa}</span>
                        </span>
                        <span className="absolute top-3 left-3 rounded-full border border-gold/40 bg-ink/85 px-2.5 py-1 text-[10px] font-medium text-gold-bright backdrop-blur-md">
                          {spot.tagFa}
                        </span>

                        {/* Floating $USD -> Landed Toman Hotspot Pill */}
                        <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2 rounded-2xl border border-white/15 bg-ink/88 px-3 py-2 backdrop-blur-md">
                          <div className="min-w-0">
                            <span className="block text-[10px] text-paper/65">
                              تحویل درب منزل
                            </span>
                            <span className="text-sm font-extrabold text-gold-bright">
                              {landedToman}
                            </span>
                          </div>
                          <span
                            dir="ltr"
                            className="shrink-0 rounded-lg border border-gold/35 bg-gold/10 px-2 py-1 font-mono2 text-[11px] font-semibold text-paper"
                          >
                            {fmtUsdClean(spot.priceUsd)} →
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-paper transition-colors group-hover:text-gold-bright sm:text-base">
                            {spot.titleFa}
                          </h3>
                          <p className="mt-0.5 truncate text-[11px] text-paper/65">
                            {spot.subtitleFa}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gold/15 px-3 py-1.5 text-[11px] font-bold text-gold-bright transition-colors group-hover:bg-gold group-hover:text-ink">
                          <span>بررسی</span>
                          <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  );
                })()}

                {/* 2 Compact Spotlight Cards Underneath (HERO_SPOTLIGHTS[1..2]) */}
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {HERO_SPOTLIGHTS.slice(1, 3).map((spot) => {
                    const storeMeta = STORE_META[spot.store];
                    const landedUsd = landedTotal(spot.priceUsd) ?? spot.priceUsd;
                    const landedToman = fmtTomanFa(landedUsd * fx.usdIrr);
                    return (
                      <Link
                        key={spot.id}
                        href={spot.href}
                        className="group relative flex flex-col overflow-hidden rounded-2xl border border-line-dark bg-ink text-paper shadow-[0_16px_38px_-22px_rgba(10,10,11,0.75)] transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/60"
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-ink-soft">
                          <img
                            src={spot.image}
                            alt={spot.titleFa}
                            loading="eager"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent"
                            aria-hidden="true"
                          />
                          <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full border border-white/15 bg-ink/85 px-2 py-0.5 text-[10px] font-semibold text-paper backdrop-blur-md">
                            <span className={`h-1.5 w-1.5 rounded-full ${storeMeta.dot}`} aria-hidden="true" />
                            <span>{storeMeta.fa}</span>
                          </span>
                          <span
                            dir="ltr"
                            className="absolute bottom-2 left-2 rounded-md border border-gold/35 bg-ink/85 px-1.5 py-0.5 font-mono2 text-[10px] font-semibold text-gold-bright backdrop-blur-md"
                          >
                            {fmtUsdClean(spot.priceUsd)}
                          </span>
                        </div>

                        <div className="flex flex-1 flex-col p-3">
                          <h3 className="line-clamp-1 text-xs font-bold text-paper transition-colors group-hover:text-gold-bright">
                            {spot.titleFa}
                          </h3>
                          <p className="mt-1 text-[11px] font-extrabold text-gold-bright">
                            {landedToman}
                          </p>
                          <div className="mt-auto flex items-center justify-between pt-2 text-[10px] font-semibold text-paper/70 group-hover:text-gold-bright">
                            <span>مشاهده و بررسی</span>
                            <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </Reveal>
            </div>
          </div>

          {/* 4 Shopper Trust Pillars Strip */}
          <Reveal delay={160}>
            <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {TRUST_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.titleFa}
                    className="flex items-start gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-xs sm:p-4"
                  >
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-gold-bright">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-xs font-bold leading-5 text-ink sm:text-[13px]">
                        {pillar.titleFa}
                      </h2>
                      <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
                        {pillar.subFa}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ SHOPQUE CIRCULAR CATEGORY RAIL ============ */}
      <section className="border-b border-border bg-card py-7 sm:py-9">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink sm:text-base">
              دسترسی سریع دسته‌بندی‌ها
            </h2>
            <Link
              href="/collections"
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold hover:text-ink"
            >
              <span>همه دسته‌ها</span>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="scrollbar-thin flex snap-x gap-3 overflow-x-auto pb-2 lg:grid lg:grid-cols-8 lg:gap-3 lg:overflow-visible lg:pb-0">
            {CIRCLE_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.iconName];
              return (
                <Link
                  key={cat.slug}
                  href={cat.href}
                  className="group flex min-w-[92px] shrink-0 snap-start flex-col items-center gap-2 rounded-2xl p-2 text-center transition-colors hover:bg-paper-soft lg:min-w-0"
                >
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-full border-2 border-border bg-paper transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-gold group-hover:shadow-md">
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-full bg-ink text-gold-bright transition-colors group-hover:bg-gold group-hover:text-ink"
                    >
                      <Icon className="h-5 w-5" aria-hidden={true} />
                    </span>
                    {cat.badgeFa && (
                      <span className="absolute -top-1.5 rounded-full bg-gold px-2 py-0.5 text-[9px] font-bold text-ink shadow-xs">
                        {cat.badgeFa}
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold leading-4 text-ink">
                    {cat.labelFa}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============ STYLE 1 — QUAD DISCOVERY ROW 1 ============ */}
      <section className="bg-paper py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHead
            n="01"
            title="Popular Categories"
            titleFa="دسته‌بندی‌های پربازدید جهانی"
            blurb="مسیرهای سریع تصویری برای دسترسی مستقیم به قطعات کامپیوتر، کتونی اورجینال، دیجیتال و پیشنهادهای زیر ۱۰۰ دلار."
            right={
              <Link
                href="/collections"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold"
              >
                <span>همه دسته‌بندی‌ها</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <QuadCategoryGrid cards={QUAD_DISCOVERY_ROW_1} />
        </div>
      </section>

      {/* ============ STYLE 2 — COLORED LINEUP BANDS 1 & 2 ============ */}
      <section className="bg-paper pb-10">
        <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6">
          {THEMED_LINEUP_BANDS[0] && (
            <ThemedLineupBand band={THEMED_LINEUP_BANDS[0]} usdIrr={fx.usdIrr} />
          )}
          {THEMED_LINEUP_BANDS[1] && (
            <ThemedLineupBand band={THEMED_LINEUP_BANDS[1]} usdIrr={fx.usdIrr} />
          )}
        </div>
      </section>

      {/* ============ STYLE 3 — CAMPAIGN BENTO GRID ============ */}
      <section className="border-y border-border bg-paper-soft py-12">
        <div className="mx-auto max-w-7xl space-y-4 px-4 sm:px-6">
          <SectionHead
            n="02"
            title="Featured Campaigns"
            titleFa="فروش ویژه و ویترین کمپین‌های موضوعی"
            blurb="مجموعه‌های برگزیده فناوری، صوتی، گیمینگ و خانه مدرن با تخفیف‌های لحظه‌ای و قیمت تمام‌شده تومانی."
            right={
              <Link
                href="/deals"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold"
              >
                <span>مشاهده همه تخفیف‌ها</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <CampaignBentoGrid cards={CAMPAIGN_BENTO_ROW_1} usdIrr={fx.usdIrr} />
          <CampaignBentoGrid cards={CAMPAIGN_BENTO_ROW_2} usdIrr={fx.usdIrr} />
        </div>
      </section>

      {/* ============ STYLE 1 ROW 2 + STYLE 2 BAND 3 ============ */}
      <section className="bg-paper py-10">
        <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6">
          <QuadCategoryGrid cards={QUAD_DISCOVERY_ROW_2} />
          {THEMED_LINEUP_BANDS[2] && (
            <ThemedLineupBand band={THEMED_LINEUP_BANDS[2]} usdIrr={fx.usdIrr} />
          )}
        </div>
      </section>

      {/* ============ STORE CAROUSELS ============ */}
      <section className="border-t border-border bg-paper py-14 sm:py-16">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6">
          <Reveal>
            <SectionHead
              n="03"
              title="Live from the world stores"
              titleFa="پیشنهاد زنده فروشگاه‌ها"
              blurb="پیشنهادهای به‌روز از آمازون، ایبی و علی‌اکسپرس با نمایش قیمت نهایی تومانی و امکان به‌روزرسانی لحظه‌ای."
              right={
                <Link
                  href="/stores"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold"
                >
                  <span>وضعیت فروشگاه‌ها</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              }
            />
          </Reveal>
          <Reveal>
            <StoreRail store="amazon" initialPayload={amazon} />
          </Reveal>
          <Reveal>
            <StoreRail store="ebay" initialPayload={ebay} />
          </Reveal>
          <Reveal>
            <StoreRail store="aliexpress" initialPayload={aliexpress} />
          </Reveal>
        </div>
      </section>

      {/* ============ DEDICATED VERTICALS PREVIEW BANNER (3 BENTO CARDS) ============ */}
      <section className="border-t border-border bg-paper-soft py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal>
            <SectionHead
              n="04"
              title="Signature Hubs"
              titleFa="هاب‌های تخصصی کاروان"
              blurb="تجربه خرید متناسب با هر کالا: از محاسبه رجیستری موبایل تا راهنمای سایز کتونی و قطعات سخت‌افزاری."
            />
          </Reveal>

          <div className="grid gap-4 lg:grid-cols-3">
            {VERTICAL_HUBS.map((hub, idx) => (
              <Reveal key={hub.slug} delay={idx * 70}>
                <Link
                  href={hub.href}
                  className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border p-6 transition-all duration-300 hover:-translate-y-0.5 ${
                    hub.dark
                      ? "border-line-dark bg-ink text-paper hover:border-gold/60"
                      : "border-border bg-card text-ink hover:border-ink/40"
                  }`}
                >
                  <div
                    className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full opacity-20 blur-2xl"
                    style={{ backgroundColor: hub.accent }}
                    aria-hidden="true"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold"
                      style={{
                        backgroundColor: `${hub.accent}22`,
                        color: hub.dark ? hub.accent : "#0a0a0b",
                      }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: hub.accent }}
                        aria-hidden="true"
                      />
                      {hub.badgeFa}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-extrabold leading-snug">
                    {hub.titleFa}
                  </h3>
                  <p
                    className={`mt-2 text-xs leading-6 ${
                      hub.dark ? "text-paper/70" : "text-muted-foreground"
                    }`}
                  >
                    {hub.bodyFa}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {hub.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`rounded-lg border px-2 py-0.5 text-[10px] font-medium ${
                          hub.dark
                            ? "border-line-dark bg-ink-soft text-paper/80"
                            : "border-border bg-paper-soft text-ink/80"
                        }`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="mt-auto flex items-center gap-1.5 pt-5 text-xs font-bold text-gold">
                    <span>{hub.ctaFa}</span>
                    <ArrowLeft
                      className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ HOW IT WORKS (dark) ============ */}
      <section className="bg-grid-dark bg-ink py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal>
            <SectionHead
              n="05"
              title="How the caravan works"
              titleFa="کاروان چطور کار می‌کند"
              dark
              blurb="سه گام ساده از جست‌وجوی کالا در تهران تا تحویل مرسوله بسته‌بندی‌شده درب منزل شما."
            />
          </Reveal>
          <div className="grid gap-px overflow-hidden rounded-2xl border border-line-dark bg-line-dark md:grid-cols-3">
            {HOW_IT_WORKS.map((h, i) => (
              <Reveal key={h.n} delay={i * 90}>
                <div className="group h-full bg-ink-soft p-7 transition-colors hover:bg-[#1d1d20]">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-4xl font-bold text-gold/90">
                      {toPersianDigits(h.n)}
                    </span>
                    <span className="star-glyph text-xl opacity-60 group-hover:opacity-100">
                      ✳
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-paper">{h.titleFa}</h3>
                  <p dir="ltr" className="mt-0.5 text-right font-mono2 text-[11px] uppercase tracking-wider text-gold-bright/80">
                    {h.title}
                  </p>
                  <p className="mt-3 text-sm leading-6 text-paper/70">
                    {h.bodyFa ?? h.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ LANDED PRICE EXPLAINER (dark, bilingual Persian-first) ============ */}
      <section className="border-y border-line-dark bg-ink py-14 sm:py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <Reveal>
            <p className="text-xs font-semibold text-gold">✳ بخش ۰۶ · شفافیت مالی</p>
            <h2 className="mt-2 text-3xl font-extrabold leading-tight text-paper sm:text-4xl">
              تحویل درب منزل{" "}
              <span className="text-gold-grad">بدون هیچ هزینه پنهان</span>
            </h2>
            <p
              dir="ltr"
              className="font-display-caps mt-1 text-right text-sm tracking-widest text-paper/50"
            >
              NO SURPRISE AT THE DOOR
            </p>
            <p className="mt-4 text-base font-medium text-gold-bright/95">
              قیمت نهایی = بهای کالا + حمل هوایی + عوارض گمرکی + کارمزد خدمت
            </p>
            <p className="mt-3 max-w-lg text-sm leading-7 text-paper/70">
              در صفحه هر محصول پیش از ثبت سفارش، جدول کامل هزینه‌ها به دلار و تومان نمایش داده
              می‌شود. نرخ ارز در لحظه تسویه با زرین‌پال قفل می‌شود و مبلغی که می‌بینید همان مبلغ
              نهایی تحویل است.
            </p>
            <Link
              href="/journal/landed-price-explained"
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-gold/50 px-5 py-2.5 text-xs font-bold text-gold-bright transition-colors hover:bg-gold hover:text-ink"
            >
              <span>مطالعه فرمول دقیق محاسبه قیمت</span>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Reveal>

          <Reveal delay={120}>
            <div className="rounded-2xl border border-line-dark bg-ink-soft p-6">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-xs font-semibold text-paper/70">
                  نمونه محاسبه واقعی · هدفون {toPersianDigits(60)} دلاری
                </p>
                <span className="star-glyph text-lg">✳</span>
              </div>
              <div className="space-y-0">
                {[
                  {
                    l: "بهای کالا در فروشگاه مبدا",
                    v: example.item,
                    h: "آمازون · دلار آمریکا",
                  },
                  {
                    l: "حمل هوایی بین‌المللی",
                    v: example.shipping,
                    h: "۸٪ · حداقل ۵ دلار",
                  },
                  {
                    l: "عوارض و ترخیص گمرکی",
                    v: example.customs,
                    h: "۱۵٪ مجموع کالا و حمل",
                  },
                  {
                    l: "کارمزد خرید و تضمین کاروان",
                    v: example.service,
                    h: "۷٪ · حداقل ۲ دلار",
                  },
                ].map((r) => (
                  <div
                    key={r.l}
                    className="flex items-baseline justify-between border-b border-line-dark py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-paper">{r.l}</p>
                      <p className="text-[11px] text-paper/50">{r.h}</p>
                    </div>
                    <p dir="ltr" className="font-mono2 text-sm text-paper/85">
                      ${r.v.toFixed(2)}
                    </p>
                  </div>
                ))}
                <div className="flex items-baseline justify-between pt-4">
                  <p className="text-sm font-bold text-gold-bright">
                    جمع کل تحویل درب منزل
                  </p>
                  <div className="text-left">
                    <p className="text-xl font-extrabold text-gold-bright">
                      {fmtTomanFa(example.total * fx.usdIrr)}
                    </p>
                    <p dir="ltr" className="font-mono2 text-xs text-paper/55">
                      ${example.total.toFixed(2)} USD
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ JOURNAL TEASER ============ */}
      <section className="bg-paper-soft py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Reveal>
            <SectionHead
              n="07"
              title="From the journal"
              titleFa="مجله خرید کاروان"
              blurb="راهنمای عملی خرید بین‌المللی برای کاربران ایرانی — قوانین گمرک، انتخاب سایز و مقایسه فروشگاه‌ها."
              right={
                <Link
                  href="/journal"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold"
                >
                  <span>همه مقالات</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              }
            />
          </Reveal>
          <div className="grid gap-4 md:grid-cols-3">
            {articles.map((a, i) => (
              <Reveal key={a.slug} delay={i * 80}>
                <Link
                  href={`/journal/${a.slug}`}
                  className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-ink/40"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-ink px-2 py-1 font-mono2 text-[9px] tracking-widest uppercase text-gold-bright">
                      {a.tag}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {toPersianDigits(a.minutes)} دقیقه مطالعه
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold leading-snug text-ink group-hover:underline decoration-gold decoration-2 underline-offset-4">
                    {a.titleFa}
                  </h3>
                  <p dir="ltr" className="mt-1 text-right text-xs text-muted-foreground">
                    {a.title}
                  </p>
                  <p className="mt-3 line-clamp-3 text-xs leading-6 text-muted-foreground">
                    {a.excerpt}
                  </p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ NEWSLETTER (dark band) ============ */}
      <section className="bg-grid-dark bg-ink py-14 sm:py-16">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 text-center sm:px-6">
          <Reveal>
            <h2 className="text-2xl font-extrabold text-paper sm:text-4xl">
              شکار تخفیف‌های جهانی،{" "}
              <span className="text-gold-grad">مستقیم در ایمیل شما</span>
            </h2>
            <p className="mt-2 text-sm text-paper/65">
              هر هفته، گزیده‌ای از افت قیمت‌های واقعی آمازون و ایبی به تومان
            </p>
            <div className="mt-6 flex justify-center">
              <NewsletterForm dark />
            </div>
          </Reveal>
        </div>
      </section>

      {/* footer brand strip */}
      <section className="border-t border-line-dark bg-ink py-6 text-center">
        <p className="text-xs text-paper/45">
          <span>{SITE.taglineFa}</span>
          <span className="mx-2 text-paper/25">·</span>
          <span dir="ltr" className="font-mono2 text-[10px] tracking-[0.22em] uppercase">
            {SITE.tagline}
          </span>
        </p>
      </section>
    </div>
  );
}
