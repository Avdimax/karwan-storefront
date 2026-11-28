"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ArrowUpLeft,
  ArrowUpRight,
  ClipboardPaste,
  Flame,
  Home,
  Languages,
  LayoutGrid,
  Link2,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from "lucide-react";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { MobileCategoryDrawer } from "@/components/kit/CategoryMegaMenu";
import { useCart, cartCount } from "@/lib/cart-store";
import { DEAL_TIERS } from "@/lib/site";
import {
  EXTENDED_STORES,
  STORE_META,
  URL_RE,
  detectUrlStore,
  isPersianText,
  toPersianDigits,
  type Locale,
  type StoreId,
} from "@/components/storefront/shared";

const emptySubscribe = () => () => {};

const QUICK_SEARCH_CHIPS = [
  { fa: "ایرپاد پرو ۲", en: "AirPods Pro 2", q: "apple airpods pro 2" },
  {
    fa: "هدفون سونی XM5",
    en: "Sony WH-1000XM5",
    q: "sony wh-1000xm5 headphones",
  },
  {
    fa: "کتونی نایک رانینگ",
    en: "Nike Running",
    q: "nike vomero running shoes",
  },
  {
    fa: "کارت گرافیک RTX 5070",
    en: "RTX 5070 GPU",
    q: "nvidia rtx 5070 graphics card",
  },
  { fa: "سشوار و جارو دایسون", en: "Dyson Airwrap", q: "dyson vacuum airwrap" },
  { fa: "نیوبالانس ۹۰۶۰", en: "New Balance 9060", q: "new balance 9060" },
] as const;

type StoreScope = "all" | StoreId;

export interface MobileBottomNavProps {
  locale?: Locale;
  categoryOpen?: boolean;
  onCategoryOpenChange?: (open: boolean) => void;
  searchOpen?: boolean;
  onSearchOpenChange?: (open: boolean) => void;
}

