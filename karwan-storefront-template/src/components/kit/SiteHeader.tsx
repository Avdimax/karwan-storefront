"use client";

// App-grade sticky mega-header + bilingual RTL/LTR switch + FX sparkline + mobile bottom dock.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Calculator,
  ClipboardPaste,
  Heart,
  Languages,
  Link2,
  PackageSearch,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { CategoryMegaMenu } from "@/components/kit/CategoryMegaMenu";
import { FxSparklinePill } from "@/components/kit/FxSparklinePill";
import { MobileBottomNav } from "@/components/kit/MobileBottomNav";
import { SITE } from "@/lib/site";
import { useCart, cartCount } from "@/lib/cart-store";
import {
  DEFAULT_LOCALE,
  LOCALE_CHANGE_EVENT,
  STORE_META,
  URL_RE,
  applyDocumentLocale,
  detectUrlStore,
  dirForLocale,
  getStoredLocale,
  isPersianText,
  toPersianDigits,
  type FxPayload,
  type Locale,
} from "@/components/storefront/shared";

const emptySubscribe = () => () => {};

function subscribeLocale(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(LOCALE_CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(LOCALE_CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

const HUB_PILLS = [
  {
    href: "/deals",
    emoji: "🔥",
    labelFa: "پیشنهادهای ویژه",
    labelEn: "Hot Deals",
    highlight: true,
  },
  {
    href: "/collections/phones",
    emoji: "📱",
    labelFa: "دیجیتال و موبایل",
    labelEn: "Digital & Mobile",
    highlight: false,
  },
  {
    href: "/search?q=nike+running+shoes",
    emoji: "👟",
    labelFa: "کفش و کتونی",
    labelEn: "Sneakers & Shoes",
    highlight: false,
  },
  {
    href: "/search?q=rtx+gpu+ssd",
    emoji: "🖥️",
    labelFa: "قطعات کامپیوتر",
    labelEn: "PC Hardware",
    highlight: false,
  },
  {
    href: "/stores",
    emoji: "🛍️",
    labelFa: "وضعیت فروشگاه‌ها",
    labelEn: "Global Stores",
    highlight: false,
  },
  {
    href: "/journal",
    emoji: "📖",
    labelFa: "مجله خرید",
    labelEn: "Buying Journal",
    highlight: false,
  },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();

  // Hydration-safe cart count
  const items = useCart((s) => s.items);
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const count = isHydrated ? cartCount(items) : 0;

  // Hydration-safe bilingual FA/EN & RTL/LTR state persisted in localStorage
  const locale: Locale = useSyncExternalStore(
    subscribeLocale,
    getStoredLocale,
    () => DEFAULT_LOCALE
  );
  const isFa = locale === "fa";

  const [fx, setFx] = useState<FxPayload | null>(null);
  const [q, setQ] = useState("");
  const [scrolled, setScrolled] = useState(false);

  // Shared mobile drawer states (pathname-scoped so route transitions dismiss cleanly)
  const [mobileCatState, setMobileCatState] = useState<{
    open: boolean;
    path: string;
  }>({ open: false, path: "" });
  const [mobileSearchState, setMobileSearchState] = useState<{
    open: boolean;
    path: string;
  }>({ open: false, path: "" });

  const mobileCategoryOpen =
    mobileCatState.open && mobileCatState.path === pathname;
  const setMobileCategoryOpen = (next: boolean) =>
    setMobileCatState({ open: next, path: pathname });

  const mobileSearchOpen =
    mobileSearchState.open && mobileSearchState.path === pathname;
  const setMobileSearchOpen = (next: boolean) =>
    setMobileSearchState({ open: next, path: pathname });

  const headerSearchId = useId();
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Sync <html lang="..." dir="..."> when persisted locale applies on mount/change
  useEffect(() => {
    const dir = dirForLocale(locale);
    if (document.documentElement.lang !== locale) {
      document.documentElement.lang = locale;
    }
    if (document.documentElement.dir !== dir) {
      document.documentElement.dir = dir;
    }
  }, [locale]);

  // Fetch live TGJU USD->Toman rate
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/fx", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: FxPayload | null) => {
        if (data) setFx(data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // Scroll-aware shadow & border state
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const trimmed = q.trim();
  const urlStore = useMemo(() => detectUrlStore(trimmed), [trimmed]);
  const hasPersian = useMemo(
    () => trimmed.length > 1 && isPersianText(trimmed),
    [trimmed]
  );
  const isUrl = useMemo(() => URL_RE.test(trimmed), [trimmed]);

  const submitSearch = () => {
    if (!trimmed) {
      searchInputRef.current?.focus();
      return;
    }
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleQuickPaste = async () => {
    try {
      if (navigator.clipboard?.readText) {
        const text = (await navigator.clipboard.readText()).trim();
        if (text) {
          setQ(text);
          searchInputRef.current?.focus();
          return;
        }
      }
      searchInputRef.current?.focus();
    } catch {
      searchInputRef.current?.focus();
    }
  };

  const toggleLocale = () => {
    applyDocumentLocale(isFa ? "en" : "fa");
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-shadow duration-200 ${
          scrolled
            ? "shadow-[0_10px_30px_-14px_rgba(10,10,11,0.18)]"
            : "shadow-none"
        }`}
      >
        {/* 1. Top Micro-Bar (Desktop/Tablet on Obsidian bg-ink text-paper) */}
        <div className="hidden border-b border-line-dark bg-ink text-paper md:block">
          <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 text-xs sm:px-6">
            {/* Start (Right in RTL): Cross-border trust promise */}
            <div className="flex min-w-0 items-center gap-2 text-paper/85">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-gold"
                aria-hidden="true"
              />
              <p className="truncate text-[11.5px] font-medium">
                {isFa
                  ? "ارسال مستقیم از آمازون، ایبی و علی‌اکسپرس · تضمین ترخیص گمرکی"
                  : "Direct import from Amazon, eBay & AliExpress · Guaranteed Customs Clearance"}
              </p>
            </div>

            {/* End (Left in RTL): FX Sparkline + Order Tracker + Landed Guide + FA/EN Pill */}
            <div className="flex shrink-0 items-center gap-2.5 lg:gap-3.5">
              <FxSparklinePill fx={fx} locale={locale} variant="dark" />

              <span
                className="h-3.5 w-px bg-white/15"
                aria-hidden="true"
              />

              <Link
                href="/track"
                aria-current={pathname === "/track" ? "page" : undefined}
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] transition-colors hover:text-gold-bright ${
                  pathname === "/track"
                    ? "font-bold text-gold-bright underline underline-offset-4"
                    : "text-paper/80"
                }`}
              >
                <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isFa ? "پیگیری سفارش" : "Track Order"}</span>
              </Link>

              <Link
                href="/faq"
                aria-current={pathname === "/faq" ? "page" : undefined}
                className={`hidden items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] transition-colors hover:text-gold-bright lg:inline-flex ${
                  pathname === "/faq"
                    ? "font-bold text-gold-bright underline underline-offset-4"
                    : "text-paper/80"
                }`}
              >
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isFa ? "راهنمای هزینه نهایی" : "Landed Cost Guide"}</span>
              </Link>

              {/* Live FA / EN Direction & Language Pill */}
              <button
                type="button"
                onClick={toggleLocale}
                aria-label={
                  isFa
                    ? "تغییر زبان و چیدمان به انگلیسی (FA / EN)"
                    : "Switch language and direction to Persian (FA / EN)"
                }
                className="inline-flex h-6 items-center gap-0.5 rounded-full border border-white/16 bg-white/[0.06] p-0.5 text-[10px] font-bold transition-colors hover:border-gold/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                <span
                  className={`rounded-full px-1.5 py-0.5 leading-none transition-colors ${
                    isFa ? "bg-gold text-ink" : "text-paper/70"
                  }`}
                >
                  FA
                </span>
                <span
                  lang="en"
                  dir="ltr"
                  className={`rounded-full px-1.5 py-0.5 font-mono2 leading-none transition-colors ${
                    !isFa ? "bg-gold text-ink" : "text-paper/70"
                  }`}
                >
                  EN
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* 2. Main Sticky Header Bar */}
        <div className="glass-dock border-b border-border/80">
          <div className="mx-auto flex h-16 max-w-7xl items-center gap-2.5 px-4 sm:gap-3.5 sm:px-6">
            {/* KARWAN ✳ کاروان Wordmark */}
            <Link
              href="/"
              aria-current={pathname === "/" ? "page" : undefined}
              className="flex shrink-0 items-baseline gap-1.5 rounded-lg py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold sm:gap-2"
            >
              <span
                lang="en"
                dir="ltr"
                className="font-display text-lg font-extrabold tracking-tight text-ink sm:text-xl"
              >
                {SITE.name}
              </span>
              <span className="star-glyph text-sm leading-none" aria-hidden="true">
                ✳
              </span>
              <span className="font-fa text-base font-extrabold text-gold sm:text-lg">
                {SITE.nameFa}
              </span>
            </Link>

            {/* Desktop 3-Pane Category Mega-Menu Trigger */}
            <CategoryMegaMenu locale={locale} />

            {/* Wide Centerpiece Smart Search / Paste-Link Bar (sm+) */}
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                submitSearch();
              }}
              className="mx-auto hidden flex-1 sm:flex sm:max-w-2xl"
            >
              <label htmlFor={headerSearchId} className="sr-only">
                {isFa
                  ? "جست‌وجوی کالا به فارسی، انگلیسی یا چسباندن لینک محصول"
                  : "Search products in English, Persian, or paste any store URL"}
              </label>

              <div className="flex h-11 w-full items-center gap-1.5 rounded-2xl border border-border bg-card ps-3.5 pe-1.5 shadow-2xs transition-all focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/20">
                <Search
                  className="h-4 w-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />

                <input
                  ref={searchInputRef}
                  id={headerSearchId}
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                      submitSearch();
                    }
                  }}
                  placeholder={
                    isFa
                      ? "جست‌وجوی فارسی، انگلیسی یا چسباندن لینک آمازون و ایبی…"
                      : "Search products, Persian terms, or paste Amazon / eBay link…"
                  }
                  className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted-foreground/75"
                />

                {/* Live FA->EN or URL Detection Badge */}
                {hasPersian && (
                  <span
                    lang="en"
                    dir="ltr"
                    className="hidden shrink-0 items-center gap-1 rounded-lg bg-ink px-2 py-1 font-mono2 text-[10px] font-semibold text-gold-bright md:inline-flex"
                  >
                    <Languages className="h-3 w-3" aria-hidden="true" />
                    FA→EN
                  </span>
                )}

                {isUrl && !hasPersian && (
                  <span
                    lang="en"
                    dir="ltr"
                    className="hidden shrink-0 items-center gap-1 rounded-lg bg-ink px-2 py-1 font-mono2 text-[10px] font-semibold text-gold-bright md:inline-flex"
                  >
                    <Link2 className="h-3 w-3" aria-hidden="true" />
                    URL
                    {urlStore && urlStore !== "external"
                      ? ` · ${STORE_META[urlStore].label}`
                      : ""}
                  </span>
                )}

                {/* Quick Paste Link icon when empty / Clear X when typing */}
                {q ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQ("");
                      searchInputRef.current?.focus();
                    }}
                    aria-label={isFa ? "پاک کردن جست‌وجو" : "Clear search"}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-paper-soft hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleQuickPaste}
                    aria-label={
                      isFa
                        ? "چسباندن لینک محصول از کلیپ‌بورد"
                        : "Paste product URL from clipboard"
                    }
                    className="hidden h-7 items-center gap-1 rounded-lg border border-border/80 bg-paper-soft/70 px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:border-gold hover:text-ink lg:inline-flex"
                  >
                    <ClipboardPaste className="h-3 w-3" aria-hidden="true" />
                    <span>{isFa ? "لینک" : "Paste"}</span>
                  </button>
                )}

                {/* Gold Search CTA Button */}
                <button
                  type="submit"
                  className="inline-flex h-8.5 shrink-0 items-center gap-1.5 rounded-xl bg-gold px-3.5 text-xs font-bold text-ink transition-colors hover:bg-gold-bright focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isFa ? "جست‌وجو" : "Search"}</span>
                </button>
              </div>
            </form>

            {/* Mobile (< sm) Compact Search Trigger + FX Sparkline + FA/EN Chip */}
            <div className="ms-auto flex items-center justify-end gap-1.5 sm:hidden">
              <button
                type="button"
                onClick={() => setMobileSearchOpen(true)}
                aria-label={isFa ? "جست‌وجو" : "Search"}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-card text-ink shadow-2xs transition-colors hover:border-gold active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                <Search
                  className="h-4 w-4 text-gold"
                  aria-hidden="true"
                />
              </button>

              <FxSparklinePill
                fx={fx}
                locale={locale}
                variant="light"
                compact
              />

              <button
                type="button"
                onClick={toggleLocale}
                aria-label={
                  isFa
                    ? "تغییر زبان به انگلیسی (FA / EN)"
                    : "Switch language to Persian (FA / EN)"
                }
                className="inline-flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full border border-border bg-card px-2.5 font-mono2 text-[10.5px] font-bold text-ink shadow-2xs transition-colors hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                {isFa ? "EN" : "FA"}
              </button>
            </div>

            {/* Trailing Utility Actions: Wishlist (/account?tab=wishlist), Account, Cart */}
            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              <Link
                href="/account?tab=wishlist"
                aria-label={
                  isFa ? "لیست علاقه‌مندی‌ها" : "Saved wishlist items"
                }
                className="hidden h-10 w-10 items-center justify-center rounded-xl border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-card hover:text-ink sm:inline-flex"
              >
                <Heart className="h-[18px] w-[18px]" aria-hidden="true" />
              </Link>

              <Link
                href="/account"
                aria-current={pathname === "/account" ? "page" : undefined}
                aria-label={isFa ? "حساب من" : "Account"}
                className={`hidden h-10 w-10 items-center justify-center rounded-xl border transition-colors lg:inline-flex ${
                  pathname === "/account"
                    ? "border-ink bg-ink text-paper"
                    : "border-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-ink"
                }`}
              >
                <User className="h-[18px] w-[18px]" aria-hidden="true" />
              </Link>

              <Link
                href="/cart"
                aria-current={pathname === "/cart" ? "page" : undefined}
                aria-label={isFa ? "سبد خرید" : "Cart"}
                className={`relative hidden h-10 items-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors sm:inline-flex ${
                  pathname === "/cart"
                    ? "border-ink bg-ink text-paper"
                    : "border-border bg-card text-ink hover:border-gold"
                }`}
              >
                <ShoppingBag
                  className="h-[17px] w-[17px] text-gold"
                  aria-hidden="true"
                />
                <span className="hidden xl:inline">
                  {isFa ? "سبد خرید" : "Cart"}
                </span>
                {count > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[10.5px] font-extrabold text-ink">
                    {isFa ? toPersianDigits(count) : count}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </div>

        {/* 3. Sub-Header Hub Bar (Desktop horizontal bar + Mobile swipeable pill strip) */}
        <nav
          aria-label={isFa ? "بخش‌های ویژه و هاب‌ها" : "Featured store hubs"}
          className="border-b border-border/75 bg-paper/96 backdrop-blur-md"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden">
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {HUB_PILLS.map((pill) => {
                const isDirectMatch =
                  !pill.href.includes("?") &&
                  (pathname === pill.href ||
                    pathname.startsWith(`${pill.href}/`));

                return (
                  <Link
                    key={pill.href}
                    href={pill.href}
                    aria-current={isDirectMatch ? "page" : undefined}
                    className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
                      isDirectMatch
                        ? "border-ink bg-ink font-bold text-paper shadow-2xs"
                        : pill.highlight
                          ? "border-gold/45 bg-gold/12 font-semibold text-ink hover:border-gold hover:bg-gold/22"
                          : "border-border/80 bg-card/85 font-medium text-ink/85 hover:border-gold/60 hover:bg-card hover:text-ink"
                    }`}
                  >
                    <span aria-hidden="true" className="text-[13px] leading-none">
                      {pill.emoji}
                    </span>
                    <span>{isFa ? pill.labelFa : pill.labelEn}</span>
                  </Link>
                );
              })}
            </div>

            {/* Secondary quick links on wide screens */}
            <div className="hidden shrink-0 items-center gap-3 text-xs xl:flex">
              <Link
                href="/collections"
                aria-current={pathname === "/collections" ? "page" : undefined}
                className={`transition-colors hover:text-ink ${
                  pathname === "/collections"
                    ? "font-bold text-ink underline decoration-gold underline-offset-4"
                    : "font-medium text-muted-foreground"
                }`}
              >
                {isFa ? "همه کلکشن‌ها" : "Collections"}
              </Link>
              <span className="h-3 w-px bg-border" aria-hidden="true" />
              <Link
                href="/about"
                aria-current={pathname === "/about" ? "page" : undefined}
                className={`transition-colors hover:text-ink ${
                  pathname === "/about"
                    ? "font-bold text-ink underline decoration-gold underline-offset-4"
                    : "font-medium text-muted-foreground"
                }`}
              >
                {isFa ? "درباره کاروان" : "About KARWAN"}
              </Link>
            </div>
          </div>
        </nav>
      </header>

      {/* Floating 5-Tab Mobile Bottom Dock + Shared Mobile Drawers */}
      <MobileBottomNav
        locale={locale}
        categoryOpen={mobileCategoryOpen}
        onCategoryOpenChange={setMobileCategoryOpen}
        searchOpen={mobileSearchOpen}
        onSearchOpenChange={setMobileSearchOpen}
      />
    </>
  );
}
