"use client";

// v3 header: utility strip · lapis bar with the smart search at its centre · category bar.
// The search is the product, so it gets the widest slot on every breakpoint.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Heart, PackageSearch, ShoppingCart, User } from "lucide-react";
import { CategoryMegaMenu } from "@/components/kit/CategoryMegaMenu";
import { FxSparklinePill } from "@/components/kit/FxSparklinePill";
import { MobileBottomNav } from "@/components/kit/MobileBottomNav";
import { SmartSearch } from "@/components/kit/SmartSearch";
import { useCart, cartCount } from "@/lib/cart-store";
import {
  DEFAULT_LOCALE,
  LOCALE_CHANGE_EVENT,
  applyDocumentLocale,
  dirForLocale,
  getStoredLocale,
  toPersianDigits,
  type FxPayload,
  type Locale,
  type StoreId,
} from "@/components/storefront/shared";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

function subscribeLocale(onStoreChange: () => void): () => void {
  window.addEventListener(LOCALE_CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(LOCALE_CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

/** Top departments shown in the category bar (all are real searches or collections). */
const CATEGORY_BAR = [
  { href: "/deals", labelFa: "پیشنهادهای امروز" },
  { href: "/collections/phones", labelFa: "موبایل" },
  { href: "/collections/audio", labelFa: "هدفون و صوتی" },
  { href: "/search?q=nvme+ssd+graphics+card", labelFa: "قطعات کامپیوتر" },
  { href: "/search?q=mechanical+keyboard", labelFa: "کیبورد و ماوس" },
  { href: "/collections/wearables", labelFa: "ساعت هوشمند" },
  { href: "/search?q=running+sneakers", labelFa: "کتونی" },
  { href: "/search?q=wireless+game+controller", labelFa: "گیمینگ" },
  { href: "/collections/power", labelFa: "شارژر و پاوربانک" },
  { href: "/stores", labelFa: "فروشگاه‌ها" },
  { href: "/journal", labelFa: "راهنمای خرید" },
] as const;

export function SiteHeader({ stores }: { stores: StoreId[] }) {
  const pathname = usePathname();
  const items = useCart((s) => s.items);
  const hydrated = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const count = hydrated ? cartCount(items) : 0;
  const locale: Locale = useSyncExternalStore(subscribeLocale, getStoredLocale, () => DEFAULT_LOCALE);
  const isFa = locale === "fa";

  const [fx, setFx] = useState<FxPayload | null>(null);
  const [me, setMe] = useState<{ phoneMasked: string; name: string | null } | null>(null);
  const [catState, setCatState] = useState({ open: false, path: "" });
  const [searchState, setSearchState] = useState({ open: false, path: "" });

  useEffect(() => {
    const dir = dirForLocale(locale);
    if (document.documentElement.lang !== locale) document.documentElement.lang = locale;
    if (document.documentElement.dir !== dir) document.documentElement.dir = dir;
  }, [locale]);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/fx", { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: FxPayload | null) => d && setFx(d))
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  // who is signed in (re-checked on every navigation; the endpoint answers 200 { customer: null } for guests)
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/auth/me", { signal: ctrl.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { customer: { phoneMasked: string; name: string | null } | null } | null) => setMe(d?.customer ?? null))
      .catch(() => {});
    return () => ctrl.abort();
  }, [pathname]);

  return (
    <>
      <header className="sticky top-0 z-40 lg:static">
        {/* 1. utility strip */}
        <div className="hidden bg-lapis-deep text-white/80 md:block">
          <div className="mx-auto flex h-9 max-w-[1500px] items-center justify-between gap-4 px-4 text-[12px] sm:px-6">
            <p className="truncate">خرید از آمازون و علی‌اکسپرس با قیمت تمام‌شده‌ی تومانی، تا درِ خانه</p>
            <div className="flex shrink-0 items-center gap-4">
              <FxSparklinePill fx={fx} locale={locale} variant="dark" compact />
              <Link href="/track" className="inline-flex items-center gap-1.5 hover:text-white">
                <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
                پیگیری سفارش
              </Link>
              <button
                type="button"
                onClick={() => applyDocumentLocale(isFa ? "en" : "fa")}
                className="rounded px-1.5 py-0.5 font-sans text-[11px] font-semibold hover:bg-white/10 hover:text-white"
                aria-label={isFa ? "Switch to English" : "تغییر زبان به فارسی"}
              >
                {isFa ? "EN" : "فا"}
              </button>
            </div>
          </div>
        </div>

        {/* 2. main bar */}
        <div className="bg-lapis text-white">
          <div className="mx-auto grid max-w-[1500px] grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2.5 px-4 py-2.5 sm:px-6 lg:gap-x-6">
            <Link href="/" className="flex items-baseline gap-2 rounded-md px-1 py-1 focus-visible:outline-2 focus-visible:outline-gold" aria-label="کاروان — صفحه اصلی">
              <span className="text-[1.6rem] font-extrabold leading-none text-white">کاروان</span>
              <span className="hidden font-sans text-[11px] font-bold tracking-wide text-gold-bright sm:inline">KARWAN</span>
            </Link>

            <div className="order-last col-span-3 lg:order-none lg:col-span-1">
              <SmartSearch stores={stores} key={pathname === "/search" ? "s" : "h"} />
            </div>

            <nav aria-label="حساب و سبد خرید" className="flex items-center justify-end gap-1 sm:gap-2">
              <Link
                href={me ? "/account" : "/login"}
                data-testid="header-account"
                className="hidden rounded-md px-2 py-1.5 text-[12px] leading-4 hover:bg-white/10 sm:block"
              >
                <span className="block text-white/70">
                  {me ? (
                    <>
                      سلام،{" "}
                      <bdi dir="ltr" data-testid="header-customer">
                        {me.name?.trim() || toPersianDigits(me.phoneMasked)}
                      </bdi>
                    </>
                  ) : (
                    "سلام، وارد شوید"
                  )}
                </span>
                <span className="flex items-center gap-1 font-bold">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  حساب و سفارش‌ها
                </span>
              </Link>
              <Link href="/account#wishlist" aria-label="علاقه‌مندی‌ها" className="hidden rounded-md p-2 hover:bg-white/10 sm:inline-flex">
                <Heart className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link href="/cart" className="relative inline-flex items-end gap-1 rounded-md px-2 py-1.5 hover:bg-white/10" aria-label={`سبد خرید، ${count} کالا`}>
                <ShoppingCart className="h-6 w-6" aria-hidden="true" />
                <span className="hidden text-[13px] font-bold sm:inline">سبد</span>
                <span
                  className={cn(
                    "absolute -top-0.5 start-5 min-w-5 rounded-full px-1 text-center text-[11px] font-extrabold leading-5",
                    count > 0 ? "bg-saffron text-ink" : "bg-white/15 text-white/80"
                  )}
                >
                  {toPersianDigits(count)}
                </span>
              </Link>
            </nav>
          </div>
        </div>

        {/* 3. category bar */}
        <div className="bg-lapis-2 text-white">
          <div className="mx-auto flex h-10 max-w-[1500px] items-center gap-1 px-2 sm:px-4">
            <div className="hidden shrink-0 lg:block">
              <CategoryMegaMenu locale={locale} />
            </div>
            <ul className="no-scrollbar flex min-w-0 items-center gap-0.5 overflow-x-auto">
              {CATEGORY_BAR.map((c) => {
                const active = !c.href.includes("?") && pathname === c.href;
                return (
                  <li key={c.href} className="shrink-0">
                    <Link
                      href={c.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "block whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-medium hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold",
                        active && "bg-white/15",
                        c.href === "/deals" && "font-bold text-gold-bright"
                      )}
                    >
                      {c.labelFa}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </header>

      <MobileBottomNav
        locale={locale}
        categoryOpen={catState.open && catState.path === pathname}
        onCategoryOpenChange={(open) => setCatState({ open, path: pathname })}
        searchOpen={searchState.open && searchState.path === pathname}
        onSearchOpenChange={(open) => setSearchState({ open, path: pathname })}
      />
    </>
  );
}
