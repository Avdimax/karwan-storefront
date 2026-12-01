"use client";

// Smart-search results client — products above the fold, collapsible engine receipt,
// sticky desktop filters, and Vaul mobile filter bottom sheet.
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  Compass,
  Filter,
  Info,
  Loader2,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  CORE_HUB_SUGGESTIONS,
  fmtTomanFa,
  STORE_META,
  toPersianDigits,
  type SearchResponse,
  type StoreId,
} from "@/components/storefront/shared";
import { ProductCard, ProductCardSkeleton } from "@/components/kit/ProductCard";

const STORE_IDS: StoreId[] = ["amazon", "ebay", "aliexpress"];
type SortKey = "match" | "priceAsc" | "priceDesc" | "rating";

function parseStoresParam(raw: string | null): Set<StoreId> {
  if (!raw) return new Set(STORE_IDS);
  const parsed = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is StoreId => STORE_IDS.includes(s as StoreId));
  return new Set(parsed.length > 0 ? parsed : STORE_IDS);
}

const SORT_OPTIONS: Array<{ key: SortKey; labelFa: string }> = [
  { key: "match", labelFa: "مرتبط‌ترین (پیشنهاد کاروان)" },
  { key: "priceAsc", labelFa: "ارزان‌ترین" },
  { key: "priceDesc", labelFa: "گران‌ترین" },
  { key: "rating", labelFa: "بیشترین امتیاز" },
];

const RATING_OPTIONS = [0, 3.5, 4, 4.5] as const;

interface FilterControlsProps {
  idPrefix: string;
  storeSel: Set<StoreId>;
  onToggleStore: (store: StoreId, checked: boolean) => void;
  maxPrice: number | null;
  onChangeMaxPrice: (val: number | null) => void;
  minRating: number;
  onChangeMinRating: (val: number) => void;
  sort: SortKey;
  onChangeSort: (val: SortKey) => void;
  usdIrr: number | null;
  activeFilterCount: number;
  onReset: () => void;
}

