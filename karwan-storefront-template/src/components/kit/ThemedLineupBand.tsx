"use client";

// Style 2 — Full-width colored-band horizontal product lineup carousel (Amazon Screenshot 2).
// Features an editorial lead tile anchoring the start of the rail, dense white product cards
// with landed Toman + USD pricing and crimson deal badges, floating elevated edge arrows,
// and RTL-aware scroll-snap physics with settled-scroll live-region announcements.
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  LOCALE_CHANGE_EVENT,
  fmtTomanFa,
  fmtUsdClean,
  toPersianDigits,
} from "@/components/storefront/shared";
import { landedTotal } from "@/lib/landed";
import type { BandTheme, ThemedLineupBandData } from "@/lib/merchandising";

const BAND_THEME_SURFACE: Record<BandTheme, string> = {
  emerald: "bg-[#12624B] text-white",
  "slate-teal": "bg-[#247061] text-white",
  "obsidian-emerald": "bg-[#0B4638] text-white",
};

function subscribeLocaleDir(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(LOCALE_CHANGE_EVENT, onStoreChange);
  return () => window.removeEventListener(LOCALE_CHANGE_EVENT, onStoreChange);
}

function getIsRtlSnapshot(): boolean {
  if (typeof document === "undefined") return true;
  return document.documentElement.dir !== "ltr";
}

function getIsRtlServerSnapshot(): boolean {
  return true;
}

