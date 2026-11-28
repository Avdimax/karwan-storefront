"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  ArrowUpLeft,
  ArrowUpRight,
  Boxes,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Footprints,
  Globe2,
  Home,
  LayoutGrid,
  Smartphone,
  Sparkles,
  Watch,
  X,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { DEPARTMENT_TREE, type DepartmentItem } from "@/lib/site";
import {
  EXTENDED_STORES,
  STORE_META,
  type Locale,
} from "@/components/storefront/shared";

const PINNED_GLOBAL_BRANDS = [
  "Apple",
  "Sony",
  "Nike",
  "New Balance",
  "NVIDIA",
  "ASUS",
] as const;

const STORE_ORIGINS = [
  {
    key: "amazon",
    label: STORE_META.amazon.label,
    fa: STORE_META.amazon.fa,
    etaFa: STORE_META.amazon.etaFa,
    etaEn: STORE_META.amazon.etaEn,
    originFa: STORE_META.amazon.originFa,
    dot: STORE_META.amazon.dot,
    pillClass: STORE_META.amazon.pillClass,
    href: "/search?q=best+sellers&stores=amazon",
  },
  {
    key: "ebay",
    label: STORE_META.ebay.label,
    fa: STORE_META.ebay.fa,
    etaFa: STORE_META.ebay.etaFa,
    etaEn: STORE_META.ebay.etaEn,
    originFa: STORE_META.ebay.originFa,
    dot: STORE_META.ebay.dot,
    pillClass: STORE_META.ebay.pillClass,
    href: "/search?q=sneakers+electronics&stores=ebay",
  },
  {
    key: "aliexpress",
    label: STORE_META.aliexpress.label,
    fa: STORE_META.aliexpress.fa,
    etaFa: STORE_META.aliexpress.etaFa,
    etaEn: STORE_META.aliexpress.etaEn,
    originFa: STORE_META.aliexpress.originFa,
    dot: STORE_META.aliexpress.dot,
    pillClass: STORE_META.aliexpress.pillClass,
    href: "/search?q=smart+gadgets&stores=aliexpress",
  },
  {
    key: "alibaba",
    label: EXTENDED_STORES.alibaba.label,
    fa: EXTENDED_STORES.alibaba.shortFa,
    etaFa: EXTENDED_STORES.alibaba.etaFa,
    etaEn: EXTENDED_STORES.alibaba.etaEn,
    originFa: EXTENDED_STORES.alibaba.originFa,
    dot: EXTENDED_STORES.alibaba.dot,
    pillClass: EXTENDED_STORES.alibaba.pillClass,
    href: EXTENDED_STORES.alibaba.href,
  },
] as const;