function FilterControls({
  idPrefix,
  storeSel,
  onToggleStore,
  maxPrice,
  onChangeMaxPrice,
  minRating,
  onChangeMinRating,
  sort,
  onChangeSort,
  usdIrr,
  activeFilterCount,
  onReset,
}: FilterControlsProps) {
  const sliderId = `${idPrefix}-max-price`;

  return (
    <div dir="rtl" className="font-fa space-y-5 text-right">
      {/* Header row with reset */}
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-ink">
          <SlidersHorizontal className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
          فیلتر نتایج
          {activeFilterCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[11px] font-bold text-ink">
              {toPersianDigits(activeFilterCount)}
            </span>
          )}
        </span>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-gold transition-colors hover:bg-gold/10"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            بازنشانی
          </button>
        )}
      </div>

      {/* Stores */}
      <fieldset className="space-y-2 border-t border-border pt-4">
        <legend className="text-xs font-semibold text-muted-foreground">
          فروشگاه مبدأ
        </legend>
        <div className="mt-2 space-y-2">
          {STORE_IDS.map((s) => {
            const checkboxId = `${idPrefix}-store-${s}`;
            const meta = STORE_META[s];
            return (
              <label
                key={s}
                htmlFor={checkboxId}
                className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 text-sm text-ink transition-colors hover:bg-paper-soft"
              >
                <input
                  id={checkboxId}
                  type="checkbox"
                  checked={storeSel.has(s)}
                  onChange={(e) => onToggleStore(s, e.target.checked)}
                  className="h-4 w-4 accent-[#c9a24b]"
                />
                <span className={`h-2 w-2 rounded-full ${meta.dot}`} aria-hidden="true" />
                <span className="font-medium">{meta.fa}</span>
                <span className="mr-auto text-[11px] text-muted-foreground">
                  {meta.etaFa}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Max price USD + live Toman equivalent */}
      <div className="border-t border-border pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <label
            htmlFor={sliderId}
            className="text-xs font-semibold text-muted-foreground"
          >
            سقف قیمت کالا
          </label>
          <span dir="ltr" className="font-mono2 text-xs font-semibold text-ink">
            {maxPrice === null ? "∞" : `≤ $${maxPrice.toLocaleString("en-US")}`}
          </span>
        </div>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={2500}
          step={25}
          value={maxPrice ?? 2500}
          onChange={(e) => {
            const v = Number(e.target.value);
            onChangeMaxPrice(v >= 2500 ? null : v);
          }}
          className="mt-3 h-2 w-full cursor-pointer accent-[#c9a24b]"
        />
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>
            {maxPrice === null
              ? "بدون سقف قیمت (تا $۲,۵۰۰+)"
              : usdIrr
                ? `حداکثر حدود ${fmtTomanFa(maxPrice * usdIrr)}`
                : `تا ${toPersianDigits(maxPrice.toLocaleString("en-US"))} دلار`}
          </span>
        </div>
      </div>

      {/* Min rating */}
      <fieldset className="border-t border-border pt-4">
        <legend className="text-xs font-semibold text-muted-foreground">
          حداقل امتیاز خریداران
        </legend>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {RATING_OPTIONS.map((r) => {
            const active = minRating === r;
            return (
              <button
                key={r}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeMinRating(r)}
                className={`min-h-9 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-ink bg-ink text-paper"
                    : "border-border bg-card text-muted-foreground hover:border-ink/50 hover:text-ink"
                }`}
              >
                {r === 0 ? "همه" : `${toPersianDigits(r)}+ ★`}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Sort */}
      <fieldset className="border-t border-border pt-4">
        <legend className="text-xs font-semibold text-muted-foreground">
          مرتب‌سازی بر اساس
        </legend>
        <div className="mt-2 space-y-1">
          {SORT_OPTIONS.map((opt) => {
            const active = sort === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeSort(opt.key)}
                className={`flex min-h-9 w-full items-center justify-between rounded-xl px-3 py-1.5 text-right text-xs transition-colors ${
                  active
                    ? "bg-ink font-semibold text-paper"
                    : "text-muted-foreground hover:bg-paper-soft hover:text-ink"
                }`}
              >
                <span>{opt.labelFa}</span>
                {active && <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

export function SearchClient() {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q") ?? "";
  const storesParam = params.get("stores");

  const [data, setData] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [storeSel, setStoreSel] = useState<Set<StoreId>>(() =>
    parseStoresParam(storesParam)
  );
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [minRating, setMinRating] = useState(0);
  const [sort, setSort] = useState<SortKey>("match");

  useEffect(() => {
    setStoreSel(parseStoresParam(storesParam));
  }, [storesParam]);

  const run = useCallback(async (query: string, sel: StoreId[]) => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          limit: 12,
          translateTop: 24,
          stores: sel.length === 3 ? undefined : sel,
        }),
      });
      const json = (await r.json()) as SearchResponse & { error?: string };
      if (!r.ok || json.error) setError(json.error ?? `خطا در جست‌وجو (${r.status})`);
      else setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطای ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!q) {
      setLoading(false);
      return;
    }
    void run(q, STORE_IDS);
  }, [q, run]);

  const items = useMemo(() => {
    if (!data) return [];
    let list = data.items.filter((i) => storeSel.has(i.store));
    if (maxPrice !== null) list = list.filter((i) => (i.priceUsd ?? Infinity) <= maxPrice);
    if (minRating > 0) list = list.filter((i) => (i.rating ?? 0) >= minRating);
    const sorted = [...list];
    if (sort === "priceAsc") sorted.sort((a, b) => (a.priceUsd ?? 1e9) - (b.priceUsd ?? 1e9));
    else if (sort === "priceDesc") sorted.sort((a, b) => (b.priceUsd ?? -1) - (a.priceUsd ?? -1));
    else if (sort === "rating") sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    return sorted;
  }, [data, storeSel, maxPrice, minRating, sort]);

  const usdIrr = data?.fx.usdIrr ?? null;
  const activeFilterCount =
    (storeSel.size < STORE_IDS.length ? 1 : 0) +
    (maxPrice !== null ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (sort !== "match" ? 1 : 0);

  const handleToggleStore = (store: StoreId, checked: boolean) => {
    setStoreSel((prev) => {
      const next = new Set(prev);
      if (checked) next.add(store);
      else if (next.size > 1) next.delete(store);
      return next;
    });
  };

  const resetFilters = () => {
    setStoreSel(new Set(STORE_IDS));
    setMaxPrice(null);
    setMinRating(0);
    setSort("match");
  };

  return (
    <div dir="rtl" className="font-fa min-h-[70vh]">
      {/* Compact Search Header — keeps products immediately above the fold */}
      <div className="border-b border-line-dark bg-grid-dark bg-ink">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gold">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                جست‌وجوی زنده در فروشگاه‌های جهانی
              </p>
              <h1 className="mt-1 text-xl font-bold text-paper sm:text-2xl">
                {q ? (
                  <span>نتایج برای «{q}»</span>
                ) : (
                  <span>عبارت یا لینک محصول را وارد کنید</span>
                )}
              </h1>
            </div>
            {data && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-paper/75">
                <span className="rounded-full border border-line-dark bg-ink-soft px-3 py-1">
                  {toPersianDigits(items.length)} کالا
                </span>
                <span className="rounded-full border border-gold/30 bg-ink-soft px-3 py-1 text-gold-bright">
                  نرخ لحظه‌ای: {fmtTomanFa(data.fx.usdIrr)}
                </span>
              </div>
            )}
          </div>
          {!q && (
            <button
              type="button"
              onClick={() => router.push("/")}
              className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full border border-gold/50 px-5 py-2 text-xs font-semibold text-gold-bright transition-colors hover:bg-gold hover:text-ink"
            >
              بازگشت به جست‌وجوی صفحه اصلی
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-7">
        {/* Blocked Policy / Out-of-Scope Guidance Card */}
        {!loading && data?.blocked ? (
          <section
            aria-label="راهنمای محدوده محصولات کاروان"
            className="mx-auto my-4 max-w-3xl rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
          >
            {(() => {
              const blocked = data.blocked;
              const isHard = blocked.action === "HARD_EXCLUDE";
              const hubs = blocked.suggestedHubs ?? CORE_HUB_SUGGESTIONS;
              return (
                <div className="flex flex-col items-start gap-5 text-right">
                  <div className="flex items-center gap-3">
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
                      <span className="text-[11px] font-semibold text-gold">
                        {isHard ? "محدودیت قانونی و گمرکی" : "محدوده تخصصی کاروان"}
                      </span>
                      <h2 className="mt-0.5 text-lg font-extrabold text-ink sm:text-xl">
                        {blocked.titleFa ?? "این کالا در کاروان قابل سفارش نیست"}
                      </h2>
                    </div>
                  </div>

                  <p className="text-sm leading-7 text-muted-foreground">
                    {blocked.messageFa}
                  </p>

                  <div className="w-full border-t border-border pt-4">
                    <p className="mb-3 text-xs font-bold text-ink">
                      دسته‌بندی‌های تخصصی و مجاز کاروان:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {hubs.map((hub) => (
                        <Link
                          key={hub.href}
                          href={hub.href}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-paper-soft px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold hover:bg-gold/15"
                        >
                          {hub.labelFa}
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="pt-1">
                    <Link
                      href="/"
                      className="inline-flex min-h-10 items-center justify-center rounded-xl bg-ink px-5 py-2.5 text-xs font-bold text-paper transition-colors hover:bg-gold hover:text-ink"
                    >
                      بازگشت به صفحه اصلی
                    </Link>
                  </div>
                </div>
              );
            })()}
          </section>
        ) : (
          <>
        {/* Mobile sticky filter & sort bar (< lg) */}
        <div className="sticky top-[114px] md:top-[151px] z-30 -mx-4 mb-4 flex items-center justify-between gap-3 border-y border-border bg-paper/95 px-4 py-2.5 backdrop-blur-md sm:-mx-6 sm:px-6 lg:hidden">
          <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
            <DrawerTrigger asChild>
              <button
                type="button"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-ink/80 bg-ink px-3.5 py-2 text-xs font-semibold text-paper shadow-xs transition-colors hover:bg-gold hover:text-ink"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                <span>فیلترها و مرتب‌سازی</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[11px] font-bold text-ink">
                    {toPersianDigits(activeFilterCount)}
                  </span>
                )}
              </button>
            </DrawerTrigger>
            <DrawerContent dir="rtl" className="font-fa max-h-[85dvh] bg-card text-right">
              <DrawerHeader className="border-b border-border pb-3 text-right">
                <div className="flex items-center justify-between">
                  <DrawerTitle className="text-base font-bold text-ink">
                    فیلترها و مرتب‌سازی
                  </DrawerTitle>
                  <DrawerClose asChild>
                    <button
                      type="button"
                      aria-label="بستن فیلترها"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-ink"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </DrawerClose>
                </div>
                <DrawerDescription className="text-xs text-muted-foreground">
                  فیلتر بر اساس فروشگاه، سقف قیمت (دلار و تومان)، امتیاز و ترتیب نمایش
                </DrawerDescription>
              </DrawerHeader>
              <div className="overflow-y-auto px-4 py-4">
                <FilterControls
                  idPrefix="mobile"
                  storeSel={storeSel}
                  onToggleStore={handleToggleStore}
                  maxPrice={maxPrice}
                  onChangeMaxPrice={setMaxPrice}
                  minRating={minRating}
                  onChangeMinRating={setMinRating}
                  sort={sort}
                  onChangeSort={setSort}
                  usdIrr={usdIrr}
                  activeFilterCount={activeFilterCount}
                  onReset={resetFilters}
                />
              </div>
              <DrawerFooter className="border-t border-border bg-paper-soft/50 pt-3">
                <div className="flex gap-2">
                  <DrawerClose asChild>
                    <button
                      type="button"
                      className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-paper transition-colors hover:bg-gold hover:text-ink"
                    >
                      مشاهده {toPersianDigits(items.length)} کالا
                    </button>
                  </DrawerClose>
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-ink"
                    >
                      حذف فیلترها
                    </button>
                  )}
                </div>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {loading ? (
              <span>در حال دریافت...</span>
            ) : (
              <span>
                <strong className="text-ink">{toPersianDigits(items.length)}</strong> نتیجه
              </span>
            )}
          </div>
        </div>

        {/* Collapsible Engine Receipt — closed by default so products appear immediately */}
        {data && (
          <Collapsible
            open={receiptOpen}
            onOpenChange={setReceiptOpen}
            className="mb-5 rounded-2xl border border-border bg-card"
          >
            <CollapsibleTrigger asChild>
              <button
                type="button"
                className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2.5 text-right text-xs transition-colors hover:bg-paper-soft/60"
              >
                <span className="inline-flex items-center gap-2 font-medium text-ink">
                  <span className="h-2 w-2 rounded-full bg-live" aria-hidden="true" />
                  <span>
                    جزئیات موتور جست‌وجو هوشمند — {toPersianDigits(data.stores.length)} فروشگاه بررسی شد
                  </span>
                </span>
                <span className="inline-flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span dir="ltr" className="hidden font-mono2 sm:inline">
                    {data.classified.normalized}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-gold transition-transform duration-200 ${
                      receiptOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </span>
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent className="border-t border-border px-4 py-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground">
                    کلیدواژه‌های استخراج‌شده
                  </p>
                  <div dir="ltr" className="mt-1.5 flex flex-wrap justify-end gap-1">
                    {data.classified.keywords.slice(0, 6).map((k) => (
                      <span
                        key={k}
                        className="rounded border border-border bg-paper-soft px-1.5 py-0.5 font-mono2 text-[11px] text-ink"
                      >
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground">
                    دسته و برندها
                  </p>
                  <p className="mt-1.5 text-xs text-ink">
                    {data.classified.category ?? "عمومی"}
                    {data.classified.brands.length > 0 &&
                      ` · ${data.classified.brands.join(", ")}`}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground">
                    تحلیل سقف بودجه
                  </p>
                  <p className="mt-1.5 text-xs text-ink">
                    {data.classified.priceCapUsd
                      ? `تا $${data.classified.priceCapUsd}`
                      : "بدون محدودیت بودجه"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground">
                    خلاصه موتور
                  </p>
                  <p dir="ltr" className="mt-1.5 font-mono2 text-[11px] text-muted-foreground">
                    {data.rawCount} raw → {data.uniqueCount} unique · {data.totalMs}ms
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                {data.stores.map((s) => (
                  <span
                    key={s.store}
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 font-mono2 text-[10px] uppercase text-muted-foreground"
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        s.mode === "LIVE"
                          ? "bg-live"
                          : s.mode === "SIM"
                            ? "bg-muted-foreground/50"
                            : "bg-destructive"
                      }`}
                      aria-hidden="true"
                    />
                    {STORE_META[s.store].label} {s.mode} {s.ms}ms · {s.fetched}
                  </span>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* Desktop sticky sidebar (hidden < lg) */}
          <aside className="hidden h-max lg:sticky lg:top-40 lg:block">
            <div className="rounded-2xl border border-border bg-card p-5">
              <FilterControls
                idPrefix="desktop"
                storeSel={storeSel}
                onToggleStore={handleToggleStore}
                maxPrice={maxPrice}
                onChangeMaxPrice={setMaxPrice}
                minRating={minRating}
                onChangeMinRating={setMinRating}
                sort={sort}
                onChangeSort={setSort}
                usdIrr={usdIrr}
                activeFilterCount={activeFilterCount}
                onReset={resetFilters}
              />
            </div>
          </aside>

          {/* Product Results Grid — immediately above the fold */}
          <div className="min-w-0">
            {error && (
              <div
                role="alert"
                className="mb-4 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            {loading && (
              <div>
                <p className="mb-4 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
                  در حال جست‌وجوی همزمان در آمازون، ایبی و علی‌اکسپرس و محاسبه قیمت تومانی...
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <ProductCardSkeleton key={i} />
                  ))}
                </div>
              </div>
            )}

            {!loading && data && (
              <>
                {(() => {
                  const tier2Notice = items.find((it) => it.policyNoticeFa)?.policyNoticeFa;
                  return tier2Notice ? (
                    <div
                      role="note"
                      className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs leading-6 text-amber-900 dark:text-amber-200"
                    >
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                      <span>{tier2Notice}</span>
                    </div>
                  ) : null;
                })()}
                <div className="mb-4 hidden flex-wrap items-center gap-2 text-sm lg:flex">
                  <span className="font-bold text-ink">
                    {toPersianDigits(items.length)} کالا
                  </span>
                  <span className="text-muted-foreground">برای</span>
                  <span dir="ltr" className="rounded bg-paper-soft px-2 py-0.5 font-mono2 text-xs text-ink">
                    {data.classified.normalized}
                  </span>
                  {activeFilterCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-medium text-ink">
                      <Filter className="h-3 w-3 text-gold" aria-hidden="true" />
                      {toPersianDigits(activeFilterCount)} فیلتر فعال
                    </span>
                  )}
                </div>

                {items.length === 0 ? (
                  <div className="rounded-2xl border border-border bg-card p-8 text-center">
                    <p className="text-base font-bold text-ink">
                      کالایی با این فیلترها پیدا نشد.
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      سقف قیمت را افزایش دهید یا فروشگاه‌های بیشتری را فعال کنید.
                    </p>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-paper hover:bg-gold hover:text-ink"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        حذف همه فیلترها
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
                    {items.map((item, i) => (
                      <ProductCard
                        key={`${item.store}-${item.externalId}`}
                        item={item}
                        index={i}
                        usdIrr={usdIrr}
                      />
                    ))}
                  </div>
                )}

                {data.warnings.length > 0 && (
                  <ul className="mt-6 space-y-1">
                    {data.warnings.map((w) => (
                      <li key={w} dir="ltr" className="font-mono2 text-[10px] tracking-wide text-muted-foreground">
                        ⚠ {w}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            {!loading && !data && !error && q && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <X className="h-4 w-4" aria-hidden="true" /> نتیجه‌ای یافت نشد — کلیدواژه دیگری امتحان کنید.
              </p>
            )}
          </div>
        </div>
          </>
        )}
      </div>
    </div>
  );
}
