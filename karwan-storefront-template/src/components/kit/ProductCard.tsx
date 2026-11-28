"use client";

// Commercial ProductCard v2 — studio-normalized cutout stage, Iran-first landed Toman footer,
// and built-in Vaul Quick-View & Landed-Cost Transparency Sheet.
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import {
  Calculator,
  Check,
  ExternalLink,
  Eye,
  Heart,
  Package,
  Plane,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  STORE_META,
  fmtTomanFa,
  toPersianDigits,
  type StoreId,
} from "@/components/storefront/shared";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useCart } from "@/lib/cart-store";
import { toggleWishlist, isWishlisted } from "@/lib/wishlist";
import { landedTotal } from "@/lib/landed";
import { Stars } from "./Stars";
import { PriceTag } from "./PriceTag";
import { LandedTable } from "./LandedTable";

export interface CardItem {
  store: StoreId;
  externalId: string;
  title: string;
  titleFa: string | null;
  image: string;
  url: string;
  priceUsd: number | null;
  priceIrr?: number | null;
  rating: number | null;
  reviews?: number | null;
  soldCount?: string | null;
  matchScore?: number;
  duplicateCount?: number;
  sponsored?: boolean;
  mode?: "LIVE" | "SIM" | "ERROR";
  badgeFa?: string | null;
  originalPriceUsd?: number | null;
  category?: string | null;
}