function DepartmentIcon({
  slug,
  className = "h-4 w-4",
}: {
  slug: string;
  className?: string;
}) {
  switch (slug) {
    case "electronics":
      return <Smartphone className={className} aria-hidden="true" />;
    case "shoes":
      return <Footprints className={className} aria-hidden="true" />;
    case "pc-parts":
      return <Cpu className={className} aria-hidden="true" />;
    case "home":
      return <Home className={className} aria-hidden="true" />;
    case "lifestyle":
      return <Watch className={className} aria-hidden="true" />;
    case "wholesale":
      return <Boxes className={className} aria-hidden="true" />;
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

function shortDeptFa(dept: DepartmentItem): string {
  if (dept.slug === "home") return "خانه و دایسون";
  if (dept.slug === "wholesale") return "خرید عمده علی‌بابا";
  if (dept.slug === "pc-parts") return "قطعات کامپیوتر";
  return dept.titleFa;
}

export interface CategoryMegaMenuProps {
  locale?: Locale;
}

export function CategoryMegaMenu({ locale = "fa" }: CategoryMegaMenuProps) {
  const isFa = locale === "fa";
  const pathname = usePathname();
  const [openState, setOpenState] = useState<{
    open: boolean;
    path: string;
  }>({ open: false, path: "" });
  const [hoverPreview, setHoverPreview] = useState(false);
  const [activeSlug, setActiveSlug] = useState<string>(
    DEPARTMENT_TREE[0]?.slug ?? "electronics"
  );

  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const open = openState.open && openState.path === pathname;
  const setOpen = (next: boolean) => {
    setOpenState({ open: next, path: pathname });
    if (!next) setHoverPreview(false);
  };

  const activeDept = useMemo(
    () =>
      DEPARTMENT_TREE.find((d) => d.slug === activeSlug) ?? DEPARTMENT_TREE[0],
    [activeSlug]
  );

  const mergedBrands = useMemo(() => {
    const deptBrands = activeDept?.featuredBrands ?? [];
    const seen = new Set<string>();
    const out: { name: string; highlighted: boolean }[] = [];

    for (const b of PINNED_GLOBAL_BRANDS) {
      seen.add(b.toLowerCase());
      out.push({
        name: b,
        highlighted: deptBrands.some(
          (db) => db.toLowerCase() === b.toLowerCase()
        ),
      });
    }
    for (const b of deptBrands) {
      if (!seen.has(b.toLowerCase()) && out.length < 10) {
        seen.add(b.toLowerCase());
        out.push({ name: b, highlighted: true });
      }
    }
    return out;
  }, [activeDept]);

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
      setOpenState({ open: true, path: pathname });
    }
  };

  const handlePointerLeave = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || !canHover()) return;
    if (!hoverPreview) return;
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setHoverPreview(false);
      setOpenState({ open: false, path: pathname });
    }, 150);
  };

  const handleTriggerClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (hoverPreview && open) {
      e.preventDefault();
      setHoverPreview(false);
    }
  };

  const handleBlurCapture = (e: React.FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    if (!next) return;
    const insideTrigger = wrapperRef.current?.contains(next);
    const insidePanel = panelRef.current?.contains(next);
    if (!insideTrigger && !insidePanel) {
      setOpen(false);
    }
  };

  if (!activeDept) return null;

  return (
    <div
      ref={wrapperRef}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onBlurCapture={handleBlurCapture}
      className="hidden lg:inline-flex"
    >
      <Popover
        open={open}
        onOpenChange={(next) => {
          clearCloseTimer();
          setOpen(next);
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            onClick={handleTriggerClick}
            aria-expanded={open}
            className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
              open
                ? "border-ink bg-ink text-paper shadow-sm"
                : "border-border bg-card text-ink hover:border-gold hover:bg-paper-soft"
            }`}
          >
            <LayoutGrid
              className={`h-4 w-4 shrink-0 ${open ? "text-gold" : "text-gold"}`}
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">
              {isFa ? "دسته‌بندی کالاها" : "All Categories"}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-200 ${
                open ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>
        </PopoverTrigger>

        <PopoverContent
          ref={panelRef}
          align="start"
          sideOffset={10}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onBlurCapture={handleBlurCapture}
          className="relative z-50 w-[min(94vw,60rem)] overflow-visible rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-[0_28px_70px_-16px_rgba(10,10,11,0.28)] before:absolute before:inset-x-0 before:bottom-full before:h-3 before:content-['']"
        >
          <div className="grid grid-cols-12 overflow-hidden rounded-2xl">
            {/* Pane 1 (RTL Right / Start Rail): 6 Major Departments */}
            <div className="col-span-4 flex flex-col justify-between border-e border-border bg-paper-soft/75 p-2.5 xl:col-span-3">
              <div className="space-y-1">
                <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-semibold text-muted-foreground">
                  {isFa ? "بخش‌های اصلی کاروان" : "Global Departments"}
                </p>

                {DEPARTMENT_TREE.map((dept) => {
                  const isActive = dept.slug === activeDept.slug;
                  return (
                    <button
                      key={dept.slug}
                      type="button"
                      onMouseEnter={() => setActiveSlug(dept.slug)}
                      onFocus={() => setActiveSlug(dept.slug)}
                      onClick={() => setActiveSlug(dept.slug)}
                      className={`group flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-start text-sm transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
                        isActive
                          ? "bg-ink font-semibold text-paper shadow-xs"
                          : "font-medium text-ink/85 hover:bg-card hover:text-ink"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors"
                          style={{
                            backgroundColor: isActive
                              ? `${dept.accent}28`
                              : "rgba(10,10,11,0.05)",
                            color: isActive ? dept.accent : "currentColor",
                          }}
                        >
                          <DepartmentIcon slug={dept.slug} />
                        </span>
                        <span className="truncate">
                          {isFa ? shortDeptFa(dept) : dept.titleEn}
                        </span>
                      </span>

                      {isFa ? (
                        <ChevronLeft
                          className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                            isActive
                              ? "-translate-x-0.5 text-gold"
                              : "text-muted-foreground opacity-50 group-hover:opacity-100"
                          }`}
                          aria-hidden="true"
                        />
                      ) : (
                        <ChevronRight
                          className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                            isActive
                              ? "translate-x-0.5 text-gold"
                              : "text-muted-foreground opacity-50 group-hover:opacity-100"
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <Link
                href="/collections"
                onClick={() => setOpen(false)}
                className="mt-3 flex items-center justify-between rounded-xl border border-gold/35 bg-gold/10 px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-gold hover:text-ink"
              >
                <span>
                  {isFa
                    ? "مشاهده همه دسته‌بندی‌ها"
                    : "Explore All Collections"}
                </span>
                {isFa ? (
                  <ArrowUpLeft className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </Link>
            </div>

            {/* Pane 2 (Center): Active Department Sub-Categories Grid */}
            <div className="col-span-5 flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-3 border-b border-border pb-3.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: activeDept.accent }}
                        aria-hidden="true"
                      />
                      <h3 className="text-base font-bold text-ink">
                        {isFa ? activeDept.titleFa : activeDept.titleEn}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {isFa ? activeDept.taglineFa : activeDept.titleFa}
                    </p>
                  </div>

                  <Link
                    href={activeDept.href}
                    onClick={() => setOpen(false)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-paper transition-colors hover:bg-gold hover:text-ink"
                  >
                    <span>{isFa ? "ورود به بخش" : "View Hub"}</span>
                    {isFa ? (
                      <ArrowUpLeft className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    )}
                  </Link>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {activeDept.subcategories.map((sub) => (
                    <Link
                      key={sub.href + sub.labelEn}
                      href={sub.href}
                      onClick={() => setOpen(false)}
                      className="group flex flex-col justify-between rounded-xl border border-border/80 bg-paper/60 p-3 transition-all hover:border-gold hover:bg-card hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                    >
                      <span className="text-xs font-semibold text-ink group-hover:text-ink">
                        {isFa ? sub.labelFa : sub.labelEn}
                      </span>
                      <span
                        lang="en"
                        dir="ltr"
                        className="mt-1 flex items-center justify-between font-mono2 text-[10px] text-muted-foreground"
                      >
                        <span className="truncate">
                          {isFa ? sub.labelEn : sub.labelFa}
                        </span>
                        <span className="text-gold opacity-0 transition-opacity group-hover:opacity-100">
                          →
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-paper-soft/80 px-3.5 py-2.5 text-[11px] text-muted-foreground">
                <span>
                  {isFa
                    ? "تضمین اصالت فیزیکی کالا و محاسبه شفاف گمرک تا درب منزل"
                    : "Authenticity inspected at our hub · Full customs clearance"}
                </span>
                <Link
                  href="/deals"
                  onClick={() => setOpen(false)}
                  className="shrink-0 font-semibold text-ink underline-offset-4 hover:text-gold hover:underline"
                >
                  {isFa ? "پیشنهادهای ویژه 🔥" : "Hot Deals 🔥"}
                </Link>
              </div>
            </div>

            {/* Pane 3 (RTL Left / End Promo Pane): Featured Global Brands + Store Origin Badges */}
            <div className="col-span-3 flex flex-col justify-between border-s border-border bg-ink p-4 text-paper xl:col-span-4">
              {/* Featured Global Brands */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gold-bright">
                    {isFa ? "برندهای جهانی منتخب" : "Featured Global Brands"}
                  </span>
                  <Globe2
                    className="h-3.5 w-3.5 text-paper/45"
                    aria-hidden="true"
                  />
                </div>

                <div
                  dir="ltr"
                  lang="en"
                  className="mt-2.5 flex flex-wrap gap-1.5"
                >
                  {mergedBrands.map((brand) => (
                    <Link
                      key={brand.name}
                      href={`/search?q=${encodeURIComponent(brand.name)}`}
                      onClick={() => setOpen(false)}
                      className={`inline-flex min-h-7 items-center rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all hover:border-gold hover:bg-gold hover:text-ink ${
                        brand.highlighted
                          ? "border-gold/45 bg-gold/14 text-paper"
                          : "border-white/12 bg-white/[0.05] text-paper/80"
                      }`}
                    >
                      {brand.name}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Store Origin Badges */}
              <div className="mt-4 border-t border-white/10 pt-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-paper/90">
                    {isFa ? "فروشگاه‌های مبدا خرید" : "Global Source Stores"}
                  </span>
                  <Link
                    href="/stores"
                    onClick={() => setOpen(false)}
                    className="text-[11px] text-gold-bright hover:underline"
                  >
                    {isFa ? "وضعیت هاب‌ها" : "All hubs"}
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-1.5 xl:grid-cols-2">
                  {STORE_ORIGINS.map((st) => (
                    <Link
                      key={st.key}
                      href={st.href}
                      onClick={() => setOpen(false)}
                      className="group flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 transition-colors hover:border-gold/50 hover:bg-white/[0.09]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${st.dot}`}
                            aria-hidden="true"
                          />
                          <span className="truncate text-xs font-semibold text-paper">
                            {isFa ? st.fa : st.label}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-paper/55">
                          {isFa
                            ? `${st.originFa} · ${st.etaFa}`
                            : `${st.label} · ${st.etaEn}`}
                        </div>
                      </div>
                      <span
                        lang="en"
                        dir="ltr"
                        className="shrink-0 rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono2 text-[9.5px] font-medium text-paper/75 group-hover:text-gold-bright"
                      >
                        {st.label}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export interface MobileCategoryExplorerProps {
  locale?: Locale;
  onNavigate?: () => void;
}

export function MobileCategoryExplorer({
  locale = "fa",
  onNavigate,
}: MobileCategoryExplorerProps) {
  const isFa = locale === "fa";
  const [activeSlug, setActiveSlug] = useState<string>(
    DEPARTMENT_TREE[0]?.slug ?? "electronics"
  );

  const activeDept = useMemo(
    () =>
      DEPARTMENT_TREE.find((d) => d.slug === activeSlug) ?? DEPARTMENT_TREE[0],
    [activeSlug]
  );

  const mergedBrands = useMemo(() => {
    const set = new Set<string>([
      ...(activeDept?.featuredBrands ?? []),
      ...PINNED_GLOBAL_BRANDS,
    ]);
    return Array.from(set).slice(0, 8);
  }, [activeDept]);

  if (!activeDept) return null;

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden border-t border-border">
      {/* Split-View Narrow Rail */}
      <div
        role="tablist"
        aria-orientation="vertical"
        aria-label={isFa ? "بخش‌های کالا" : "Departments"}
        className="w-[108px] shrink-0 overflow-y-auto overscroll-contain border-e border-border bg-paper-soft/80 py-2 sm:w-[140px]"
      >
        {DEPARTMENT_TREE.map((dept) => {
          const selected = dept.slug === activeDept.slug;
          return (
            <button
              key={dept.slug}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveSlug(dept.slug)}
              className={`relative flex min-h-14 w-full flex-col items-center justify-center gap-1.5 px-2 py-2.5 text-center text-[11px] leading-tight transition-colors ${
                selected
                  ? "bg-card font-bold text-ink"
                  : "font-medium text-muted-foreground hover:text-ink"
              }`}
            >
              {selected && (
                <span
                  className="absolute inset-y-2 start-0 w-1 rounded-e-full"
                  style={{ backgroundColor: dept.accent }}
                  aria-hidden="true"
                />
              )}
              <span
                className="flex h-8 w-8 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: selected
                    ? `${dept.accent}20`
                    : "rgba(10,10,11,0.05)",
                  color: selected ? dept.accent : "currentColor",
                }}
              >
                <DepartmentIcon slug={dept.slug} className="h-4 w-4" />
              </span>
              <span className="line-clamp-2">
                {isFa ? shortDeptFa(dept) : dept.titleEn}
              </span>
            </button>
          );
        })}
      </div>

      {/* Split-View Active Department Content Pane */}
      <div
        role="tabpanel"
        className="flex-1 overflow-y-auto overscroll-contain bg-paper p-3.5 pb-8 sm:p-5"
      >
        {/* Department Hero Banner */}
        <Link
          href={activeDept.href}
          onClick={onNavigate}
          className="flex items-center justify-between gap-3 rounded-2xl bg-ink p-3.5 text-paper shadow-sm"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: activeDept.accent }}
                aria-hidden="true"
              />
              <span className="truncate text-sm font-bold">
                {isFa ? activeDept.titleFa : activeDept.titleEn}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-paper/70">
              {isFa ? activeDept.taglineFa : activeDept.titleFa}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[11px] font-bold text-ink">
            <span>{isFa ? "همه" : "All"}</span>
            {isFa ? (
              <ArrowUpLeft className="h-3 w-3" aria-hidden="true" />
            ) : (
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            )}
          </span>
        </Link>

        {/* Subcategories Grid */}
        <div className="mt-4">
          <p className="mb-2 text-xs font-bold text-ink">
            {isFa ? "زیرمجموعه‌های منتخب" : "Sub-Categories"}
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {activeDept.subcategories.map((sub) => (
              <Link
                key={sub.href + sub.labelEn}
                href={sub.href}
                onClick={onNavigate}
                className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-xs font-semibold text-ink active:scale-[0.99]"
              >
                <span className="truncate">
                  {isFa ? sub.labelFa : sub.labelEn}
                </span>
                <span
                  lang="en"
                  dir="ltr"
                  className="shrink-0 font-mono2 text-[10px] text-muted-foreground"
                >
                  {isFa ? sub.labelEn : "→"}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Featured Global Brands */}
        <div className="mt-5">
          <p className="mb-2 text-xs font-bold text-ink">
            {isFa ? "برندهای جهانی" : "Global Brands"}
          </p>
          <div dir="ltr" lang="en" className="flex flex-wrap gap-1.5">
            {mergedBrands.map((brand) => (
              <Link
                key={brand}
                href={`/search?q=${encodeURIComponent(brand)}`}
                onClick={onNavigate}
                className="inline-flex min-h-8 items-center rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-ink hover:border-gold"
              >
                {brand}
              </Link>
            ))}
          </div>
        </div>

        {/* Store Origin Pills */}
        <div className="mt-5">
          <p className="mb-2 text-xs font-bold text-ink">
            {isFa ? "خرید مستقیم از فروشگاه‌های جهان" : "Shop by Global Store"}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {STORE_ORIGINS.map((st) => (
              <Link
                key={st.key}
                href={st.href}
                onClick={onNavigate}
                className="flex items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-2"
              >
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${st.dot}`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-ink">
                    {isFa ? st.fa : st.label}
                  </div>
                  <div className="truncate text-[10px] text-muted-foreground">
                    {isFa ? st.etaFa : st.etaEn}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export interface MobileCategoryDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale?: Locale;
}

export function MobileCategoryDrawer({
  open,
  onOpenChange,
  locale = "fa",
}: MobileCategoryDrawerProps) {
  const isFa = locale === "fa";

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="h-[85svh] max-h-[85svh] overflow-hidden rounded-t-3xl border-t border-border bg-paper overscroll-contain">
        <DrawerHeader className="flex flex-row items-center justify-between border-b border-border/60 px-4 py-3 text-start">
          <div>
            <DrawerTitle className="text-base font-bold text-ink">
              {isFa ? "دسته‌بندی کالاهای جهانی" : "Global Categories"}
            </DrawerTitle>
            <DrawerDescription className="text-xs text-muted-foreground">
              {isFa
                ? "انتخاب دپارتمان، برند یا فروشگاه مبدا"
                : "Browse departments, global brands & source stores"}
            </DrawerDescription>
          </div>
          <DrawerClose asChild>
            <button
              type="button"
              aria-label={isFa ? "بستن دسته‌بندی‌ها" : "Close categories"}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </DrawerClose>
        </DrawerHeader>

        <MobileCategoryExplorer
          locale={locale}
          onNavigate={() => onOpenChange(false)}
        />
      </DrawerContent>
    </Drawer>
  );
}