export function MobileBottomNav({
  locale = "fa",
  categoryOpen: controlledCategoryOpen,
  onCategoryOpenChange,
  searchOpen: controlledSearchOpen,
  onSearchOpenChange,
}: MobileBottomNavProps) {
  const isFa = locale === "fa";
  const pathname = usePathname();
  const router = useRouter();

  const items = useCart((s) => s.items);
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const count = isHydrated ? cartCount(items) : 0;

  // Pathname-scoped fallback states so navigation always dismisses sheets cleanly
  const [internalCatState, setInternalCatState] = useState<{
    open: boolean;
    path: string;
  }>({ open: false, path: "" });
  const [internalSearchState, setInternalSearchState] = useState<{
    open: boolean;
    path: string;
  }>({ open: false, path: "" });

  const categoryOpen =
    controlledCategoryOpen ??
    (internalCatState.open && internalCatState.path === pathname);
  const setCategoryOpen = (next: boolean) => {
    if (onCategoryOpenChange) {
      onCategoryOpenChange(next);
    } else {
      setInternalCatState({ open: next, path: pathname });
    }
  };

  const searchOpen =
    controlledSearchOpen ??
    (internalSearchState.open && internalSearchState.path === pathname);
  const setSearchOpen = (next: boolean) => {
    if (onSearchOpenChange) {
      onSearchOpenChange(next);
    } else {
      setInternalSearchState({ open: next, path: pathname });
    }
  };

  // Smart Search Drawer state
  const [query, setQuery] = useState("");
  const [storeScope, setStoreScope] = useState<StoreScope>("all");
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const mobileSearchInputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const trimmed = query.trim();
  const detectedUrlStore = useMemo(() => detectUrlStore(trimmed), [trimmed]);
  const hasPersian = useMemo(
    () => trimmed.length > 1 && isPersianText(trimmed),
    [trimmed]
  );
  const isUrl = useMemo(() => URL_RE.test(trimmed), [trimmed]);

  const executeSearch = (overrideQuery?: string) => {
    const finalQuery = (overrideQuery ?? query).trim();
    if (!finalQuery) {
      inputRef.current?.focus();
      return;
    }
    const params = new URLSearchParams({ q: finalQuery });
    if (storeScope !== "all") {
      params.set("stores", storeScope);
    }
    setSearchOpen(false);
    router.push(`/search?${params.toString()}`);
  };

  const handlePasteFromClipboard = async () => {
    setPasteNotice(null);
    try {
      if (navigator.clipboard?.readText) {
        const clip = (await navigator.clipboard.readText()).trim();
        if (clip) {
          setQuery(clip);
          inputRef.current?.focus();
          setPasteNotice(
            isFa
              ? "متن کلیپ‌بورد جای‌گذاری شد — آماده جست‌وجو"
              : "Pasted from clipboard — ready to search"
          );
          return;
        }
      }
      inputRef.current?.focus();
      setPasteNotice(
        isFa
          ? "کادر فعال شد؛ لینک محصول را در کادر بالا بچسبانید"
          : "Input focused — long-press to paste your product link"
      );
    } catch {
      inputRef.current?.focus();
      setPasteNotice(
        isFa
          ? "کادر فعال شد؛ لینک آمازون، ایبی یا علی‌اکسپرس را بچسبانید"
          : "Input focused — paste your Amazon, eBay, or AliExpress URL above"
      );
    }
  };

  const isHomeActive = pathname === "/" && !categoryOpen && !searchOpen;
  const isCategoriesRoute =
    (pathname === "/collections" || pathname.startsWith("/collections/")) &&
    !searchOpen;
  const isCartActive = pathname === "/cart" && !categoryOpen && !searchOpen;
  const isAccountActive =
    pathname.startsWith("/account") && !categoryOpen && !searchOpen;

  return (
    <>
      <nav
        aria-label={isFa ? "دسترسی سریع موبایل" : "Mobile dock"}
        className="glass-dock pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-border/85 pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-10px_30px_-14px_rgba(10,10,11,0.22)] lg:hidden"
      >
        <div className="mx-auto grid h-[60px] max-w-lg grid-cols-5 items-center px-1.5">
          {/* 1. Home */}
          <Link
            href="/"
            aria-current={isHomeActive ? "page" : undefined}
            className={`relative flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10.5px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold ${
              isHomeActive
                ? "font-bold text-ink"
                : "font-medium text-muted-foreground hover:text-ink"
            }`}
          >
            {isHomeActive && (
              <span
                className="absolute top-0 h-[3px] w-7 rounded-b-full bg-gold"
                aria-hidden="true"
              />
            )}
            <Home
              className={`h-[19px] w-[19px] ${
                isHomeActive ? "text-gold" : ""
              }`}
              aria-hidden="true"
            />
            <span>{isFa ? "خانه" : "Home"}</span>
          </Link>

          {/* 2. Categories (Opens Mobile Category Vaul Drawer) */}
          <button
            type="button"
            aria-expanded={categoryOpen}
            onClick={() => {
              setSearchOpen(false);
              setCategoryOpen(true);
            }}
            className={`relative flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10.5px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold ${
              categoryOpen || isCategoriesRoute
                ? "font-bold text-ink"
                : "font-medium text-muted-foreground hover:text-ink"
            }`}
          >
            {(categoryOpen || isCategoriesRoute) && (
              <span
                className="absolute top-0 h-[3px] w-7 rounded-b-full bg-gold"
                aria-hidden="true"
              />
            )}
            <LayoutGrid
              className={`h-[19px] w-[19px] ${
                categoryOpen || isCategoriesRoute ? "text-gold" : ""
              }`}
              aria-hidden="true"
            />
            <span>{isFa ? "دسته‌بندی" : "Categories"}</span>
          </button>

          {/* 3. Smart Search & Paste-URL (Elevated Center Pill Button) */}
          <div className="flex flex-col items-center justify-center">
            <button
              type="button"
              aria-expanded={searchOpen}
              onClick={() => {
                setCategoryOpen(false);
                setSearchOpen(true);
              }}
              className={`-mt-5 flex h-12 w-12 items-center justify-center rounded-2xl border-2 transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
                searchOpen || pathname.startsWith("/search")
                  ? "border-ink bg-gold text-ink shadow-[0_10px_24px_-6px_rgba(201,162,75,0.55)]"
                  : "border-gold/55 bg-ink text-gold shadow-[0_10px_24px_-6px_rgba(10,10,11,0.48)]"
              }`}
            >
              <Search className="h-5 w-5" aria-hidden="true" />
              <span className="sr-only">
                {isFa
                  ? "جست‌وجوی هوشمند و چسباندن لینک"
                  : "Smart search and paste link"}
              </span>
            </button>
            <span
              aria-hidden="true"
              className={`mt-0.5 text-[10.5px] ${
                searchOpen || pathname.startsWith("/search")
                  ? "font-bold text-ink"
                  : "font-medium text-muted-foreground"
              }`}
            >
              {isFa ? "جست‌وجو" : "Search"}
            </span>
          </div>

          {/* 4. Cart with Live Count Badge */}
          <Link
            href="/cart"
            aria-current={isCartActive ? "page" : undefined}
            className={`relative flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10.5px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold ${
              isCartActive
                ? "font-bold text-ink"
                : "font-medium text-muted-foreground hover:text-ink"
            }`}
          >
            {isCartActive && (
              <span
                className="absolute top-0 h-[3px] w-7 rounded-b-full bg-gold"
                aria-hidden="true"
              />
            )}
            <span className="relative inline-flex">
              <ShoppingBag
                className={`h-[19px] w-[19px] ${
                  isCartActive ? "text-gold" : ""
                }`}
                aria-hidden="true"
              />
              {count > 0 && (
                <span className="absolute -top-1.5 -end-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9.5px] font-extrabold text-ink shadow-xs">
                  {isFa ? toPersianDigits(count) : count}
                </span>
              )}
            </span>
            <span>{isFa ? "سبد خرید" : "Cart"}</span>
          </Link>

          {/* 5. My Account */}
          <Link
            href="/account"
            aria-current={isAccountActive ? "page" : undefined}
            className={`relative flex h-full flex-col items-center justify-center gap-1 rounded-xl text-[10.5px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold ${
              isAccountActive
                ? "font-bold text-ink"
                : "font-medium text-muted-foreground hover:text-ink"
            }`}
          >
            {isAccountActive && (
              <span
                className="absolute top-0 h-[3px] w-7 rounded-b-full bg-gold"
                aria-hidden="true"
              />
            )}
            <User
              className={`h-[19px] w-[19px] ${
                isAccountActive ? "text-gold" : ""
              }`}
              aria-hidden="true"
            />
            <span>{isFa ? "حساب من" : "Account"}</span>
          </Link>
        </div>
      </nav>

      {/* Mobile Split-View Category Explorer Sheet */}
      <MobileCategoryDrawer
        open={categoryOpen}
        onOpenChange={setCategoryOpen}
        locale={locale}
      />

      {/* Mobile Smart Search & Paste-URL Sheet */}
      <Drawer open={searchOpen} onOpenChange={setSearchOpen}>
        <DrawerContent className="h-[85svh] max-h-[85svh] overflow-hidden rounded-t-3xl border-t border-border bg-paper overscroll-contain">
          <DrawerHeader className="flex flex-row items-center justify-between border-b border-border/60 px-4 py-3 text-start">
            <div>
              <DrawerTitle className="text-base font-bold text-ink">
                {isFa
                  ? "جست‌وجوی هوشمند و لینک مستقیم"
                  : "Smart Search & Paste URL"}
              </DrawerTitle>
              <DrawerDescription className="text-xs text-muted-foreground">
                {isFa
                  ? "جست‌وجو به فارسی/انگلیسی یا چسباندن لینک آمازون، ایبی و علی‌اکسپرس"
                  : "Search in Persian/English or paste any Amazon, eBay, or AliExpress URL"}
              </DrawerDescription>
            </div>
            <DrawerClose asChild>
              <button
                type="button"
                aria-label={isFa ? "بستن جست‌وجو" : "Close search"}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </DrawerClose>
          </DrawerHeader>

          <div className="flex-1 overflow-y-auto overscroll-contain p-4 pb-10">
            {/* Search Form */}
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                executeSearch();
              }}
              className="space-y-2.5"
            >
              <label htmlFor={mobileSearchInputId} className="sr-only">
                {isFa
                  ? "عبارت جست‌وجو یا لینک محصول"
                  : "Search query or product URL"}
              </label>

              <div className="flex items-center gap-1.5 rounded-2xl border-2 border-ink bg-card p-1.5 shadow-sm focus-within:border-gold">
                <Search
                  className="ms-2 h-4 w-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  id={mobileSearchInputId}
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (pasteNotice) setPasteNotice(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                      executeSearch();
                    }
                  }}
                  placeholder={
                    isFa
                      ? "نام کالا (مثلاً هدفون سونی) یا لینک محصول…"
                      : "Product name or paste store URL…"
                  }
                  className="h-11 w-full bg-transparent px-1.5 text-sm text-ink outline-none placeholder:text-muted-foreground/70"
                />

                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      inputRef.current?.focus();
                    }}
                    aria-label={isFa ? "پاک کردن متن" : "Clear search"}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-paper-soft hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="submit"
                  className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-gold px-4 text-xs font-bold text-ink transition-colors hover:bg-gold-bright"
                >
                  <span>{isFa ? "بگرد" : "Search"}</span>
                  {isFa ? (
                    <ArrowUpLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              {/* Live Detection Badge + 1-Tap Clipboard Paste */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handlePasteFromClipboard}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-gold/45 bg-gold/12 px-3 py-1.5 text-xs font-semibold text-ink transition-colors active:bg-gold/25"
                >
                  <ClipboardPaste
                    className="h-3.5 w-3.5 text-gold"
                    aria-hidden="true"
                  />
                  <span>
                    {isFa
                      ? "چسباندن لینک از کلیپ‌بورد"
                      : "Paste Product Link"}
                  </span>
                </button>

                {hasPersian && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium text-gold-bright">
                    <Languages className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {isFa ? "FA→EN ترجمه هوشمند" : "FA→EN Smart Lexicon"}
                    </span>
                  </span>
                )}

                {isUrl && !hasPersian && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium text-gold-bright">
                    <Link2 className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {detectedUrlStore && detectedUrlStore !== "external"
                        ? isFa
                          ? `لینک مستقیم ${STORE_META[detectedUrlStore].fa}`
                          : `${STORE_META[detectedUrlStore].label} URL`
                        : isFa
                          ? "لینک محصول شناسایی شد"
                          : "Direct URL detected"}
                    </span>
                  </span>
                )}
              </div>

              {pasteNotice && (
                <p className="text-[11px] font-medium text-muted-foreground">
                  {pasteNotice}
                </p>
              )}
            </form>

            {/* Quick Store Scope Chips */}
            <div className="mt-5">
              <p className="mb-2 text-xs font-bold text-ink">
                {isFa ? "فیلتر فروشگاه مبدا" : "Source Store Scope"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setStoreScope("all")}
                  aria-pressed={storeScope === "all"}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    storeScope === "all"
                      ? "border-ink bg-ink text-paper"
                      : "border-border bg-card text-ink"
                  }`}
                >
                  <Sparkles
                    className="h-3 w-3 text-gold"
                    aria-hidden="true"
                  />
                  <span>{isFa ? "همه فروشگاه‌ها" : "All Stores"}</span>
                </button>

                {(["amazon", "ebay", "aliexpress"] as StoreId[]).map((sid) => {
                  const meta = STORE_META[sid];
                  const active = storeScope === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => setStoreScope(sid)}
                      aria-pressed={active}
                      className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                        active
                          ? "border-ink bg-ink text-paper"
                          : "border-border bg-card text-ink"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${meta.dot}`}
                        aria-hidden="true"
                      />
                      <span>{isFa ? meta.fa : meta.label}</span>
                    </button>
                  );
                })}

                <Link
                  href={EXTENDED_STORES.alibaba.href}
                  onClick={() => setSearchOpen(false)}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-orange-500/35 bg-orange-500/10 px-3 py-1 text-xs font-semibold text-ink"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${EXTENDED_STORES.alibaba.dot}`}
                    aria-hidden="true"
                  />
                  <span>
                    {isFa
                      ? EXTENDED_STORES.alibaba.fa
                      : EXTENDED_STORES.alibaba.label}
                  </span>
                </Link>
              </div>
            </div>

            {/* Popular Searches */}
            <div className="mt-5">
              <p className="mb-2 text-xs font-bold text-ink">
                {isFa ? "جست‌وجوهای پرطرفدار" : "Popular Global Searches"}
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SEARCH_CHIPS.map((chip) => (
                  <button
                    key={chip.q}
                    type="button"
                    onClick={() => {
                      setQuery(isFa ? chip.fa : chip.en);
                      executeSearch(chip.q);
                    }}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-gold active:scale-[0.99]"
                  >
                    <Search
                      className="h-3 w-3 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span>{isFa ? chip.fa : chip.en}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Price-Cap Quick Deals */}
            <div className="mt-5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-ink">
                <Flame
                  className="h-3.5 w-3.5 text-orange-500"
                  aria-hidden="true"
                />
                <span>
                  {isFa
                    ? "خرید اقتصادی بر اساس سقف دلاری"
                    : "Shop by Price Cap"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {DEAL_TIERS.map((tier) => (
                  <button
                    key={tier.cap}
                    type="button"
                    onClick={() =>
                      executeSearch(`best tech deals under ${tier.cap}`)
                    }
                    className="flex min-h-10 items-center justify-between rounded-xl border border-border bg-paper-soft/70 px-3 py-2 text-xs font-semibold text-ink hover:border-gold"
                  >
                    <span>{isFa ? tier.fa : tier.label}</span>
                    <span
                      lang="en"
                      dir="ltr"
                      className="font-mono2 text-[10px] text-muted-foreground"
                    >
                      ≤${tier.cap}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
