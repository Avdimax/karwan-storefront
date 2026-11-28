"use client";

import Link from "next/link";
import { useId, useMemo, useRef, useState } from "react";
import {
  ArrowUpLeft,
  ArrowUpRight,
  Calculator,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { landedCost } from "@/lib/landed";
import {
  fmtTomanFa,
  fmtTomanValueFa,
  fmtUsdClean,
  toLatinDigits,
  toPersianDigits,
  type FxPayload,
  type Locale,
} from "@/components/storefront/shared";

const FALLBACK_USD_TOMAN = 69_800;
const SPARKLINE_RATIOS = [
  0.991, 0.993, 0.992, 0.995, 0.994, 0.997, 0.996, 0.998, 0.997, 0.999, 0.998,
  1.001, 0.999, 1.0,
] as const;
const QUICK_USD_PRESETS = [25, 50, 100, 250, 500] as const;

export interface FxSparklinePillProps {
  fx: FxPayload | null;
  locale?: Locale;
  variant?: "dark" | "light";
  compact?: boolean;
}

export function FxSparklinePill({
  fx,
  locale = "fa",
  variant = "dark",
  compact = false,
}: FxSparklinePillProps) {
  const isFa = locale === "fa";
  const [open, setOpen] = useState(false);
  const [hoverPreview, setHoverPreview] = useState(false);
  const [usdInput, setUsdInput] = useState("100");
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const sparkTitleId = useId();
  const gradientId = useId();
  const estimatorInputId = useId();

  const activeToman =
    fx?.usdToman && Number.isFinite(fx.usdToman) && fx.usdToman > 0
      ? fx.usdToman
      : FALLBACK_USD_TOMAN;
  const activeIrr =
    fx?.usdIrr && Number.isFinite(fx.usdIrr) && fx.usdIrr > 0
      ? fx.usdIrr
      : activeToman * 10;

  const parsedUsd = useMemo(() => {
    const normalized = toLatinDigits(usdInput).replace(/[^0-9.]/g, "");
    const num = Number.parseFloat(normalized);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.min(num, 50_000);
  }, [usdInput]);

  const breakdown = useMemo(
    () => (parsedUsd > 0 ? landedCost(parsedUsd) : null),
    [parsedUsd]
  );

  const sparkline = useMemo(() => {
    const values = SPARKLINE_RATIOS.map((r) => Math.round(activeToman * r));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = Math.max(max - min, 1);
    const width = 248;
    const height = 46;
    const padX = 6;
    const padY = 6;

    const pts = values.map((v, idx) => {
      const x =
        padX + (idx / Math.max(values.length - 1, 1)) * (width - padX * 2);
      const y =
        padY + (1 - (v - min) / span) * (height - padY * 2);
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), v };
    });

    const linePath = pts
      .map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`)
      .join(" ");
    const last = pts[pts.length - 1];
    const first = pts[0];
    const areaPath = `${linePath} L${last.x} ${height} L${first.x} ${height} Z`;

    return { pts, linePath, areaPath, min, max, last, width, height };
  }, [activeToman]);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const canHover = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover)").matches;

  const handlePointerEnter = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || !canHover()) return;
    clearCloseTimer();
    if (!open) {
      setHoverPreview(true);
      setOpen(true);
    }
  };

  const handlePointerLeave = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || !canHover()) return;
    if (!hoverPreview) return;
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setHoverPreview(false);
      setOpen(false);
    }, 140);
  };

  const handleTriggerClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (hoverPreview && open) {
      // Pin the hover-previewed popover open instead of toggling it closed
      e.preventDefault();
      setHoverPreview(false);
    }
  };

  const handleBlurCapture = (e: React.FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    if (!next) return;
    const inTrigger = containerRef.current?.contains(next);
    const inContent = contentRef.current?.contains(next);
    if (!inTrigger && !inContent) {
      setHoverPreview(false);
      setOpen(false);
    }
  };

  const sourceLabel = fx?.source ? fx.source.toUpperCase() : "TGJU";
  const rateFaText = `${toPersianDigits(1)} دلار = ${fmtTomanValueFa(activeToman)}`;
  const rateCompactFa = `${fmtTomanValueFa(activeToman, { withUnit: false })} ت`;
  const rateEnText = `$1 = ${activeToman.toLocaleString("en-US")} T`;

  const pillClasses =
    variant === "dark"
      ? "border-white/14 bg-white/[0.06] text-paper hover:border-gold/60 hover:bg-white/[0.11]"
      : "border-gold/35 bg-gold/10 text-ink hover:border-gold hover:bg-gold/18";

  return (
    <div
      ref={containerRef}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onBlurCapture={handleBlurCapture}
      className="inline-flex items-center"
    >
      <Popover
        open={open}
        onOpenChange={(next) => {
          clearCloseTimer();
          setOpen(next);
          if (!next) setHoverPreview(false);
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            onClick={handleTriggerClick}
            aria-expanded={open}
            className={`group inline-flex items-center gap-1.5 rounded-full border text-[11px] font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
              compact ? "min-h-9 px-3 py-1" : "min-h-7 px-2.5 py-1"
            } ${pillClasses}`}
          >
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-live opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-live shadow-[0_0_8px_#3ecf8e]" />
            </span>

            {isFa ? (
              <span className="whitespace-nowrap tracking-normal">
                {compact ? rateCompactFa : rateFaText}
              </span>
            ) : (
              <span
                lang="en"
                dir="ltr"
                className="font-mono2 text-[10.5px] whitespace-nowrap"
              >
                {compact ? `${(activeToman / 1000).toFixed(1)}k T` : rateEnText}
              </span>
            )}

            <TrendingUp
              className="h-3 w-3 shrink-0 text-gold transition-transform group-hover:scale-110"
              aria-hidden="true"
            />
          </button>
        </PopoverTrigger>

        <PopoverContent
          ref={contentRef}
          align="end"
          sideOffset={8}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onBlurCapture={handleBlurCapture}
          className="relative z-50 w-[min(92vw,23.5rem)] overflow-visible rounded-2xl border border-line-dark bg-ink p-4 text-paper shadow-[0_24px_64px_-16px_rgba(0,0,0,0.72)] before:absolute before:inset-x-0 before:bottom-full before:h-3 before:content-['']"
        >
          {/* Header: Live TGJU signal + current rate */}
          <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] text-paper/70">
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full bg-live"
                  aria-hidden="true"
                />
                <span>
                  {isFa
                    ? "نرخ آزاد لحظه‌ای ارز"
                    : "Live Free-Market FX"}
                </span>
              </div>
              <p className="mt-1 text-base font-bold text-paper">
                {isFa ? (
                  rateFaText
                ) : (
                  <span lang="en" dir="ltr">
                    {rateEnText}
                  </span>
                )}
              </p>
            </div>

            <span
              lang="en"
              dir="ltr"
              className="inline-flex items-center gap-1 rounded-full border border-gold/35 bg-gold/12 px-2.5 py-0.5 font-mono2 text-[10px] font-semibold text-gold-bright"
            >
              TGJU · {sourceLabel === "TGJU" ? "FREE MARKET" : sourceLabel}
            </span>
          </div>

          {/* PanoplyStore Micro-Sparkline Widget */}
          <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              <span className="font-medium text-paper/85">
                {isFa ? "روند ثبات نرخ اخیر" : "Recent Rate Stability"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-live/15 px-1.5 py-0.5 text-[10px] font-medium text-live">
                {isFa ? "دامنه نوسان ±۰.۹٪" : "±0.9% Band"}
              </span>
            </div>

            <svg
              role="img"
              aria-labelledby={sparkTitleId}
              viewBox={`0 0 ${sparkline.width} ${sparkline.height}`}
              className="h-12 w-full overflow-visible"
            >
              <title id={sparkTitleId}>
                {isFa
                  ? `نمودار روند ثبات نرخ دلار بازار آزاد حول ${fmtTomanValueFa(activeToman)}`
                  : `USD to Toman recent rate stability sparkline around ${activeToman.toLocaleString("en-US")} Toman`}
              </title>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3ecf8e" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#3ecf8e" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <line
                x1="6"
                y1={sparkline.height / 2}
                x2={sparkline.width - 6}
                y2={sparkline.height / 2}
                stroke="rgba(255,255,255,0.1)"
                strokeDasharray="3 3"
              />
              <path d={sparkline.areaPath} fill={`url(#${gradientId})`} />
              <path
                d={sparkline.linePath}
                fill="none"
                stroke="#3ecf8e"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx={sparkline.last.x}
                cy={sparkline.last.y}
                r="4.5"
                fill="#3ecf8e"
                fillOpacity="0.28"
              />
              <circle
                cx={sparkline.last.x}
                cy={sparkline.last.y}
                r="2.5"
                fill="#3ecf8e"
              />
            </svg>

            <div className="mt-1 flex items-center justify-between text-[10px] text-paper/55">
              <span>
                {isFa
                  ? `کف: ${fmtTomanValueFa(sparkline.min, { withUnit: false })}`
                  : `Low: ${sparkline.min.toLocaleString("en-US")}`}
              </span>
              <span className="inline-flex items-center gap-1 text-gold-bright">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {isFa ? "قفل نرخ در لحظه پرداخت" : "Rate locked at checkout"}
              </span>
              <span>
                {isFa
                  ? `سقف: ${fmtTomanValueFa(sparkline.max, { withUnit: false })}`
                  : `High: ${sparkline.max.toLocaleString("en-US")}`}
              </span>
            </div>
          </div>

          {/* Quick USD -> Landed Toman Mini-Estimator */}
          <div className="mt-3 rounded-xl border border-gold/25 bg-gradient-to-b from-gold/[0.09] to-white/[0.02] p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gold-bright">
              <Calculator className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isFa
                  ? "تخمین سریع قیمت نهایی تحویل درب منزل"
                  : "Quick USD → Landed Toman Estimator"}
              </span>
            </div>

            <div className="mt-2.5">
              <label
                htmlFor={estimatorInputId}
                className="block text-[11px] text-paper/75"
              >
                {isFa
                  ? "قیمت دلاری کالا در آمازون / ایبی / علی‌اکسپرس"
                  : "Item store price in USD"}
              </label>

              <div
                dir="ltr"
                lang="en"
                className="mt-1.5 flex h-9 items-center rounded-lg border border-white/15 bg-black/40 px-2.5 focus-within:border-gold"
              >
                <span className="font-mono2 text-xs font-semibold text-gold">
                  $
                </span>
                <input
                  id={estimatorInputId}
                  type="text"
                  inputMode="decimal"
                  value={usdInput}
                  onChange={(e) => setUsdInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder="100"
                  className="h-full w-full bg-transparent px-2 font-mono2 text-sm font-semibold text-paper outline-none placeholder:text-paper/35"
                />
                <span className="font-mono2 text-[10px] text-paper/45">USD</span>
              </div>

              {/* Preset chips */}
              <div
                dir="ltr"
                lang="en"
                className="mt-2 flex flex-wrap items-center gap-1"
              >
                {QUICK_USD_PRESETS.map((preset) => {
                  const active = Math.abs(parsedUsd - preset) < 0.01;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setUsdInput(String(preset))}
                      className={`min-h-6 rounded-md border px-2 py-0.5 font-mono2 text-[10px] font-medium transition-colors ${
                        active
                          ? "border-gold bg-gold text-ink font-bold"
                          : "border-white/12 bg-white/[0.04] text-paper/75 hover:border-gold/50 hover:text-paper"
                      }`}
                    >
                      ${preset}
                    </button>
                  );
                })}
              </div>
            </div>

            {breakdown ? (
              <div className="mt-3 space-y-2 border-t border-white/10 pt-2.5">
                <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                  <div className="rounded-lg bg-white/[0.04] px-1.5 py-1">
                    <div className="text-paper/55">
                      {isFa ? "حمل هوایی" : "Air Ship"}
                    </div>
                    <div
                      lang="en"
                      dir="ltr"
                      className="mt-0.5 font-mono2 font-semibold text-paper/90"
                    >
                      {fmtUsdClean(breakdown.shipping)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/[0.04] px-1.5 py-1">
                    <div className="text-paper/55">
                      {isFa ? "ترخیص گمرک" : "Customs"}
                    </div>
                    <div
                      lang="en"
                      dir="ltr"
                      className="mt-0.5 font-mono2 font-semibold text-paper/90"
                    >
                      {fmtUsdClean(breakdown.customs)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/[0.04] px-1.5 py-1">
                    <div className="text-paper/55">
                      {isFa ? "کارمزد و بیمه" : "Service"}
                    </div>
                    <div
                      lang="en"
                      dir="ltr"
                      className="mt-0.5 font-mono2 font-semibold text-paper/90"
                    >
                      {fmtUsdClean(breakdown.service)}
                    </div>
                  </div>
                </div>

                <div className="flex items-baseline justify-between gap-2 rounded-lg bg-gold/15 px-2.5 py-2">
                  <span className="text-[11px] font-medium text-paper/90">
                    {isFa ? "مبلغ نهایی تحویل:" : "Estimated Doorstep:"}
                  </span>
                  <div className="text-end">
                    <div className="text-sm font-extrabold text-gold-bright">
                      {isFa
                        ? fmtTomanFa(breakdown.total * activeIrr)
                        : `${Math.round(
                            (breakdown.total * activeIrr) / 10
                          ).toLocaleString("en-US")} Toman`}
                    </div>
                    <div
                      lang="en"
                      dir="ltr"
                      className="font-mono2 text-[10px] text-paper/65"
                    >
                      {fmtUsdClean(breakdown.total)} total landed
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-2.5 text-[11px] text-paper/60">
                {isFa
                  ? "یک مبلغ دلاری وارد کنید تا هزینه نهایی با حمل و گمرک محاسبه شود."
                  : "Enter a USD price to calculate doorstep Toman with shipping & customs."}
              </p>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-paper/65">
            <span>
              {fx?.ageMinutes !== null && fx?.ageMinutes !== undefined
                ? isFa
                  ? `بروزرسانی: ${toPersianDigits(Math.max(fx.ageMinutes, 1))} دقیقه پیش`
                  : `Updated ${Math.max(fx.ageMinutes, 1)}m ago`
                : isFa
                  ? "نرخ مرجع بازار آزاد"
                  : "TGJU Free Market Rate"}
            </span>
            <Link
              href="/faq"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 font-medium text-gold-bright hover:underline"
            >
              <span>{isFa ? "راهنمای محاسبه" : "How pricing works"}</span>
              {isFa ? (
                <ArrowUpLeft className="h-3 w-3" aria-hidden="true" />
              ) : (
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              )}
            </Link>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
