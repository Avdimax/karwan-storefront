"use client";

// StoreRail v2 — RTL-first curated global marketplace showcase carousel with smooth snap physics,
// accessible slide regions, settled-scroll status, and zero developer telemetry clutter.
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpLeft,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  LOCALE_CHANGE_EVENT,
  STORE_META,
  toPersianDigits,
  type CarouselPayload,
  type StoreId,
} from "@/components/storefront/shared";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";

const STORE_SHOWCASE_LABELS: Record<
  StoreId,
  { faFull: string; enFull: string }
> = {
  amazon: { faFull: "آمازون آمریکا", enFull: "Amazon US" },
  ebay: { faFull: "ایبی جهانی", enFull: "eBay Global" },
  aliexpress: { faFull: "علی‌اکسپرس", enFull: "AliExpress" },
};

const TOPIC_TRANSLATIONS: Array<[RegExp, string]> = [
  [/earbud|headphone|audio|sony|bose|airpod/i, "هدفون و تجهیزات صوتی"],
  [/keyboard|mouse|gaming|controller/i, "تجهیزات گیمینگ و کیبورد"],
  [/shoe|sneaker|running|nike|new balance|vomero/i, "کفش و کتونی اورجینال"],
  [/watch|garmin|wearable|band/i, "ساعت هوشمند و پوشیدنی"],
  [/coffee|espresso|grinder|kitchen/i, "خانه و تجهیزات قهوه"],
  [/ssd|nvme|gpu|rtx|ryzen|processor|ram|pc/i, "قطعات کامپیوتر و سخت‌افزار"],
  [/laptop|macbook|tablet|ipad|phone/i, "کالای دیجیتال و لپ‌تاپ"],
  [/camera|lens|drone|action/i, "دوربین و تصویربرداری"],
  [/backpack|bag|travel|luggage/i, "سفر و لایف‌استایل"],
];

function formatCuratedTopic(query: string): { fa: string | null; raw: string } {
  const clean = query.trim();
  for (const [re, fa] of TOPIC_TRANSLATIONS) {
    if (re.test(clean)) return { fa, raw: clean };
  }
  return { fa: null, raw: clean };
}