export function ThemedLineupBand({
  band,
  usdIrr,
}: {
  band: ThemedLineupBandData;
  usdIrr: number;
}) {
  const headingId = useId();
  const isRtl = useSyncExternalStore(
    subscribeLocaleDir,
    getIsRtlSnapshot,
    getIsRtlServerSnapshot
  );
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);
  const [liveStatus, setLiveStatus] = useState("");

  const trackRef = useRef<HTMLDivElement | null>(null);
  const prevBtnRef = useRef<HTMLButtonElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);
  const settledSlideRef = useRef<number>(0);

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
            )} در ${band.titleFa}`
          );
        }
      }
    },
    [band.titleFa]
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const initialRaf = window.requestAnimationFrame(() =>
      syncScrollState(false)
    );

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

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => syncScrollState(false))
        : null;
    resizeObserver?.observe(track);

    return () => {
      window.cancelAnimationFrame(initialRaf);
      window.clearTimeout(debounceTimer);
      if (supportsScrollEnd) {
        track.removeEventListener("scrollend", handleSettled);
      }
      track.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      resizeObserver?.disconnect();
    };
  }, [band.id, band.items.length, isRtl, syncScrollState]);

  const scrollTrack = (direction: "prev" | "next") => {
    const track = trackRef.current;
    if (!track) return;

    const rtl = getComputedStyle(track).direction === "rtl";
    const firstSlide = track.firstElementChild as HTMLElement | null;
    const slideWidth = firstSlide ? firstSlide.getBoundingClientRect().width : 172;
    const step = Math.max(
      slideWidth * 2 + 20,
      Math.round(track.clientWidth * 0.78)
    );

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

  const totalSlides = 1 + band.items.length;

  return (
    <section
      aria-roledescription="carousel"
      aria-labelledby={headingId}
      className={`relative rounded-2xl p-4 shadow-sm sm:p-5 font-fa ${BAND_THEME_SURFACE[band.theme]}`}
    >
      {/* Header Row */}
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <Link
          href={band.href}
          className="group inline-flex min-w-0 items-center gap-1.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          <h2
            id={headingId}
            className="text-balance text-base font-extrabold leading-snug text-white sm:text-lg"
          >
            {band.titleFa}
          </h2>
          {isRtl ? (
            <ChevronLeft
              className="h-4 w-4 shrink-0 text-white/85 transition-transform motion-safe:group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
          ) : (
            <ChevronRight
              className="h-4 w-4 shrink-0 text-white/85 transition-transform motion-safe:group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          )}
        </Link>

        <Link
          href={band.href}
          aria-label={`مشاهده کل لاین ${band.titleFa}`}
          className="inline-flex min-h-6 shrink-0 items-center rounded-md px-1.5 py-0.5 text-xs font-semibold text-white/80 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          مشاهده کل لاین
        </Link>
      </div>

      {/* Track Wrapper + Floating White Edge Arrows */}
      <div className="relative">
        {/* Controls placed before the track in DOM order per carousel accessibility best practices */}
        <div className="pointer-events-none absolute inset-x-1 inset-y-0 z-10 hidden items-center justify-between md:flex">
          <button
            ref={prevBtnRef}
            type="button"
            onClick={() => scrollTrack("prev")}
            disabled={!canScrollPrev}
            aria-label={`اسلایدهای قبلی ${band.titleFa}`}
            className={`inline-flex min-h-14 min-w-9 items-center justify-center rounded-lg border border-black/10 bg-white/95 text-ink shadow-[0_6px_20px_rgba(0,0,0,0.28)] backdrop-blur-sm touch-manipulation transition-opacity hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
              canScrollPrev
                ? "pointer-events-auto opacity-100"
                : "pointer-events-none opacity-0"
            }`}
          >
            {isRtl ? (
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <button
            ref={nextBtnRef}
            type="button"
            onClick={() => scrollTrack("next")}
            disabled={!canScrollNext}
            aria-label={`اسلایدهای بعدی ${band.titleFa}`}
            className={`inline-flex min-h-14 min-w-9 items-center justify-center rounded-lg border border-black/10 bg-white/95 text-ink shadow-[0_6px_20px_rgba(0,0,0,0.28)] backdrop-blur-sm touch-manipulation transition-opacity hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
              canScrollNext
                ? "pointer-events-auto opacity-100"
                : "pointer-events-none opacity-0"
            }`}
          >
            {isRtl ? (
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Scroll-Snap Horizontal Track */}
        <div
          ref={trackRef}
          role="group"
          aria-label={`کالاهای ${band.titleFa}`}
          className="scrollbar-thin flex snap-x snap-mandatory gap-2.5 overflow-x-auto overscroll-x-contain pb-1 touch-manipulation motion-safe:scroll-smooth"
        >
          {/* Tile #0 — Editorial Hero Anchor */}
          <div
            role="group"
            aria-roledescription="slide"
            aria-label={`${toPersianDigits(1)} از ${toPersianDigits(totalSlides)}`}
            className="flex w-[158px] shrink-0 snap-start sm:w-[180px]"
          >
            <Link
              href={band.leadTile.href}
              className="group relative flex min-h-[252px] w-full flex-col justify-end overflow-hidden rounded-xl bg-ink p-3.5 text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:min-h-[268px]"
            >
              <img
                src={band.leadTile.image}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15"
              />
              <div className="relative z-10 flex flex-col items-start gap-1.5">
                <h3 className="text-balance text-sm font-extrabold leading-snug text-white">
                  {band.leadTile.titleFa}
                </h3>
                <p className="line-clamp-2 text-[0.6875rem] leading-relaxed text-white/85">
                  {band.leadTile.subtitleFa}
                </p>
                <span className="mt-1 inline-flex min-h-6 items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[0.6875rem] font-bold text-ink shadow-xs transition-colors group-hover:bg-gold-bright">
                  <span>{band.leadTile.ctaFa}</span>
                  {isRtl ? (
                    <ChevronLeft className="h-3 w-3 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                  )}
                </span>
              </div>
            </Link>
          </div>

          {/* Tiles #1–#N — Compact Dense White Product Cards */}
          {band.items.map((item, idx) => {
            const landedUsd = landedTotal(item.priceUsd) ?? item.priceUsd;
            const landedIrr = usdIrr > 0 ? landedUsd * usdIrr : null;
            const hasDiscount =
              typeof item.discountPct === "number" && item.discountPct > 0;
            const hasOriginalPrice =
              typeof item.originalPriceUsd === "number" &&
              item.originalPriceUsd > item.priceUsd;

            return (
              <div
                key={item.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${toPersianDigits(idx + 2)} از ${toPersianDigits(
                  totalSlides
                )}`}
                className="flex w-[154px] shrink-0 snap-start sm:w-[172px]"
              >
                <Link
                  href={item.href}
                  className="group flex w-full flex-col rounded-xl bg-white p-2.5 text-ink shadow-sm transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                >
                  {/* Media Stage */}
                  <div className="aspect-square w-full overflow-hidden rounded-lg bg-[#F8F8F6]">
                    <img
                      src={item.image}
                      alt={item.titleFa}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover mix-blend-multiply motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover:scale-105"
                    />
                  </div>

                  {/* Title */}
                  <h3 className="mt-2 line-clamp-1 text-xs font-semibold leading-snug text-ink">
                    {item.titleFa}
                  </h3>

                  {/* Optional Deal Badge Row */}
                  {hasDiscount && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center rounded bg-[#CC0C39] px-1.5 py-0.5 text-[0.625rem] font-bold leading-tight text-white">
                        {toPersianDigits(item.discountPct!)}٪ تخفیف
                      </span>
                      <span className="line-clamp-1 text-[0.625rem] font-bold leading-tight text-[#CC0C39]">
                        {item.dealLabelFa ?? "پیشنهاد محدود"}
                      </span>
                    </div>
                  )}

                  {/* Price Block */}
                  <div className="mt-auto pt-1.5">
                    <p className="text-xs font-extrabold leading-snug tabular-nums text-ink">
                      {fmtTomanFa(landedIrr)}
                    </p>
                    <div
                      dir="ltr"
                      lang="en"
                      className="ltr-inline mt-0.5 flex items-center gap-1.5 text-[0.625rem] leading-snug tabular-nums"
                    >
                      <span className="font-semibold text-muted-foreground">
                        {fmtUsdClean(item.priceUsd)}
                      </span>
                      {hasOriginalPrice && (
                        <span className="text-muted-foreground/60 line-through">
                          {fmtUsdClean(item.originalPriceUsd)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      {/* Polite settled-scroll live region for screen readers */}
      <p className="sr-only" role="status" aria-live="polite">
        {liveStatus}
      </p>
    </section>
  );
}
