// Iran-first dual-currency price tag v2 — Toman hero in Persian digits, clean USD source reference, zero raw IRR clutter.
import { fmtTomanFa, fmtUsdClean } from "@/components/storefront/shared";

export interface PriceTagProps {
  priceUsd: number | null;
  priceIrr?: number | null;
  size?: "sm" | "md" | "lg";
  dark?: boolean;
  /** Optional landed USD total; when paired with usdIrr, renders landed Toman as hero */
  landedUsd?: number | null;
  /** Optional USD->IRR rate to compute Toman when priceIrr is omitted or landedUsd is provided */
  usdIrr?: number | null;
  /** Optional Persian eyebrow label above hero Toman (e.g. "تحویل نهایی") */
  labelFa?: string;
  /** Optional Persian prefix before source USD (e.g. "قیمت مبدا:") */
  sourceLabelFa?: string;
  className?: string;
}

export function PriceTag({
  priceUsd,
  priceIrr,
  size = "md",
  dark = false,
  landedUsd,
  usdIrr,
  labelFa,
  sourceLabelFa,
  className = "",
}: PriceTagProps) {
  const heroTextClass =
    size === "lg"
      ? "text-2xl sm:text-3xl font-extrabold tracking-tight"
      : size === "sm"
        ? "text-sm sm:text-[0.9375rem] font-bold tracking-tight"
        : "text-lg sm:text-xl font-extrabold tracking-tight";

  const unitBadgeClass =
    size === "lg"
      ? "text-xs px-2 py-0.5"
      : size === "sm"
        ? "text-[0.6875rem] px-1.5 py-0.5"
        : "text-[0.6875rem] px-1.5 py-0.5";

  const subTextClass =
    size === "lg" ? "text-xs sm:text-sm" : "text-[0.6875rem]";

  const effectiveIrr =
    landedUsd !== null &&
    landedUsd !== undefined &&
    usdIrr !== null &&
    usdIrr !== undefined
      ? landedUsd * usdIrr
      : priceIrr !== null && priceIrr !== undefined
        ? priceIrr
        : priceUsd !== null && usdIrr !== null && usdIrr !== undefined
          ? priceUsd * usdIrr
          : null;

  if (priceUsd === null && effectiveIrr === null) {
    return (
      <span
        dir="rtl"
        className={`font-fa inline-flex items-center font-medium ${
          size === "lg" ? "text-base" : "text-xs"
        } ${dark ? "text-paper/55" : "text-muted-foreground"} ${className}`}
      >
        استعلام قیمت
      </span>
    );
  }

  // Fallback when IRR/FX is not supplied (e.g. cart line items before FX binding)
  if (effectiveIrr === null) {
    return (
      <span className={`inline-flex flex-col items-start leading-tight ${className}`}>
        <span
          dir="ltr"
          lang="en"
          className={`ltr-inline font-mono2 tabular-nums ${heroTextClass} ${
            dark ? "text-gold-bright" : "text-ink"
          }`}
        >
          {fmtUsdClean(landedUsd ?? priceUsd)}
        </span>
      </span>
    );
  }

  const tomanDigits = fmtTomanFa(effectiveIrr, { withUnit: false });

  return (
    <span className={`inline-flex flex-col items-start gap-0.5 leading-snug ${className}`}>
      {labelFa && (
        <span
          dir="rtl"
          className={`font-fa text-[0.6875rem] font-medium ${
            dark ? "text-gold-bright/90" : "text-muted-foreground"
          }`}
        >
          {labelFa}
        </span>
      )}

      {/* Hero figure: crisp Persian-digit Toman + unit badge */}
      <span dir="rtl" className="font-fa inline-flex flex-wrap items-baseline gap-1.5">
        <span
          className={`tabular-nums ${heroTextClass} ${
            dark ? "text-gold-bright" : "text-ink"
          }`}
        >
          {tomanDigits}
        </span>
        <span
          className={`rounded-md font-semibold ${unitBadgeClass} ${
            dark
              ? "border border-gold/30 bg-gold/15 text-gold-bright"
              : "bg-paper-soft text-ink/80"
          }`}
        >
          تومان
        </span>
      </span>

      {/* Secondary source USD reference (zero raw IRR noise) */}
      {priceUsd !== null && (
        <span
          dir="rtl"
          className={`font-fa inline-flex flex-wrap items-center gap-1.5 ${subTextClass} ${
            dark ? "text-paper/60" : "text-muted-foreground"
          }`}
        >
          {sourceLabelFa && <span>{sourceLabelFa}</span>}
          <span
            dir="ltr"
            lang="en"
            className="ltr-inline font-mono2 font-medium tabular-nums"
          >
            {fmtUsdClean(priceUsd)}
          </span>
          {landedUsd !== null &&
            landedUsd !== undefined &&
            landedUsd > priceUsd &&
            !sourceLabelFa && (
              <>
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
                <span
                  dir="ltr"
                  lang="en"
                  className="ltr-inline font-mono2 tabular-nums opacity-85"
                >
                  {fmtUsdClean(landedUsd)} all-in
                </span>
              </>
            )}
        </span>
      )}
    </span>
  );
}