export function StoreRail({
  store,
  initialPayload,
  initialRefreshing = false,
  onRefresh,
  usdIrr: propUsdIrr = null,
}: {
  store: StoreId;
  initialPayload: CarouselPayload | null;
  initialRefreshing?: boolean;
  onRefresh?: () => void;
  usdIrr?: number | null;
}) {
  const [payload, setPayload] = useState<CarouselPayload | null>(initialPayload);
  const [refreshing, setRefreshing] = useState(initialRefreshing);
  const [isRtl, setIsRtl] = useState(true);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);
  const [liveStatus, setLiveStatus] = useState("");

  const trackRef = useRef<HTMLDivElement | null>(null);
  const prevBtnRef = useRef<HTMLButtonElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);
  const settledSlideRef = useRef<number>(0);

  const meta = STORE_META[store];
  const brand = STORE_SHOWCASE_LABELS[store];

  // Adjust state during render when the server-provided payload changes
  const [prevInitialPayload, setPrevInitialPayload] = useState(initialPayload);
  if (initialPayload !== prevInitialPayload) {
    setPrevInitialPayload(initialPayload);
    setPayload(initialPayload);
  }

  // Keep direction synced with <html dir="rtl" | "ltr">
  useEffect(() => {
    const syncDir = () => {
      if (typeof document !== "undefined") {
        setIsRtl(document.documentElement.dir !== "ltr");
      }
    };
    syncDir();
    window.addEventListener(LOCALE_CHANGE_EVENT, syncDir);
    return () => window.removeEventListener(LOCALE_CHANGE_EVENT, syncDir);
  }, []);

  const syncScrollState = useCallback(
    (announceChange = false) => {
      const track = trackRef.current;
      if (!track || track.children.length === 0) return;

      const rtl = getComputedStyle(track).direction === "rtl";
      const trackRect = track.getBoundingClientRect();
      const firstRect = track.firstElementChild?.getBoundingClientRect();
      const lastRect = track.lastElementChild?.getBoundingClientRect();

      let nextPrev = false;
      let nextNext = false;

      if (firstRect && lastRect) {
        if (rtl) {
          nextPrev = firstRect.right > trackRect.right + 6;
          nextNext = lastRect.left < trackRect.left - 6;
        } else {
          nextPrev = firstRect.left < trackRect.left - 6;
          nextNext = lastRect.right > trackRect.right + 6;
        }
      }

      // Redirect focus to the opposite control if an active button hits the track boundary
      if (!nextPrev && document.activeElement === prevBtnRef.current && nextNext) {
        nextBtnRef.current?.focus();
      } else if (
        !nextNext &&
        document.activeElement === nextBtnRef.current &&
        nextPrev
      ) {
        prevBtnRef.current?.focus();
      }

      setCanScrollPrev(nextPrev);
      setCanScrollNext(nextNext);

      if (announceChange) {
        const slides = Array.from(track.children) as HTMLElement[];
        let nearestIdx = 0;
        let minDelta = Number.POSITIVE_INFINITY;
        const anchorEdge = rtl ? trackRect.right : trackRect.left;

        slides.forEach((slide, idx) => {
          const r = slide.getBoundingClientRect();
          const edge = rtl ? r.right : r.left;
          const delta = Math.abs(edge - anchorEdge);
          if (delta < minDelta) {
            minDelta = delta;
            nearestIdx = idx;
          }
        });

        if (nearestIdx !== settledSlideRef.current) {
          settledSlideRef.current = nearestIdx;
          setLiveStatus(
            `آیتم ${toPersianDigits(nearestIdx + 1)} از ${toPersianDigits(
              slides.length
            )} در ویترین ${brand.faFull}`
          );
        }
      }
    },
    [brand.faFull]
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    syncScrollState(false);

    let debounceTimer: number | undefined;
    const supportsScrollEnd = "onscrollend" in window;

    const handleSettled = () => syncScrollState(true);
    const handleScroll = () => {
      if (!supportsScrollEnd) {
        window.clearTimeout(debounceTimer);
        debounceTimer = window.setTimeout(handleSettled, 140);
      }
    };
    const handleResize = () => syncScrollState(false);

    if (supportsScrollEnd) {
      track.addEventListener("scrollend", handleSettled, { passive: true });
    }
    track.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      window.clearTimeout(debounceTimer);
      if (supportsScrollEnd) {
        track.removeEventListener("scrollend", handleSettled);
      }
      track.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
    };
  }, [payload, isRtl, syncScrollState]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const r = await fetch(`/api/carousel?store=${store}&refresh=1`);
      if (r.ok) setPayload((await r.json()) as CarouselPayload);
    } finally {
      setRefreshing(false);
      onRefresh?.();
    }
  }, [store, onRefresh]);

  const scrollTrack = (direction: "prev" | "next") => {
    const track = trackRef.current;
    if (!track) return;

    const rtl = getComputedStyle(track).direction === "rtl";
    const firstSlide = track.firstElementChild as HTMLElement | null;
    const slideWidth = firstSlide ? firstSlide.getBoundingClientRect().width : 240;
    const step = Math.max(slideWidth * 2 + 32, Math.round(track.clientWidth * 0.78));

    // In RTL, "next" advances leftward (-step) and "prev" returns rightward (+step)
    const signedDelta =
      direction === "next" ? (rtl ? -step : step) : rtl ? step : -step;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    track.scrollBy({
      left: signedDelta,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  const derivedUsdIrr = (() => {
    if (propUsdIrr && propUsdIrr > 0) return propUsdIrr;
    const priced = payload?.items.find(
      (x) =>
        x.priceIrr !== null &&
        x.priceIrr > 0 &&
        x.priceUsd !== null &&
        x.priceUsd > 0
    );
    return priced && priced.priceIrr && priced.priceUsd
      ? priced.priceIrr / priced.priceUsd
      : null;
  })();

  const topic = payload?.query ? formatCuratedTopic(payload.query) : null;
  const items = payload?.items ?? [];
  const totalSlides = items.length > 0 ? items.length : 6;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={`ویترین منتخب ${brand.faFull}`}
      className="space-y-4 font-fa"
    >
      {/* Sleek Store Showcase Header Card */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-2xs sm:px-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          {/* Store Brand Identity Pill */}
          <span
            className={`inline-flex min-h-8 items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold sm:text-sm ${meta.pillClass}`}
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`}
              aria-hidden="true"
            />
            <span>{brand.faFull}</span>
            <span aria-hidden="true" className="opacity-40">
              ·
            </span>
            <span dir="ltr" lang="en" className="ltr-inline font-sans font-semibold">
              {brand.enFull}
            </span>
          </span>

          {/* Live Connection Status Pill */}
          <span className="inline-flex min-h-7 items-center gap-1.5 rounded-full bg-paper-soft px-2.5 py-1 text-[0.6875rem] font-medium text-ink/80">
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-live shadow-[0_0_0_3px_rgba(62,207,142,0.2)]"
              aria-hidden="true"
            />
            <span>ارسال {meta.etaFa}</span>
          </span>

          {/* Curated Topic Pill */}
          {topic && (
            <span className="inline-flex min-h-7 items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-1 text-[0.6875rem] font-semibold text-ink">
              <Sparkles className="h-3 w-3 text-gold" aria-hidden="true" />
              {topic.fa ? (
                <span>{topic.fa}</span>
              ) : (
                <>
                  <span>منتخب:</span>
                  <span dir="ltr" lang="en" className="ltr-inline font-sans">
                    {topic.raw}
                  </span>
                </>
              )}
            </span>
          )}
        </div>

        {/* Actions: Refresh, All Stores Link, RTL-Aware Scroll Arrows */}
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            aria-label={`بروزرسانی ویترین ${brand.faFull}`}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-border bg-paper/60 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-ink/40 hover:text-ink focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                refreshing ? "motion-safe:animate-spin" : ""
              }`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">بروزرسانی ویترین</span>
          </button>

          <Link
            href="/stores"
            className="inline-flex min-h-8 items-center gap-1 rounded-xl border border-border bg-paper/60 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-gold hover:text-ink focus-visible:outline-2 focus-visible:outline-gold"
          >
            <span>مشاهده همه فروشگاه‌ها</span>
            <ArrowUpLeft className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
          </Link>

          <div className="flex items-center gap-1">
            <button
              ref={prevBtnRef}
              type="button"
              onClick={() => scrollTrack("prev")}
              disabled={!canScrollPrev}
              aria-label={`اسلایدهای قبلی ${brand.faFull}`}
              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-xl border border-border bg-card p-1.5 text-ink transition-colors hover:border-gold hover:bg-gold/15 focus-visible:outline-2 focus-visible:outline-gold disabled:pointer-events-none disabled:opacity-35"
            >
              {isRtl ? (
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              ref={nextBtnRef}
              type="button"
              onClick={() => scrollTrack("next")}
              disabled={!canScrollNext}
              aria-label={`اسلایدهای بعدی ${brand.faFull}`}
              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-xl border border-border bg-card p-1.5 text-ink transition-colors hover:border-gold hover:bg-gold/15 focus-visible:outline-2 focus-visible:outline-gold disabled:pointer-events-none disabled:opacity-35"
            >
              {isRtl ? (
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Scroll-Snap Carousel Track */}
      <div
        id={`rail-${store}`}
        ref={trackRef}
        role="group"
        aria-label={`کالاهای ${brand.faFull}`}
        className="scrollbar-thin flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 touch-manipulation motion-safe:scroll-smooth"
      >
        {items.length === 0
          ? Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                role="group"
                aria-roledescription="slide"
                aria-label={`${toPersianDigits(i + 1)} از ${toPersianDigits(
                  totalSlides
                )}`}
                className="w-56 shrink-0 snap-start sm:w-64"
              >
                <ProductCardSkeleton compact />
              </div>
            ))
          : items.map((item, i) => (
              <div
                key={item.externalId}
                role="group"
                aria-roledescription="slide"
                aria-label={`${toPersianDigits(i + 1)} از ${toPersianDigits(
                  totalSlides
                )}`}
                className="w-56 shrink-0 snap-start sm:w-64"
              >
                <ProductCard
                  item={{
                    store,
                    externalId: item.externalId,
                    title: item.title,
                    titleFa: item.titleFa,
                    image: item.image,
                    url: item.url,
                    priceUsd: item.priceUsd,
                    priceIrr: item.priceIrr,
                    rating: item.rating,
                    reviews: item.reviews,
                    soldCount: item.soldCount,
                    mode: payload?.mode,
                  }}
                  usdIrr={derivedUsdIrr}
                  compact
                />
              </div>
            ))}
      </div>

      {/* Polite settled-scroll live region for screen readers */}
      <p className="sr-only" role="status" aria-live="polite">
        {liveStatus}
      </p>
    </section>
  );
}