function subscribeWishlist(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("karwan-wishlist-change", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener("karwan-wishlist-change", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

export function ProductCard({
  item,
  usdIrr,
  compact = false,
}: {
  item: CardItem;
  index?: number;
  usdIrr: number | null;
  compact?: boolean;
}) {
  const add = useCart((s) => s.add);
  const meta = STORE_META[item.store];

  const effectiveUsdIrr =
    usdIrr ??
    (item.priceIrr && item.priceUsd && item.priceUsd > 0
      ? item.priceIrr / item.priceUsd
      : null);

  const irr =
    item.priceIrr ??
    (item.priceUsd !== null && effectiveUsdIrr
      ? item.priceUsd * effectiveUsdIrr
      : null);

  const landed = landedTotal(item.priceUsd);
  const landedIrr =
    landed !== null && effectiveUsdIrr !== null ? landed * effectiveUsdIrr : irr;

  // Hydration-safe external store subscription for localStorage wishlist state
  const wish = useSyncExternalStore(
    subscribeWishlist,
    () => isWishlisted(item.store, item.externalId),
    () => false
  );
  const [imgError, setImgError] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);

  const pdpUrl = `/product/${item.store}/${encodeURIComponent(item.externalId)}`;
  const primaryTitle = item.titleFa?.trim() || item.title;
  const hasPersianTitle = Boolean(item.titleFa?.trim());

  const discountPct =
    item.originalPriceUsd &&
    item.priceUsd &&
    item.originalPriceUsd > item.priceUsd
      ? Math.round(
          ((item.originalPriceUsd - item.priceUsd) / item.originalPriceUsd) * 100
        )
      : null;

  const etaHintFa =
    item.store === "amazon" ? "ارسال ۷–۱۲ روزه" : `ارسال ${meta.etaFa}`;

  const handleAddToCart = () => {
    if (item.priceUsd === null) {
      toast({
        title: "ناموجود در مبدا",
        description: "قیمت لحظه‌ای این کالا در حال حاضر قابل سفارش نیست.",
      });
      return;
    }
    add({
      store: item.store,
      externalId: item.externalId,
      title: item.title,
      titleFa: item.titleFa,
      image: item.image,
      url: item.url,
      priceUsd: item.priceUsd,
    });
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1300);
    toast({
      title: "به سبد خرید اضافه شد",
      description: primaryTitle.slice(0, 64),
    });
  };

  const handleToggleWishlist = () => {
    const now = toggleWishlist({
      store: item.store,
      externalId: item.externalId,
      title: item.title,
      titleFa: item.titleFa,
      image: item.image,
      priceUsd: item.priceUsd,
    });
    toast({
      title: now ? "به علاقه‌مندی‌ها اضافه شد" : "از علاقه‌مندی‌ها حذف شد",
    });
  };

  return (
    <article
      dir="rtl"
      className="group @container relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card font-fa transition-[border-color,box-shadow,transform] duration-300 hover:border-gold/55 hover:shadow-[0_14px_38px_-16px_rgba(10,11,13,0.22)] motion-safe:hover:-translate-y-0.5"
    >
      {/* Top Studio Media Stage */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#F8F8F6]">
        <Link
          href={pdpUrl}
          className="flex h-full w-full items-center justify-center p-3.5 sm:p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold"
        >
          {item.image && !imgError ? (
            <img
              src={item.image}
              alt={primaryTitle}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-contain mix-blend-multiply motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover:scale-105"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-ink/10 bg-white/60 p-4 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink/5 text-gold">
                <Package className="h-5 w-5" aria-hidden="true" />
              </span>
              <span
                dir="ltr"
                lang="en"
                className="ltr-inline line-clamp-2 text-xs font-medium text-muted-foreground"
              >
                {item.title}
              </span>
            </div>
          )}
        </Link>

        {/* Top-Right (RTL inline-start): Store Identity Pill + Optional Discount */}
        <div className="pointer-events-none absolute start-2.5 top-2.5 z-10 flex flex-col items-start gap-1.5">
          <span
            className={`inline-flex min-h-6 items-center gap-1.5 rounded-full border bg-white/92 px-2.5 py-0.5 text-[0.6875rem] font-semibold shadow-xs backdrop-blur-md ${meta.pillClass}`}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`}
              aria-hidden="true"
            />
            <span dir="ltr" lang="en" className="ltr-inline tracking-tight">
              {meta.label}
            </span>
            <span className="max-w-0 overflow-hidden whitespace-nowrap text-[0.6875rem] font-medium opacity-0 transition-[max-width,opacity] duration-300 group-hover:max-w-24 group-hover:opacity-95">
              · {meta.fa}
            </span>
          </span>

          {discountPct !== null && discountPct > 0 && (
            <span className="inline-flex min-h-5 items-center rounded-full bg-rose-600 px-2 py-0.5 text-[0.6875rem] font-bold text-white shadow-xs">
              {toPersianDigits(discountPct)}٪ تخفیف
            </span>
          )}
        </div>

        {/* Top-Left (RTL inline-end): Wishlist Heart + Quick-View / Landed Breakdown Trigger */}
        <div className="absolute end-2.5 top-2.5 z-10 flex flex-col gap-1.5">
          <button
            type="button"
            aria-pressed={wish}
            aria-label={
              wish
                ? `حذف ${primaryTitle} از علاقه‌مندی‌ها`
                : `افزودن ${primaryTitle} به علاقه‌مندی‌ها`
            }
            onClick={handleToggleWishlist}
            className={`relative inline-flex min-h-8 min-w-8 items-center justify-center rounded-full border shadow-xs backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
              wish
                ? "border-gold bg-gold text-ink"
                : "border-black/10 bg-white/92 text-ink/70 hover:border-ink/30 hover:text-ink"
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${wish ? "fill-ink" : ""}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            aria-label={`مشاهده سریع و محاسبه هزینه نهایی ${primaryTitle}`}
            onClick={() => setQuickOpen(true)}
            className="relative inline-flex min-h-8 min-w-8 items-center justify-center rounded-full border border-black/10 bg-white/92 text-ink/70 shadow-xs backdrop-blur-md transition-colors hover:border-gold hover:bg-gold hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div
        className={`flex flex-1 flex-col gap-2 ${
          compact ? "p-3" : "p-3.5 sm:p-4"
        }`}
      >
        {/* Bilingual Title Hierarchy */}
        <div className="min-w-0">
          <h3 className="min-w-0">
            <Link
              href={pdpUrl}
              className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              {hasPersianTitle ? (
                <span className="line-clamp-2 text-[0.84375rem] leading-relaxed font-semibold text-ink transition-colors group-hover:text-ink/85 sm:text-sm">
                  {item.titleFa}
                </span>
              ) : (
                <span
                  dir="ltr"
                  lang="en"
                  className="ltr-inline line-clamp-2 block text-start font-sans text-[0.84375rem] leading-snug font-semibold text-ink transition-colors group-hover:text-ink/85 sm:text-sm"
                >
                  {item.title}
                </span>
              )}
            </Link>
          </h3>

          {/* Secondary Model Line: Original English title so tech/sneaker shoppers see exact model */}
          {hasPersianTitle ? (
            <p
              dir="ltr"
              lang="en"
              className="ltr-inline mt-1 line-clamp-1 text-end font-sans text-[0.6875rem] text-muted-foreground"
            >
              {item.title}
            </p>
          ) : (
            <p className="mt-1 line-clamp-1 text-[0.6875rem] text-muted-foreground">
              {meta.taglineFa}
            </p>
          )}
        </div>

        {/* Rating, Sold Count & Air-Freight ETA Row */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.6875rem] text-muted-foreground">
          {item.rating !== null && (
            <span dir="ltr" lang="en" className="ltr-inline">
              <Stars rating={item.rating} reviews={compact ? null : item.reviews} />
            </span>
          )}
          {item.soldCount && !compact && (
            <span
              dir="ltr"
              lang="en"
              className="ltr-inline rounded-md bg-paper-soft px-1.5 py-0.5 text-[0.625rem] font-medium text-ink/75"
            >
              {item.soldCount}
            </span>
          )}
          <span className="ms-auto inline-flex items-center gap-1 text-[0.6875rem] text-muted-foreground">
            <Plane className="h-3 w-3 text-gold" aria-hidden="true" />
            <span>{etaHintFa}</span>
          </span>
        </div>

        {/* Price & Action Footer */}
        <footer className="mt-auto flex items-end justify-between gap-2 border-t border-border/70 pt-2.5">
          <div className="min-w-0 flex-1">
            {item.priceUsd !== null && landedIrr !== null && (
              <button
                type="button"
                onClick={() => setQuickOpen(true)}
                className="mb-0.5 inline-flex min-h-6 items-center gap-1 rounded-md px-1 py-0.5 -ms-1 text-[0.6875rem] font-medium text-muted-foreground transition-colors hover:bg-paper-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-gold"
              >
                <Calculator className="h-3 w-3 text-gold" aria-hidden="true" />
                <span>تحویل نهایی:</span>
              </button>
            )}

            <PriceTag
              priceUsd={item.priceUsd}
              priceIrr={landedIrr}
              size={compact ? "sm" : "md"}
              sourceLabelFa={landedIrr !== null ? "مبدا:" : undefined}
            />
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            aria-label={`افزودن ${primaryTitle} به سبد خرید`}
            className={`inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-xl p-2 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
              justAdded
                ? "bg-emerald-600 text-white"
                : "bg-ink text-paper hover:bg-gold hover:text-ink"
            }`}
          >
            {justAdded ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Plus className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </footer>
      </div>

      {/* Vaul Quick-View & Landed Cost Transparency Sheet */}
      <Drawer open={quickOpen} onOpenChange={setQuickOpen}>
        {quickOpen && (
          <DrawerContent
            dir="rtl"
            className="mx-auto max-h-[88svh] max-w-xl rounded-t-3xl border-border bg-card font-fa"
          >
            <div className="overflow-y-auto overscroll-contain px-4 pt-2 pb-6 sm:px-6">
              <DrawerHeader className="px-0 pt-2 pb-3 text-start">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex min-h-6 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.pillClass}`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${meta.dot}`}
                        aria-hidden="true"
                      />
                      <span>{meta.fa}</span>
                      <span aria-hidden="true" className="opacity-45">
                        ·
                      </span>
                      <span dir="ltr" lang="en" className="ltr-inline">
                        {meta.label}
                      </span>
                    </span>
                    <span className="inline-flex min-h-6 items-center gap-1 rounded-full bg-paper-soft px-2.5 py-0.5 text-xs font-medium text-ink/80">
                      <Plane className="h-3 w-3 text-gold" aria-hidden="true" />
                      <span>ارسال هوایی {meta.etaFa}</span>
                    </span>
                  </div>

                  <DrawerClose asChild>
                    <button
                      type="button"
                      aria-label="بستن پنجره مشاهده سریع"
                      className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-full border border-border bg-paper-soft/70 text-muted-foreground transition-colors hover:border-ink/40 hover:text-ink focus-visible:outline-2 focus-visible:outline-gold"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </DrawerClose>
                </div>

                <DrawerTitle className="mt-3 text-start text-base leading-relaxed font-extrabold text-ink sm:text-lg">
                  {primaryTitle}
                </DrawerTitle>

                <DrawerDescription
                  dir="ltr"
                  lang="en"
                  className="ltr-inline mt-1 text-end font-sans text-xs leading-relaxed text-muted-foreground"
                >
                  {item.title}
                </DrawerDescription>
              </DrawerHeader>

              {/* Studio Product Summary Card */}
              <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-paper/70 p-3">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F8F8F6] p-2.5 sm:h-28 sm:w-28">
                  {item.image && !imgError ? (
                    <img
                      src={item.image}
                      alt={primaryTitle}
                      className="h-full w-full object-contain mix-blend-multiply"
                    />
                  ) : (
                    <Package
                      className="h-7 w-7 text-gold"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5 text-xs">
                  {item.rating !== null && (
                    <div dir="ltr" lang="en" className="ltr-inline inline-block">
                      <Stars rating={item.rating} reviews={item.reviews} />
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 text-ink/85">
                    <ShieldCheck
                      className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>تضمین اصالت کالا و سلامت فیزیکی تا تحویل</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Calculator
                      className="h-3.5 w-3.5 shrink-0 text-gold"
                      aria-hidden="true"
                    />
                    <span>شامل حمل بین‌المللی، ترخیص گمرکی و تحویل درب منزل</span>
                  </div>
                </div>
              </div>

              {/* Exact 4-Line Landed Cost Breakdown */}
              {item.priceUsd !== null && (
                <div className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-xs">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink">
                      ریز هزینه‌های شفاف کاروان (بدون هزینه پنهان)
                    </span>
                  </div>
                  <LandedTable
                    priceUsd={item.priceUsd}
                    usdIrr={effectiveUsdIrr ?? 850_000}
                    compact
                  />
                </div>
              )}

              <DrawerFooter className="mt-4 px-0 pb-0 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    handleAddToCart();
                    setQuickOpen(false);
                  }}
                  disabled={item.priceUsd === null}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition-colors hover:bg-gold hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>افزودن به سبد خرید</span>
                  {landedIrr !== null && (
                    <span className="ms-1 rounded-lg bg-white/15 px-2 py-0.5 text-xs font-semibold">
                      {fmtTomanFa(landedIrr)}
                    </span>
                  )}
                </button>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    href={pdpUrl}
                    onClick={() => setQuickOpen(false)}
                    className="inline-flex min-h-10 items-center justify-center rounded-xl border border-border bg-paper-soft/70 px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink/40"
                  >
                    صفحه کامل محصول
                  </Link>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-ink/40 hover:text-ink"
                  >
                    <span>مشاهده در {meta.fa}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </DrawerFooter>
            </div>
          </DrawerContent>
        )}
      </Drawer>
    </article>
  );
}

export function ProductCardSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <div className="aspect-square animate-pulse bg-[#F8F8F6]" />
      <div className={`flex flex-col gap-2.5 ${compact ? "p-3" : "p-3.5 sm:p-4"}`}>
        <div className="h-3.5 w-4/5 animate-pulse rounded-md bg-paper-soft" />
        <div className="h-3 w-3/5 animate-pulse rounded-md bg-paper-soft" />
        <div className="mt-2 flex items-end justify-between border-t border-border/60 pt-2.5">
          <div className="space-y-1.5">
            <div className="h-4 w-28 animate-pulse rounded-md bg-paper-soft" />
            <div className="h-2.5 w-16 animate-pulse rounded-md bg-paper-soft" />
          </div>
          <div className="h-9 w-9 animate-pulse rounded-xl bg-paper-soft" />
        </div>
      </div>
    </div>
  );
}
